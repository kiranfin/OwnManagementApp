import { screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { ServerView } from "../../types";
import { AgentCard, SHARED_AGENT_HINT } from "./AgentCards";

const server = (sharedWithOtherAccounts: boolean): ServerView => ({
  address: "10.0.0.5",
  agent: { lastSeenAt: null, outdated: false, sharedWithOtherAccounts, state: "online", version: "1.5.0" },
  color: "blue",
  counts: { offline: 0, online: 0, slow: 0, total: 0 },
  id: "s1",
  info: null,
  live: null,
  location: null,
  name: "kiranfin",
  provider: null,
  short: "KI",
  traffic: { inBytes: 0, month: null, outBytes: 0 }
});

describe("AgentCard", () => {
  it("says when the agent also reports to another account", () => {
    render(<AgentCard onReinstall={jest.fn()} server={server(true)} />);

    expect(screen.getByText(SHARED_AGENT_HINT)).toBeTruthy();
  });

  it("stays quiet for an agent that only reports here", () => {
    render(<AgentCard onReinstall={jest.fn()} server={server(false)} />);

    expect(screen.queryByText(SHARED_AGENT_HINT)).toBeNull();
  });
});
