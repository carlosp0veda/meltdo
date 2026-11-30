import { ApiError, apiFetch, errorMessage, isUnauthorized } from "./api.ts";

let mockFetch: jest.SpiedFunction<typeof fetch>;
beforeEach(() => {
  mockFetch = jest.spyOn(globalThis, "fetch");
});

function respond(status: number, body?: unknown) {
  const text = body === undefined ? null : typeof body === "string" ? body : JSON.stringify(body);
  mockFetch.mockResolvedValue(new Response(text, { status }));
}

describe("apiFetch", () => {
  it("sends JSON with same-origin credentials and keeps extra headers", async () => {
    respond(200, { ok: true });

    await apiFetch("/api/todos", { method: "POST", body: "{}", headers: { "X-Trace": "1" } });

    expect(mockFetch).toHaveBeenCalledWith("/api/todos", {
      method: "POST",
      body: "{}",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-Trace": "1" },
    });
  });

  it("returns the parsed body on success", async () => {
    respond(200, [{ id: "1" }]);
    await expect(apiFetch("/api/todos")).resolves.toEqual([{ id: "1" }]);
  });

  it("returns undefined for 204 No Content", async () => {
    respond(204);
    await expect(apiFetch("/api/todos/1", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("throws an ApiError with the server's message and field issues", async () => {
    const issues = [{ path: "title", message: "Title is required" }];
    respond(400, { error: "Invalid request", issues });

    const error = await apiFetch("/api/todos").catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, message: "Invalid request", issues });
  });

  it("throws a generic ApiError when the error body is not JSON", async () => {
    respond(502, "<html>Bad gateway</html>");
    await expect(apiFetch("/api/todos")).rejects.toMatchObject({
      status: 502,
      message: "Request failed with status 502",
    });
  });

  it("lets network failures through as TypeError, not ApiError", async () => {
    mockFetch.mockRejectedValue(new TypeError("Failed to fetch"));
    const error = await apiFetch("/api/todos").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TypeError);
    expect(error).not.toBeInstanceOf(ApiError);
  });
});

describe("isUnauthorized", () => {
  it("is true only for a 401 ApiError", () => {
    expect(isUnauthorized(new ApiError(401, null))).toBe(true);
    expect(isUnauthorized(new ApiError(403, null))).toBe(false);
    expect(isUnauthorized(new TypeError("Failed to fetch"))).toBe(false);
  });
});

describe("errorMessage", () => {
  it("shows the server's message for API errors", () => {
    expect(errorMessage(new ApiError(409, { error: "Todo id already in use" }))).toBe("Todo id already in use");
  });

  it("explains a network failure in plain words", () => {
    expect(errorMessage(new TypeError("Failed to fetch"))).toBe("Can't reach the server. Check your connection.");
  });
});
