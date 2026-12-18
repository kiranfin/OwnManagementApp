import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { ServerView } from "../../types";
import { ServerFormSheet } from "./ServerFormSheet";

const server: ServerView = {
  address: "10.0.0.5",
  agent: { lastSeenAt: null, outdated: false, sharedWithOtherAccounts: false, state: "online", version: "1.1.0" },
  color: "blue",
  counts: { offline: 0, online: 0, slow: 0, total: 0 },
  id: "s1",
  info: null,
  live: null,
  location: null,
  name: "kiranfin",
  provider: "Hetzner",
  short: "KI",
  traffic: { inBytes: 0, month: null, outBytes: 0 }
};

describe("ServerFormSheet", () => {
  const renderSheet = (onSave = jest.fn(), onRemove = jest.fn()) =>
    render(<ServerFormSheet onClose={jest.fn()} onRemove={onRemove} onSave={onSave} saving={false} server={server} visible />);

  it("starts with what the server has now", () => {
    renderSheet();

    expect(screen.getByLabelText("Name").props.value).toBe("kiranfin");
    expect(screen.getByLabelText("Anbieter").props.value).toBe("Hetzner");
  });

  it("cannot save without a name", () => {
    const onSave = jest.fn();
    renderSheet(onSave);

    fireEvent.changeText(screen.getByLabelText("Name"), "  ");
    fireEvent.press(screen.getByText("Speichern"));

    expect(onSave).not.toHaveBeenCalled();
  });

  it("keeps the chosen color and sends emptied optional fields as null", () => {
    const onSave = jest.fn();
    renderSheet(onSave);

    fireEvent.changeText(screen.getByLabelText("Name"), "kiranfin-2");
    fireEvent.press(screen.getByLabelText("Petrol"));
    fireEvent.changeText(screen.getByLabelText("Anbieter"), "");
    fireEvent.changeText(screen.getByLabelText("Ort"), "Falkenstein");
    fireEvent.press(screen.getByText("Speichern"));

    expect(onSave).toHaveBeenCalledWith({
      address: "10.0.0.5",
      color: "teal",
      location: "Falkenstein",
      name: "kiranfin-2",
      provider: null,
      short: "KI"
    });
  });

  it("offers to remove the server", () => {
    const onRemove = jest.fn();
    renderSheet(jest.fn(), onRemove);

    fireEvent.press(screen.getByText("Server entfernen"));

    expect(onRemove).toHaveBeenCalled();
  });
});
