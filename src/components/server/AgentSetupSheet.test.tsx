import { screen } from "@testing-library/react-native";
import { renderWithProviders as render } from "../../test/render";
import { ServerView } from "../../types";
import { AgentSetupSheet } from "./AgentSetupSheet";

function server(agent: ServerView["agent"]): ServerView {
  return {
    address: null,
    agent,
    color: "teal",
    counts: { offline: 0, online: 0, slow: 0, total: 0 },
    id: "b",
    info: null,
    live: null,
    location: null,
    name: "kiranfin-2",
    provider: null,
    short: "K2",
    traffic: { inBytes: 0, month: null, outBytes: 0 }
  };
}

const waiting = { lastSeenAt: null, outdated: false, state: "waiting", version: null } as const;
const online = { lastSeenAt: "2026-12-16T10:00:00Z", outdated: false, state: "online", version: "1.0.0" } as const;
const setup = { agentToken: "token-123", installCommand: "curl -fsSL https://om.example/api/agent/install.sh | sudo bash -s -- token-123" };

describe("AgentSetupSheet", () => {
  it("shows the install command and waits for the agent", () => {
    render(<AgentSetupSheet onClose={jest.fn()} server={server(waiting)} setup={setup} visible />);

    expect(screen.getByText(setup.installCommand)).toBeTruthy();
    expect(screen.getByText("Wartet auf den ersten Bericht des Agents")).toBeTruthy();
  });

  it("turns to connected when a report arrives after the sheet opened", () => {
    const view = render(<AgentSetupSheet onClose={jest.fn()} server={server(waiting)} setup={setup} visible />);

    view.rerender(<AgentSetupSheet onClose={jest.fn()} server={server(online)} setup={setup} visible />);

    expect(screen.getByText("Agent verbunden")).toBeTruthy();
  });

  it("does not count the old agent that still reports after a new key was asked for", () => {
    render(<AgentSetupSheet onClose={jest.fn()} server={server(online)} setup={setup} visible />);

    expect(screen.queryByText("Agent verbunden")).toBeNull();
  });

  it("shows the key itself and a hint when the backend has no public address", () => {
    render(<AgentSetupSheet onClose={jest.fn()} server={server(waiting)} setup={{ agentToken: "token-123", installCommand: null }} visible />);

    expect(screen.getByText("Das Backend kennt seine öffentliche Adresse nicht")).toBeTruthy();
    expect(screen.getByText("token-123")).toBeTruthy();
  });
});
