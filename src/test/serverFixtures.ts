import { CheckDetails, DiscoveredService, HealthCheckResult, MonitoredService } from "../types";

/** A website backend that is online. Tests change what they care about. */
export function makeService(overrides: Partial<MonitoredService> = {}): MonitoredService {
  return {
    avgLatency24h: null,
    enabled: true,
    expect: "2xx",
    failingSince: null,
    id: "s1",
    kind: "http",
    lastCheck: null,
    lastOkAt: null,
    name: "Backend",
    options: {},
    players24h: null,
    reason: null,
    recent: [],
    serverId: "a",
    source: "manual",
    status: "online",
    target: "http://localhost:3000/health",
    timeoutMs: 5000,
    uptime24h: null,
    uptime7d: null,
    warning: null,
    ...overrides
  };
}

/** The last check of a backend, fine and 41 ms by default. */
export function makeCheck(overrides: Partial<NonNullable<MonitoredService["lastCheck"]>> = {}, details: CheckDetails | null = null): NonNullable<MonitoredService["lastCheck"]> {
  return { checkedAt: new Date().toISOString(), details, error: null, latencyMs: 41, ok: true, processRunning: true, statusCode: 200, ...overrides };
}

/** A find on a server: a website with a health route by default. */
export function makeFind(overrides: Partial<DiscoveredService> = {}): DiscoveredService {
  return {
    command: "node /home/k/app/dist/main.js",
    details: null,
    directory: null,
    healthPath: "/api/health",
    key: "a:port:3000",
    kind: "http",
    name: "Grafana",
    nameSource: "health",
    port: 3000,
    statusCode: 200,
    suggestedTarget: "http://127.0.0.1:3000/api/health",
    via: "process",
    ...overrides
  };
}

/** The answer of a test call. */
export function makeTestResult(overrides: Partial<HealthCheckResult> = {}): HealthCheckResult {
  return { bodyPreview: null, details: null, error: null, latencyMs: 38, ok: true, processRunning: true, reason: null, slow: false, statusCode: 200, ...overrides };
}
