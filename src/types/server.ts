// Server module. Mirrors OwnManagementBackend/src/server/server.types.ts and service-views.ts.

export type ServerColor = "blue" | "teal" | "plum" | "amber" | "green" | "red" | "stone";

/** The tag colors a server can have, in the order of the color picker. */
export const SERVER_COLORS: readonly ServerColor[] = ["blue", "teal", "plum", "amber", "green", "red", "stone"];

export type ServerMetricRange = "1h" | "24h" | "7d";
export type ServerMetricSeriesKey = "cpu" | "mem" | "netIn" | "netOut";

export type ServerMetrics = {
  range: ServerMetricRange;
  stepSeconds: number;
  /** points: [timestamp in ms, value]. cpu and mem are percent, the network series bytes per second. */
  series: { key: ServerMetricSeriesKey; points: [number, number][] }[];
};

export type ServiceExpect = "2xx" | "200" | "json";
export type ServiceStatus = "online" | "slow" | "offline" | "unknown" | "paused";
export type ServiceReason = "process_missing" | "timeout" | "refused" | "http_status" | "unexpected_body" | "error" | "agent_offline";

export type MonitoredService = {
  id: string;
  serverId: string;
  name: string;
  healthUrl: string;
  expect: ServiceExpect;
  timeoutMs: number;
  enabled: boolean;
  source: "manual" | "discovered";
  status: ServiceStatus;
  reason: ServiceReason | null;
  lastCheck: {
    checkedAt: string;
    ok: boolean;
    statusCode: number | null;
    latencyMs: number | null;
    error: string | null;
    processRunning: boolean | null;
  } | null;
  lastOkAt: string | null;
  /** Start of the current outage, null while online. */
  failingSince: string | null;
  uptime24h: number | null;
  uptime7d: number | null;
  avgLatency24h: number | null;
  /** Oldest first, at most 40. */
  recent: { checkedAt: string; state: "ok" | "slow" | "fail"; latencyMs: number | null }[];
};

export type HealthCheckResult = {
  ok: boolean;
  slow: boolean;
  statusCode: number | null;
  latencyMs: number | null;
  error: string | null;
  reason: Exclude<ServiceReason, "agent_offline"> | null;
  processRunning: boolean | null;
  bodyPreview: string | null;
};

export type DiscoveredService = {
  /** "<serverId>:port:4100", also the key for "Ignorieren". */
  key: string;
  via: "process" | "docker";
  name: string;
  port: number;
  command: string | null;
  directory: string | null;
  healthPath: string | null;
  statusCode: number | null;
  suggestedUrl: string;
};

export type ServerAgentState = "waiting" | "online" | "stale";

export type ServerHostInfo = {
  hostname: string | null;
  os: string | null;
  kernel: string | null;
  cpuCount: number | null;
  memTotal: number | null;
  diskTotal: number | null;
  bootedAt: string | null;
};

export type ServerLive = {
  /** Percent. */
  cpu: number | null;
  memUsed: number | null;
  memTotal: number | null;
  diskUsed: number | null;
  diskTotal: number | null;
  load: number | null;
  /** Bytes per second. */
  netIn: number | null;
  netOut: number | null;
  at: string;
};

export type ServiceCounts = { total: number; online: number; slow: number; offline: number };

export type ServerView = {
  id: string;
  name: string;
  /** Up to three characters for the tag tile. */
  short: string;
  color: ServerColor;
  provider: string | null;
  location: string | null;
  address: string | null;
  agent: { state: ServerAgentState; lastSeenAt: string | null; version: string | null; outdated: boolean };
  info: ServerHostInfo | null;
  live: ServerLive | null;
  traffic: { month: string | null; inBytes: number; outBytes: number };
  counts: ServiceCounts;
};

export type UptimeDay = {
  /** YYYY-MM-DD. */
  day: string;
  state: "ok" | "slow" | "fail" | "none";
  uptime: number | null;
};

export type ServerOverview = {
  servers: ServerView[];
  services: MonitoredService[];
  summary: ServiceCounts;
  /** The last 30 days, oldest first. */
  days: UptimeDay[];
  lastIncidentAt: string | null;
  updatedAt: string;
};

/** What "Server verbinden" shows: the command to run on the server. `code` is the readable form (7KQ4-MZ2P). */
export type ConnectCommand = { connectId: string; code: string; command: string; expiresAt: string };

/** The servers that connected with a command so far. */
export type ConnectStatus = { expiresAt: string; servers: { id: string; name: string }[] };
