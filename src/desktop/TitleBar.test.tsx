import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { TitleBar } from "./TitleBar";

const mockWindow = {
  close: jest.fn(() => Promise.resolve()),
  isMaximized: jest.fn(() => Promise.resolve(false)),
  minimize: jest.fn(() => Promise.resolve()),
  onResized: jest.fn(() => Promise.resolve(() => undefined)),
  toggleMaximize: jest.fn(() => Promise.resolve())
};
jest.mock("@tauri-apps/api/window", () => ({ getCurrentWindow: () => mockWindow }));

beforeEach(() => jest.clearAllMocks());

it("minimizes, maximizes and closes the window", async () => {
  render(<TitleBar />);
  await waitFor(() => expect(mockWindow.isMaximized).toHaveBeenCalled());

  fireEvent.press(screen.getByRole("button", { name: "Minimieren" }));
  fireEvent.press(screen.getByRole("button", { name: "Maximieren" }));
  fireEvent.press(screen.getByRole("button", { name: "Schließen" }));

  expect(mockWindow.minimize).toHaveBeenCalledTimes(1);
  expect(mockWindow.toggleMaximize).toHaveBeenCalledTimes(1);
  expect(mockWindow.close).toHaveBeenCalledTimes(1);
});

it("offers to make a maximized window smaller again", async () => {
  mockWindow.isMaximized.mockResolvedValueOnce(true);

  render(<TitleBar />);

  expect(await screen.findByRole("button", { name: "Verkleinern" })).toBeTruthy();
});
