import { apiRequest } from "./client";
import {
  ConnectCommand,
  ConnectStatus,
  DiscoveredService,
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
  healthUrl: string;
  expect: ServiceExpect;
  timeoutMs: number;
  source?: "manual" | "discovered";
};

export type ServiceUpdate = Partial<Omit<ServiceInput, "source">> & { enabled?: boolean };

export type ServiceTestInput = Pick<ServiceInput, "expect" | "healthUrl" | "serverId" | "timeoutMs">;

export const serverApi = {
  overview: (token: string) => apiRequest<ServerOverview>("/server/overview", { token }),
  /** A command for the server page. With `serverId` it is bound to that server ("Neu verbinden"). */
  createConnect: (token: string, serverId?: string) =>
    apiRequest<ConnectCommand>("/server/connect", { body: serverId ? { serverId } : {}, method: "POST", token }),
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
  updateService: (token: string, id: string, input: ServiceUpdate) =>
    apiRequest<MonitoredService>(`/server/services/${id}`, { body: input, method: "PATCH", timeoutMs: AGENT_WAIT_MS, token }),
  removeService: (token: string, id: string) =>
    apiRequest<{ success: true }>(`/server/services/${id}`, { method: "DELETE", token }),
  checkService: (token: string, id: string) =>
    apiRequest<MonitoredService>(`/server/services/${id}/check`, { method: "POST", timeoutMs: AGENT_WAIT_MS, token }),
  testService: (token: string, input: ServiceTestInput) =>
    apiRequest<HealthCheckResult>("/server/services/test", { body: input, method: "POST", timeoutMs: AGENT_WAIT_MS, token })
};
