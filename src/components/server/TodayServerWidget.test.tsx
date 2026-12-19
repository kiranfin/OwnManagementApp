import { screen } from "@testing-library/react-native";
import { createTestQueryClient, renderWithProviders } from "../../test/render";
import { makeService } from "../../test/serverFixtures";
import { ServerOverview, ServerView } from "../../types";
import { countServices } from "../../utils/server";
import { TodayServerWidget } from "./TodayServerWidget";

jest.mock("@react-navigation/native", () => ({ useIsFocused: () => true }));

const NOW = "2026-12-17T12:00:00.000Z";

const server: ServerView = {
  address: null,
  agent: { lastSeenAt: NOW, outdated: false, sharedWithOtherAccounts: false, state: "online", version: "1.0.0" },
  color: "blue",
  counts: { offline: 0, online: 0, slow: 0, total: 0 },
  id: "a",
  info: null,
  live: null,
  location: null,
  name: "Server 1",
  provider: null,
  short: "S1",
  traffic: { inBytes: 0, month: null, outBytes: 0 }
};

function renderWidget(overview: ServerOverview) {
  // No session in the test, so the query stays disabled and answers from the seeded cache.
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(["server", "overview"], overview);
  return renderWithProviders(<TodayServerWidget onPress={jest.fn()} />, { queryClient });
}

const overviewOf = (servers: ServerView[]): ServerOverview => ({
  days: [],
  lastIncidentAt: null,
  pending: [],
  servers,
  services: [],
  summary: { offline: 0, online: 0, slow: 0, total: 0 },
  updatedAt: NOW
});

describe("TodayServerWidget", () => {
  it("shows nothing for an account that has not connected a server yet", () => {
    renderWidget(overviewOf([]));

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the tile once the account has a server", () => {
    renderWidget(overviewOf([server]));

    expect(screen.getByRole("button", { name: /^Server:/ })).toBeTruthy();
  });

  it("counts a backend with a warning as online and names it", () => {
    const survival = makeService({ kind: "minecraft", name: "Survival", serverId: "a", status: "warning", target: "localhost:25565", warning: "full" });
    renderWidget({ ...overviewOf([server]), services: [survival], summary: countServices([survival]) });

    expect(screen.getByRole("button", { name: "Server: 1 / 1 Backends online, Survival: Voll, Server 1" })).toBeTruthy();
  });
});
