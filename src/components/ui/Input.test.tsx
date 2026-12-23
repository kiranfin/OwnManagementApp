import { fireEvent, render, screen } from "@testing-library/react-native";
import { digitsOnly, Input, InputProps } from "./Input";

const element = (props: InputProps) => <Input accessibilityLabel="Titel" {...props} />;
const input = () => screen.getByLabelText("Titel");

describe("Input", () => {
  // Regression: inside a BottomSheet the new value arrives a render late, the old one must not be written back.
  it("keeps the typed text while the parent still passes the old value", () => {
    const onChangeText = jest.fn();
    render(element({ onChangeText, value: "" }));

    fireEvent.changeText(input(), "M");

    expect(input().props.value).toBe("M");
    expect(onChangeText).toHaveBeenCalledWith("M");
  });

  it("follows a value the parent changes", () => {
    const { rerender } = render(element({ value: "" }));
    fireEvent.changeText(input(), "Milch");
    rerender(element({ value: "Milch" }));

    rerender(element({ value: "" }));

    expect(input().props.value).toBe("");
  });

  it("shows and reports the formatted text, also when the parent's value stays the same", () => {
    const onChangeText = jest.fn();
    render(element({ format: digitsOnly, onChangeText, value: "12" }));

    fireEvent.changeText(input(), "12a");

    expect(input().props.value).toBe("12");
    expect(onChangeText).toHaveBeenCalledWith("12");
  });
});
