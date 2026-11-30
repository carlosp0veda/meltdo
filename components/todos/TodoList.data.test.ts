import { MutationObserver, onlineManager, type QueryClient } from "@tanstack/react-query";
import { waitFor } from "@testing-library/react";
import { authKeys } from "@/components/auth/AuthForm.data";
import {
  createTestQueryClient,
  makeTodo,
  ME,
  mockFetchQueue,
  type PendingRequest,
} from "@/components/test-helpers";
import type { TodoDto } from "@/lib/schemas";
import { todoKeys, todoMutationKeys } from "./TodoList.data";

const EXISTING = makeTodo({ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", title: "Existing" });
const NEW_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

let queryClient: QueryClient;
let requests: PendingRequest[];

beforeEach(() => {
  requests = mockFetchQueue();
  queryClient = createTestQueryClient();
  queryClient.mount(); // resumes paused mutations when the connection comes back
  queryClient.setQueryData(authKeys.me, ME);
  queryClient.setQueryData<TodoDto[]>(todoKeys.list(), [EXISTING]);
});

afterEach(() => {
  queryClient.unmount();
  queryClient.clear();
  onlineManager.setOnline(true);
});

/** Runs a todo mutation by key, the way the hooks in TodoList.hooks.ts do. */
function mutate(key: readonly string[], variables: unknown) {
  return new MutationObserver<unknown, Error, unknown>(queryClient, { mutationKey: key }).mutate(variables);
}

const list = () => queryClient.getQueryData<TodoDto[]>(todoKeys.list()) ?? [];
const listInvalidated = () => queryClient.getQueryState(todoKeys.list())?.isInvalidated;

describe("create", () => {
  it("shows the new todo first, before the server answers", async () => {
    const done = mutate(todoMutationKeys.create, { id: NEW_ID, title: "New" });
    await waitFor(() => expect(requests).toHaveLength(1));

    expect(list().map((todo) => todo.id)).toEqual([NEW_ID, EXISTING.id]);
    expect(list()[0]).toMatchObject({
      title: "New",
      description: "",
      status: "todo",
      isOwner: true,
      owner: { id: ME.id, name: ME.name },
    });
    expect(requests[0]).toMatchObject({ method: "POST", url: "/api/todos", body: { id: NEW_ID, title: "New" } });

    requests[0].reply(201, makeTodo({ id: NEW_ID, title: "New" }));
    await done;
  });

  it("replaces a todo with the same id instead of duplicating it", async () => {
    void mutate(todoMutationKeys.create, { id: EXISTING.id, title: "Replayed" });
    await waitFor(() => expect(requests).toHaveLength(1));

    expect(list()).toHaveLength(1);
    expect(list()[0]).toMatchObject({ id: EXISTING.id, title: "Replayed" });
  });
});

describe("update", () => {
  it("merges the changes into the cached todo right away and sends only the changes", async () => {
    void mutate(todoMutationKeys.update, { id: EXISTING.id, changes: { status: "done" } });
    await waitFor(() => expect(requests).toHaveLength(1));

    expect(list()[0]).toMatchObject({ id: EXISTING.id, title: "Existing", status: "done" });
    expect(list()[0].updatedAt).not.toBe(EXISTING.updatedAt);
    expect(requests[0]).toMatchObject({
      method: "PATCH",
      url: `/api/todos/${EXISTING.id}`,
      body: { status: "done" },
    });
  });
});

describe("remove", () => {
  it("drops the todo from the list right away", async () => {
    void mutate(todoMutationKeys.remove, { id: EXISTING.id });
    await waitFor(() => expect(requests).toHaveLength(1));

    expect(list()).toEqual([]);
    expect(requests[0]).toMatchObject({ method: "DELETE", url: `/api/todos/${EXISTING.id}` });
  });
});

describe("share", () => {
  it("posts the email and leaves the list alone", async () => {
    void mutate(todoMutationKeys.share, { id: EXISTING.id, email: "bo@example.com" });
    await waitFor(() => expect(requests).toHaveLength(1));

    expect(list()).toEqual([EXISTING]);
    expect(requests[0]).toMatchObject({
      method: "POST",
      url: `/api/todos/${EXISTING.id}/shares`,
      body: { email: "bo@example.com" },
    });
  });
});

describe("sync queue", () => {
  it("sends changes one at a time, in the order they were made", async () => {
    const created = mutate(todoMutationKeys.create, { id: NEW_ID, title: "New" });
    const updated = mutate(todoMutationKeys.update, { id: NEW_ID, changes: { status: "done" } });
    await waitFor(() => expect(requests).toHaveLength(1));

    // Both are on screen, but the update waits for the create to reach the server.
    expect(list()[0]).toMatchObject({ id: NEW_ID, status: "done" });
    expect(requests[0].method).toBe("POST");

    requests[0].reply(201, makeTodo({ id: NEW_ID, title: "New" }));
    await created;
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1].method).toBe("PATCH");

    requests[1].reply(200, makeTodo({ id: NEW_ID, title: "New", status: "done" }));
    await updated;
  });

  it("refetches the list only after the last queued change settles", async () => {
    const first = mutate(todoMutationKeys.update, { id: EXISTING.id, changes: { title: "One" } });
    const second = mutate(todoMutationKeys.update, { id: EXISTING.id, changes: { title: "Two" } });
    await waitFor(() => expect(requests).toHaveLength(1));

    requests[0].reply(200, makeTodo({ id: EXISTING.id, title: "One" }));
    await first;
    // A refetch now could bring back "One" and overwrite the optimistic "Two".
    expect(listInvalidated()).toBe(false);
    expect(list()[0].title).toBe("Two");

    await waitFor(() => expect(requests).toHaveLength(2));
    requests[1].reply(200, makeTodo({ id: EXISTING.id, title: "Two" }));
    await second;
    expect(listInvalidated()).toBe(true);
  });

  it("refetches after a failed change too, so the list matches the server again", async () => {
    const failed = mutate(todoMutationKeys.remove, { id: EXISTING.id });
    await waitFor(() => expect(requests).toHaveLength(1));

    requests[0].reply(403, { error: "Only the owner can do this" });
    await expect(failed).rejects.toMatchObject({ status: 403 });
    expect(listInvalidated()).toBe(true);
  });
});

describe("offline", () => {
  it("applies changes on screen while offline and sends them when the connection returns", async () => {
    onlineManager.setOnline(false);

    void mutate(todoMutationKeys.update, { id: EXISTING.id, changes: { status: "in_progress" } });
    await waitFor(() => expect(list()[0].status).toBe("in_progress"));

    const [mutation] = queryClient.getMutationCache().getAll();
    expect(mutation.state.isPaused).toBe(true);
    expect(requests).toHaveLength(0);

    onlineManager.setOnline(true);
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0]).toMatchObject({ method: "PATCH", body: { status: "in_progress" } });
  });
});
