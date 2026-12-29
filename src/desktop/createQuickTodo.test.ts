import { QueryClient } from "@tanstack/react-query";
import { todosApi } from "../api/todos.api";
import { useAuthStore } from "../store/auth.store";
import { createQuickTodo } from "./createQuickTodo";

jest.mock("../api/todos.api", () => ({ todosApi: { create: jest.fn() } }));

const create = jest.mocked(todosApi.create);
const queryClient = new QueryClient();

beforeEach(() => {
  create.mockReset();
  useAuthStore.setState({ accessToken: "token" });
});

it("creates the todo with what was written into the line", async () => {
  create.mockResolvedValue({} as never);

  await expect(createQuickTodo("Müll rausbringen #side", queryClient)).resolves.toBeNull();

  expect(create).toHaveBeenCalledWith("token", expect.objectContaining({ priorityLane: "SIDE", title: "Müll rausbringen" }));
});

it("says why when nobody is signed in", async () => {
  useAuthStore.setState({ accessToken: null });

  await expect(createQuickTodo("Müll", queryClient)).resolves.toContain("Nicht angemeldet");
  expect(create).not.toHaveBeenCalled();
});

it("answers with a message when saving fails", async () => {
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
  create.mockRejectedValue(new Error("offline"));

  await expect(createQuickTodo("Müll", queryClient)).resolves.toEqual(expect.any(String));
});
