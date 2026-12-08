import { fireEvent, render, screen } from "@testing-library/react-native";
import { Checkbox, TodoCheck } from "./Checkbox";

describe("Checkbox", () => {
  it("reports the flipped value and exposes its state", () => {
    const onChange = jest.fn();
    render(<Checkbox accessibilityLabel="Milch abhaken" checked={false} onChange={onChange} />);

    const box = screen.getByRole("checkbox", { name: "Milch abhaken" });
    expect(box).not.toBeChecked();

    fireEvent.press(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("ignores presses while disabled", () => {
    const onChange = jest.fn();
    render(<Checkbox accessibilityLabel="Milch" checked disabled onChange={onChange} />);

    fireEvent.press(screen.getByRole("checkbox", { name: "Milch" }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox", { name: "Milch" })).toBeDisabled();
  });
});

describe("TodoCheck", () => {
  it("shows done todos as checked", () => {
    const onPress = jest.fn();
    render(<TodoCheck accessibilityLabel="Steuer erledigt" done onPress={onPress} />);

    fireEvent.press(screen.getByRole("checkbox", { name: "Steuer erledigt" }));
    expect(screen.getByRole("checkbox", { name: "Steuer erledigt" })).toBeChecked();
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
