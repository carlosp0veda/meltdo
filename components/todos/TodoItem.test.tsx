import { fireEvent, screen } from "@testing-library/react";
import { makeTodo, mockFetchQueue, renderWithClient } from "@/components/test-helpers";
import { TodoItem } from "./TodoItem";

beforeEach(() => {
  mockFetchQueue();
});

function renderItem(todo = makeTodo(), pending = false) {
  const result = renderWithClient(
    <ul>
      <TodoItem todo={todo} pending={pending} />
    </ul>,
  );
  const sentChanges = () => result.queryClient.getMutationCache().getAll().map((m) => m.state.variables);
  return { ...result, sentChanges };
}

describe("TodoItem", () => {
  it("shows the title, description and status", () => {
    renderItem(makeTodo({ title: "Buy milk", description: "2 liters", status: "in_progress" }));

    expect(screen.getByText("Buy milk")).toBeInTheDocument();
    expect(screen.getByText("2 liters")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Estado" })).toHaveValue("in_progress");
  });

  it("gives the owner edit, share and delete", () => {
    renderItem(makeTodo({ isOwner: true }));

    expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Compartir" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeInTheDocument();
    expect(screen.queryByText(/Compartida por/)).not.toBeInTheDocument();
  });

  it("lets someone it was shared with edit, but not share or delete", () => {
    renderItem(makeTodo({ isOwner: false, owner: { id: "owner-2", name: "Bo Lee" } }));

    expect(screen.getByText("Compartida por Bo Lee")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Compartir" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Eliminar" })).not.toBeInTheDocument();
  });

  it("marks todos with changes that have not synced", () => {
    const { unmount } = renderItem(makeTodo(), true);
    expect(screen.getByText("Sin sincronizar")).toBeInTheDocument();
    unmount();

    renderItem(makeTodo(), false);
    expect(screen.queryByText("Sin sincronizar")).not.toBeInTheDocument();
  });

  it("toggles done with the checkbox", () => {
    const todo = makeTodo({ status: "todo" });
    const { sentChanges } = renderItem(todo);

    fireEvent.click(screen.getByRole("checkbox", { name: "Marcar como hecha" }));

    expect(sentChanges()).toEqual([{ id: todo.id, changes: { status: "done" } }]);
  });

  it("toggles a done todo back to to-do", () => {
    const todo = makeTodo({ status: "done" });
    const { sentChanges } = renderItem(todo);

    const checkbox = screen.getByRole("checkbox", { name: "Marcar como pendiente" });
    expect(checkbox).toBeChecked();
    fireEvent.click(checkbox);

    expect(sentChanges()).toEqual([{ id: todo.id, changes: { status: "todo" } }]);
  });

  it("changes the status from the select", () => {
    const todo = makeTodo();
    const { sentChanges } = renderItem(todo);

    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), { target: { value: "in_progress" } });

    expect(sentChanges()).toEqual([{ id: todo.id, changes: { status: "in_progress" } }]);
  });

  it("deletes with the delete button", () => {
    const todo = makeTodo();
    const { sentChanges } = renderItem(todo);

    fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));

    expect(sentChanges()).toEqual([{ id: todo.id }]);
  });

  it("does not save an edit with an empty title", () => {
    const { sentChanges } = renderItem(makeTodo({ title: "Buy milk" }));

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Título" }), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(screen.getByText("Title is required")).toBeInTheDocument();
    expect(sentChanges()).toEqual([]);
  });

  it("saves an edit and closes the panel", () => {
    const todo = makeTodo({ title: "Buy milk", description: "" });
    const { sentChanges } = renderItem(todo);

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Título" }), { target: { value: " Buy oat milk " } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(sentChanges()).toEqual([{ id: todo.id, changes: { title: "Buy oat milk", description: "" } }]);
    expect(screen.queryByRole("button", { name: "Guardar" })).not.toBeInTheDocument();
  });
});
