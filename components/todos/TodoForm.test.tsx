import { fireEvent, screen } from "@testing-library/react";
import { mockFetchQueue, renderWithClient } from "@/components/test-helpers";
import { TodoForm } from "./TodoForm";

beforeEach(() => {
  mockFetchQueue();
});

function renderForm() {
  const result = renderWithClient(<TodoForm />);
  const created = () => result.queryClient.getMutationCache().getAll().map((m) => m.state.variables);
  return { ...result, created };
}

const titleInput = () => screen.getByRole("textbox", { name: "Título" });
const descriptionInput = () => screen.getByRole("textbox", { name: "Descripción" });
const submit = () => fireEvent.click(screen.getByRole("button", { name: /Agregar tarea/ }));

describe("TodoForm", () => {
  it("shows an error and creates nothing when the title is blank", () => {
    const { created } = renderForm();

    fireEvent.change(titleInput(), { target: { value: "   " } });
    submit();

    expect(screen.getByRole("alert")).toHaveTextContent("Title is required");
    expect(created()).toEqual([]);
  });

  it("creates the todo with a client-side id, then clears the form", () => {
    const { created } = renderForm();

    fireEvent.change(titleInput(), { target: { value: "  Buy milk " } });
    fireEvent.change(descriptionInput(), { target: { value: "2 liters" } });
    submit();

    expect(created()).toEqual([
      { id: expect.stringMatching(/^[0-9a-f-]{36}$/), title: "Buy milk", description: "2 liters", status: "todo" },
    ]);
    expect(titleInput()).toHaveValue("");
    expect(descriptionInput()).toHaveValue("");
    expect(titleInput()).toHaveFocus();
  });

  it("clears an earlier error after a valid submit", () => {
    renderForm();

    submit();
    expect(screen.getByRole("alert")).toBeInTheDocument();

    fireEvent.change(titleInput(), { target: { value: "Buy milk" } });
    submit();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
