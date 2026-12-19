import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as alertStore from "../../store/alert.store";
import { useAuthStore } from "../../store/auth.store";
import { renderWithProviders as render } from "../../test/render";
import { LoginScreen } from "./LoginScreen";

const navigation = { navigate: jest.fn() };
const login = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.setState({ error: null, loading: false, login, savedAccounts: [] });
});

function fillAndSubmit(email: string, password: string) {
  fireEvent.changeText(screen.getByLabelText("E-Mail"), email);
  fireEvent.changeText(screen.getByLabelText("Passwort"), password);
  fireEvent.press(screen.getByText("Einloggen"));
}

describe("LoginScreen", () => {
  it("logs in with the trimmed email", async () => {
    login.mockResolvedValue(undefined);
    render(<LoginScreen navigation={navigation} />);

    fillAndSubmit("  kiran@example.com ", "geheim123");

    await waitFor(() => expect(login).toHaveBeenCalledWith({ email: "kiran@example.com", password: "geheim123" }));
  });

  it("shows an alert with the reason when the login fails", async () => {
    const alert = jest.spyOn(alertStore, "showAlert").mockImplementation(() => undefined);
    login.mockRejectedValue(new Error("E-Mail oder Passwort falsch"));
    render(<LoginScreen navigation={navigation} />);

    fillAndSubmit("kiran@example.com", "falsch");

    await waitFor(() => expect(alert).toHaveBeenCalledWith("Login fehlgeschlagen", "E-Mail oder Passwort falsch"));
  });

  it("shows the store error under the password field", () => {
    useAuthStore.setState({ error: "Server nicht erreichbar" });
    render(<LoginScreen navigation={navigation} />);

    expect(screen.getByText("Server nicht erreichbar")).toBeOnTheScreen();
  });

  it("opens the register screen", () => {
    render(<LoginScreen navigation={navigation} />);

    fireEvent.press(screen.getByText("Account erstellen"));
    expect(navigation.navigate).toHaveBeenCalledWith("Register");
  });

  it("offers saved accounts for a quick switch", async () => {
    const switchAccount = jest.fn().mockResolvedValue(undefined);
    useAuthStore.setState({
      savedAccounts: [{ accessToken: "a", lastUsedAt: "2026-12-09", refreshToken: "r", user: { displayName: "Lea", email: "lea@example.com", id: "lea" } as never }],
      switchAccount
    });
    render(<LoginScreen navigation={navigation} />);

    fireEvent.press(screen.getByText("Lea"));
    await waitFor(() => expect(switchAccount).toHaveBeenCalledWith("lea"));
  });
});
