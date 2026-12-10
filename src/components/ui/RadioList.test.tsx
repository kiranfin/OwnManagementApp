import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { RadioList } from "./RadioList";

const options = [
  { label: "Alle Mannschaften", value: "all" },
  { label: "Erwachsene", subtitle: "Bezirksklasse", value: "1" }
];

describe("RadioList", () => {
  it("marks the selected row and reports a press on another row", () => {
    const onChange = jest.fn();
    render(<RadioList onChange={onChange} options={options} value="all" />);

    expect(screen.getByRole("radio", { name: /Alle Mannschaften/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: /Erwachsene/ })).not.toBeChecked();

    fireEvent.press(screen.getByRole("radio", { name: /Erwachsene/ }));
    expect(onChange).toHaveBeenCalledWith("1");
  });
});
