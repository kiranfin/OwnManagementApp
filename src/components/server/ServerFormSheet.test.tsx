import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { ServerFormSheet, suggestShort } from "./ServerFormSheet";

describe("suggestShort", () => {
  it("takes the first letters of the words", () => {
    expect(suggestShort("Home Lab")).toBe("HL");
    expect(suggestShort("kiranfin-2")).toBe("K2");
    expect(suggestShort("kiranfin")).toBe("KI");
    expect(suggestShort("  ")).toBe("");
  });
});

describe("ServerFormSheet", () => {
  const renderSheet = (onSave = jest.fn()) =>
    render(<ServerFormSheet onClose={jest.fn()} onSave={onSave} saving={false} server={null} visible />);

  it("cannot save without a name", () => {
    const onSave = jest.fn();
    renderSheet(onSave);

    fireEvent.press(screen.getByText("Weiter zum Agent"));

    expect(onSave).not.toHaveBeenCalled();
  });

  it("suggests the short name, keeps the chosen color and sends empty optional fields as null", () => {
    const onSave = jest.fn();
    renderSheet(onSave);

    fireEvent.changeText(screen.getByLabelText("Name"), "kiranfin-2");
    fireEvent.press(screen.getByLabelText("Petrol"));
    fireEvent.changeText(screen.getByLabelText("Ort"), "Falkenstein");
    fireEvent.press(screen.getByText("Weiter zum Agent"));

    expect(onSave).toHaveBeenCalledWith({
      address: null,
      color: "teal",
      location: "Falkenstein",
      name: "kiranfin-2",
      provider: null,
      short: "K2"
    });
  });
});
