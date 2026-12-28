import { screen } from "@testing-library/react-native";
import { renderWithProviders } from "../../test/render";
import { TodosScreen } from "./TodosScreen";

jest.mock("../../hooks/useTodos", () => ({ useTodos: () => ({ data: [], isError: false, isLoading: false, refetch: jest.fn() }) }));
jest.mock("../../hooks/useTodoActions", () => ({ useTodoActions: () => ({ create: jest.fn() }) }));
jest.mock("../../hooks/useAfterTransition", () => ({ useAfterTransition: () => true }));
// The link waits for the app to be in front and for transitions, neither exists here.
jest.mock("../../hooks/useLinkAction", () => ({
  useLinkAction: (trigger: object | null, action: () => void) => {
    const { useEffect } = jest.requireActual<typeof import("react")>("react");
    useEffect(() => {
      if (trigger) action();
      // eslint-disable-next-line react-hooks/exhaustive-deps -- once per mount, like the real hook does once per link
    }, []);
  }
}));

describe("TodosScreen", () => {
  it("opens the create sheet for a link while the calendar is shown", () => {
    renderWithProviders(<TodosScreen route={{ params: { create: true } }} />);

    expect(screen.getByLabelText("Titel")).toBeTruthy();
  });
});
