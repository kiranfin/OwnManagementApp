import { apiRequest } from "./client";
import {
  DiscoveredService,
  HealthCheckResult,
  MonitoredService,
  ServerMetricRange,
  ServerMetrics,
  ServerMetricType,
  ServerOverview,
  ServiceExpect
} from "../types";

export type ServiceInput = {
  name: string;
  healthUrl: string;
  expect: ServiceExpect;
  timeoutMs: number;
  source?: "manual" | "discovered";
};

export type ServiceUpdate = Partial<Omit<ServiceInput, "source">> & { enabled?: boolean };

export type ServiceTestInput = Pick<ServiceInput, "expect" | "healthUrl" | "timeoutMs">;

export const serverApi = {
  access: (token: string) => apiRequest<{ allowed: boolean }>("/server/access", { token }),
  overview: (token: string) => apiRequest<ServerOverview>("/server/overview", { token }),
  metrics: (token: string, type: ServerMetricType, range: ServerMetricRange) =>
    apiRequest<ServerMetrics>(`/server/metrics?type=${type}&range=${range}`, { token }),
  services: (token: string) => apiRequest<MonitoredService[]>("/server/services", { token }),
  createService: (token: string, input: ServiceInput) =>
    apiRequest<MonitoredService>("/server/services", { body: input, method: "POST", token }),
  updateService: (token: string, id: string, input: ServiceUpdate) =>
    apiRequest<MonitoredService>(`/server/services/${id}`, { body: input, method: "PATCH", token }),
  removeService: (token: string, id: string) =>
    apiRequest<{ success: true }>(`/server/services/${id}`, { method: "DELETE", token }),
  checkService: (token: string, id: string) =>
    apiRequest<MonitoredService>(`/server/services/${id}/check`, { method: "POST", token }),
  testService: (token: string, input: ServiceTestInput) =>
    apiRequest<HealthCheckResult>("/server/services/test", { body: input, method: "POST", token }),
  discovered: (token: string) => apiRequest<DiscoveredService[]>("/server/discovered", { token }),
  dismiss: (token: string, key: string) =>
    apiRequest<{ success: true }>("/server/discovered/dismiss", { body: { key }, method: "POST", token })
};
