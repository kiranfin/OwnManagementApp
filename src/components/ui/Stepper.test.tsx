import { fireEvent, render, screen } from "@testing-library/react-native";
import { Stepper } from "./Stepper";

describe("Stepper", () => {
  it("steps with the buttons", () => {
    const onChange = jest.fn();
    render(<Stepper accessibilityLabel="Menge" onChange={onChange} step={10} unit="g" value={60} />);

    fireEvent.press(screen.getByRole("button", { name: "Mehr" }));
    fireEvent.press(screen.getByRole("button", { name: "Weniger" }));

    expect(onChange).toHaveBeenNthCalledWith(1, 70);
    expect(onChange).toHaveBeenNthCalledWith(2, 50);
  });

  it("stays inside min and max", () => {
    const onChange = jest.fn();
    render(<Stepper accessibilityLabel="Menge" max={100} min={0} onChange={onChange} step={10} value={95} />);

    fireEvent.press(screen.getByRole("button", { name: "Mehr" }));

    expect(onChange).toHaveBeenCalledWith(100);
  });

  it("exposes increment and decrement actions to screen readers", () => {
    const onChange = jest.fn();
    render(<Stepper accessibilityLabel="Menge" onChange={onChange} step={25} value={450} />);

    const stepper = screen.getByLabelText("Menge");
    fireEvent(stepper, "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    fireEvent(stepper, "accessibilityAction", { nativeEvent: { actionName: "decrement" } });

    expect(onChange).toHaveBeenNthCalledWith(1, 475);
    expect(onChange).toHaveBeenNthCalledWith(2, 425);
  });

  it("takes a typed value, also with a decimal comma", () => {
    const onChange = jest.fn();
    render(<Stepper accessibilityLabel="Gewicht" decimals={1} onChange={onChange} value={78} />);

    const input = screen.getByLabelText("Gewicht, Wert");
    fireEvent(input, "focus");
    fireEvent.changeText(input, "78,4");
    fireEvent(input, "blur");

    expect(onChange).toHaveBeenCalledWith(78.4);
  });
});
