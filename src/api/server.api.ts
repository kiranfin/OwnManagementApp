import { apiRequest } from "./client";
import {
  AddressCheck,
  ConnectCommand,
  ConnectStatus,
  DiscoveredService,
  CheckKind,
  CheckOptions,
  HealthCheckResult,
  MonitoredService,
  ServerColor,
  ServerMetricRange,
  ServerMetrics,
  ServerOverview,
  ServerView,
  ServiceExpect
} from "../types";

/** The agent answers a test or a check within 20 seconds, the app waits a little longer than that. */
const AGENT_WAIT_MS = 25_000;

export type ServerInput = {
  name: string;
  short: string;
  color: ServerColor;
  provider: string | null;
  location: string | null;
  address: string | null;
};

export type ServiceInput = {
  serverId: string;
  name: string;
  kind: CheckKind;
  target: string;
  options?: CheckOptions;
  expect?: ServiceExpect;
  timeoutMs?: number;
  source?: "manual" | "discovered";
};

/** The kind cannot be changed after creating a backend. */
export type ServiceUpdate = Partial<Omit<ServiceInput, "kind" | "source">> & { enabled?: boolean };

/** What a command is for: a new server by name and address, or an existing one ("Erneut verbinden"). */
export type ConnectTarget = { name: string; address: string } | { serverId: string };

/** One backend picked after connecting. */
export type BulkServiceItem = { name: string; kind: CheckKind; target: string };

export type ServiceTestInput = Pick<ServiceInput, "expect" | "kind" | "options" | "serverId" | "target" | "timeoutMs">;

export const serverApi = {
  overview: (token: string) => apiRequest<ServerOverview>("/server/overview", { token }),
  /** Format, DNS and private network of what the user typed. The backend never connects to the address. */
  checkAddress: (token: string, address: string) =>
    apiRequest<AddressCheck>("/server/connect/check", { body: { address }, method: "POST", token }),
  /** A command for one server. A new one with the same name replaces the old one. */
  createConnect: (token: string, target: ConnectTarget) =>
    apiRequest<ConnectCommand>("/server/connect", { body: target, method: "POST", token }),
  /** Withdraws a command before its server exists (409 once it does). */
  cancelConnect: (token: string, connectId: string) => apiRequest<void>(`/server/connect/${connectId}`, { method: "DELETE", token }),
  connectStatus: (token: string, connectId: string) => apiRequest<ConnectStatus>(`/server/connect/${connectId}`, { token }),
  updateServer: (token: string, id: string, input: Partial<ServerInput>) =>
    apiRequest<ServerView>(`/server/servers/${id}`, { body: input, method: "PATCH", token }),
  removeServer: (token: string, id: string) =>
    apiRequest<{ success: true }>(`/server/servers/${id}`, { method: "DELETE", token }),
  reorderServers: (token: string, ids: string[]) =>
    apiRequest<{ success: true }>("/server/servers/order", { body: { ids }, method: "PUT", token }),
  metrics: (token: string, serverId: string, range: ServerMetricRange) =>
    apiRequest<ServerMetrics>(`/server/servers/${serverId}/metrics?range=${range}`, { token }),
  discovered: (token: string, serverId: string) =>
    apiRequest<DiscoveredService[]>(`/server/servers/${serverId}/discovered`, { timeoutMs: AGENT_WAIT_MS, token }),
  dismiss: (token: string, key: string) =>
    apiRequest<{ success: true }>("/server/discovered/dismiss", { body: { key }, method: "POST", token }),
  createService: (token: string, input: ServiceInput) =>
    apiRequest<MonitoredService>("/server/services", { body: input, method: "POST", timeoutMs: AGENT_WAIT_MS, token }),
  /** The backends picked after connecting, up to 20 at once. The agent checks them right away, so this may wait for it. */
  addServices: (token: string, serverId: string, items: BulkServiceItem[]) =>
    apiRequest<MonitoredService[]>("/server/services/bulk", { body: { items, serverId }, method: "POST", timeoutMs: AGENT_WAIT_MS, token }),
  updateService: (token: string, id: string, input: ServiceUpdate) =>
    apiRequest<MonitoredService>(`/server/services/${id}`, { body: input, method: "PATCH", timeoutMs: AGENT_WAIT_MS, token }),
  removeService: (token: string, id: string) =>
    apiRequest<{ success: true }>(`/server/services/${id}`, { method: "DELETE", token }),
  checkService: (token: string, id: string) =>
    apiRequest<MonitoredService>(`/server/services/${id}/check`, { method: "POST", timeoutMs: AGENT_WAIT_MS, token }),
  testService: (token: string, input: ServiceTestInput) =>
    apiRequest<HealthCheckResult>("/server/services/test", { body: input, method: "POST", timeoutMs: AGENT_WAIT_MS, token })
};
