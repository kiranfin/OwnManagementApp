import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders } from "../../test/render";
import { ColorChoice } from "./ColorChoice";

const OPTIONS = [
  { label: "Blau", swatch: "#0000FF", value: "BLUE" },
  { label: "Rot", swatch: "#FF0000", value: "RED" }
];

describe("ColorChoice", () => {
  it("picks a preset", () => {
    const onChange = jest.fn();
    renderWithProviders(<ColorChoice onChange={onChange} options={OPTIONS} value="BLUE" />);

    fireEvent.press(screen.getByRole("radio", { name: "Rot" }));

    expect(onChange).toHaveBeenCalledWith("RED");
  });

  it("shows a color of the wheel as its own dot", () => {
    renderWithProviders(<ColorChoice onChange={jest.fn()} options={OPTIONS} value="#123456" />);

    expect(screen.getByRole("radio", { name: "Eigene Farbe" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Weitere Farben" })).toBeTruthy();
  });
});
