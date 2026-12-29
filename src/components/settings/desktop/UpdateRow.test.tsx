import { fireEvent, screen } from "@testing-library/react-native";
import { useDesktopUpdate } from "../../../hooks/useDesktopUpdate";
import { renderWithProviders as render } from "../../../test/render";
import { UpdateRow } from "./UpdateRow";

jest.mock("../../../hooks/useDesktopUpdate", () => ({ useDesktopUpdate: jest.fn() }));

const state = {
  checkedAt: 0,
  checking: false,
  checkNow: jest.fn(),
  failed: false,
  install: jest.fn(),
  installing: false,
  update: null,
  version: "0.31.7"
};

const show = (changes: Partial<ReturnType<typeof useDesktopUpdate>>) => {
  jest.mocked(useDesktopUpdate).mockReturnValue({ ...state, ...changes });
  render(<UpdateRow />);
};

beforeEach(() => jest.clearAllMocks());

it("searches on demand while there is nothing newer", () => {
  show({ checkedAt: new Date(2026, 11, 29, 9, 5).getTime() });

  expect(screen.getByText("Aktuell, zuletzt um 09:05 Uhr geprüft")).toBeTruthy();
  fireEvent.press(screen.getByText("Nach Updates suchen"));
  expect(state.checkNow).toHaveBeenCalled();
});

it("installs a newer version", () => {
  show({ update: { notes: "", version: "0.31.8" } });

  expect(screen.getByText("Version 0.31.8 ist da")).toBeTruthy();
  fireEvent.press(screen.getByText("Jetzt neu starten"));
  expect(state.install).toHaveBeenCalled();
});

it("says when the search failed", () => {
  show({ failed: true });

  expect(screen.getByText("Die Suche nach Updates ist fehlgeschlagen")).toBeTruthy();
});
