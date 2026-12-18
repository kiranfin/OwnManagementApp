import { fireEvent, screen } from "@testing-library/react-native";
import { useAddressCheck } from "../../hooks/useServerConnect";
import { renderWithProviders as render } from "../../test/render";
import { AddressCheck } from "../../types";
import { ConnectAddressStep } from "./ConnectAddressStep";

jest.mock("../../hooks/useServerConnect");

const check = jest.fn();
const showCheck = (result: AddressCheck | null = null, checkedAddress: string | null = null) =>
  jest.mocked(useAddressCheck).mockReturnValue({ check, checkedAddress, checking: false, result });

const found: AddressCheck = { found: true, kind: "hostname", normalized: "kiranfin.duckdns.org", private: false, resolved: ["203.0.113.7"] };
const missing: AddressCheck = { found: false, kind: "hostname", normalized: "nope.example.org", private: false, resolved: [] };

describe("ConnectAddressStep", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    showCheck();
  });

  it("suggests the name from a domain while the name is untouched", () => {
    render(<ConnectAddressStep initial={null} onSubmit={jest.fn()} />);

    fireEvent.changeText(screen.getByLabelText("IP oder Domain"), "kiranfin.duckdns.org");

    expect(screen.getByLabelText("Name").props.value).toBe("kiranfin");
  });

  it("keeps a name the user typed", () => {
    render(<ConnectAddressStep initial={null} onSubmit={jest.fn()} />);

    fireEvent.changeText(screen.getByLabelText("Name"), "Mein Server");
    fireEvent.changeText(screen.getByLabelText("IP oder Domain"), "kiranfin.duckdns.org");

    expect(screen.getByLabelText("Name").props.value).toBe("Mein Server");
  });

  it("blocks an address that is neither an IP nor a domain", () => {
    const onSubmit = jest.fn();
    render(<ConnectAddressStep initial={null} onSubmit={onSubmit} />);

    fireEvent.changeText(screen.getByLabelText("Name"), "Test");
    fireEvent.changeText(screen.getByLabelText("IP oder Domain"), "not an address");
    fireEvent(screen.getByLabelText("IP oder Domain"), "blur");
    fireEvent.press(screen.getByText("Befehl erstellen"));

    expect(screen.getByText("Das ist weder eine IP noch eine Domain")).toBeTruthy();
    expect(check).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("checks the address first and goes on when it is found", () => {
    const onSubmit = jest.fn();
    check.mockImplementation((_address: string, done: (result: AddressCheck | null) => void) => done(found));
    render(<ConnectAddressStep initial={null} onSubmit={onSubmit} />);

    fireEvent.changeText(screen.getByLabelText("IP oder Domain"), "kiranfin.duckdns.org");
    fireEvent.press(screen.getByText("Befehl erstellen"));

    expect(onSubmit).toHaveBeenCalledWith({ address: "kiranfin.duckdns.org", name: "kiranfin" });
  });

  it("warns about a domain that points nowhere and goes on with Trotzdem weiter", () => {
    const onSubmit = jest.fn();
    showCheck(missing, "nope.example.org");
    render(<ConnectAddressStep initial={null} onSubmit={onSubmit} />);

    fireEvent.changeText(screen.getByLabelText("IP oder Domain"), "nope.example.org");

    expect(screen.getByText(/Domain nicht gefunden/)).toBeTruthy();
    fireEvent.press(screen.getByText("Trotzdem weiter"));
    expect(onSubmit).toHaveBeenCalledWith({ address: "nope.example.org", name: "nope" });
  });

  it("does not go on when the check says a domain is not found on the first press", () => {
    const onSubmit = jest.fn();
    check.mockImplementation((_address: string, done: (result: AddressCheck | null) => void) => done(missing));
    render(<ConnectAddressStep initial={null} onSubmit={onSubmit} />);

    fireEvent.changeText(screen.getByLabelText("IP oder Domain"), "nope.example.org");
    fireEvent.press(screen.getByText("Befehl erstellen"));

    expect(onSubmit).not.toHaveBeenCalled();
  });
});
