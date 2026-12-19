import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { PinPad } from "./PinPad";

describe("PinPad", () => {
  it("reports digits and the delete key", () => {
    const onDigit = jest.fn();
    const onBackspace = jest.fn();
    render(<PinPad onBackspace={onBackspace} onDigit={onDigit} />);

    fireEvent.press(screen.getByRole("button", { name: "7" }));
    fireEvent.press(screen.getByRole("button", { name: "0" }));
    fireEvent.press(screen.getByRole("button", { name: "Letzte Ziffer löschen" }));

    expect(onDigit.mock.calls).toEqual([["7"], ["0"]]);
    expect(onBackspace).toHaveBeenCalledTimes(1);
  });

  it("shows the fingerprint key only when it is offered", () => {
    const onBiometric = jest.fn();
    const { rerender } = render(<PinPad onBackspace={jest.fn()} onDigit={jest.fn()} />);
    expect(screen.queryByRole("button", { name: "Mit Fingerabdruck entsperren" })).toBeNull();

    rerender(<PinPad onBackspace={jest.fn()} onBiometric={onBiometric} onDigit={jest.fn()} />);
    fireEvent.press(screen.getByRole("button", { name: "Mit Fingerabdruck entsperren" }));
    expect(onBiometric).toHaveBeenCalledTimes(1);
  });

  it("ignores presses while it is disabled", () => {
    const onDigit = jest.fn();
    render(<PinPad disabled onBackspace={jest.fn()} onDigit={onDigit} />);

    fireEvent.press(screen.getByRole("button", { name: "5" }));
    expect(onDigit).not.toHaveBeenCalled();
  });
});
