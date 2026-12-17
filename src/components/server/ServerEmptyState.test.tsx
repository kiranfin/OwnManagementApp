import { fireEvent, screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { PendingConnect } from "../../types";
import { ServerEmptyState } from "./ServerEmptyState";

const pending: PendingConnect = { address: "kiranfin.duckdns.org", connectId: "c1", expiresAt: new Date(2026, 11, 17, 14, 20).toISOString(), name: "kiranfin", stage: "started" };

describe("ServerEmptyState", () => {
  it("explains that there is no server and starts the connect flow", () => {
    const onConnect = jest.fn();
    render(<ServerEmptyState onConnect={onConnect} onOpenPending={jest.fn()} pending={[]} />);

    expect(screen.getByText("Noch kein Server")).toBeTruthy();
    expect(screen.queryByText("Angefangen")).toBeNull();
    fireEvent.press(screen.getByText("Neu verbinden"));
    expect(onConnect).toHaveBeenCalled();
  });

  it("lists started connections and opens one", () => {
    const onOpenPending = jest.fn();
    render(<ServerEmptyState onConnect={jest.fn()} onOpenPending={onOpenPending} pending={[pending]} />);

    expect(screen.getByText("Angefangen")).toBeTruthy();
    expect(screen.getByText("Wartet auf Verbindung, bis 14:20")).toBeTruthy();
    fireEvent.press(screen.getByText("kiranfin"));
    expect(onOpenPending).toHaveBeenCalledWith(pending);
  });
});
