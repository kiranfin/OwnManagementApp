import { screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { useFinanceLockStore } from "../../store/financeLock.store";
import { renderWithProviders as render } from "../../test/render";
import { FinanceLockGate } from "./FinanceLockGate";

jest.mock("./FinanceUnlockScreen", () => {
  const { Text: Label } = jest.requireActual("react-native");
  return { FinanceUnlockScreen: () => <Label>PIN Seite</Label> };
});

const initial = useFinanceLockStore.getState();

beforeEach(() => useFinanceLockStore.setState({ ...initial, enabled: false, hydrated: true, unlockedAt: null }));

const open = () =>
  render(
    <FinanceLockGate>
      <Text>Finanzen offen</Text>
    </FinanceLockGate>
  );

describe("FinanceLockGate", () => {
  it("shows the module when there is no PIN", () => {
    open();
    expect(screen.getByText("Finanzen offen")).toBeTruthy();
  });

  it("shows the PIN page instead of the module while it is locked", () => {
    useFinanceLockStore.setState({ enabled: true, unlockedAt: null });
    open();

    expect(screen.getByText("PIN Seite")).toBeTruthy();
    expect(screen.queryByText("Finanzen offen")).toBeNull();
  });

  it("opens once the PIN was entered", () => {
    useFinanceLockStore.setState({ enabled: true, unlockedAt: Date.now() });
    open();
    expect(screen.getByText("Finanzen offen")).toBeTruthy();
  });

  it("shows nothing of the module until the settings are read", () => {
    useFinanceLockStore.setState({ enabled: true, hydrated: false });
    open();

    expect(screen.queryByText("Finanzen offen")).toBeNull();
    expect(screen.queryByText("PIN Seite")).toBeNull();
  });
});
