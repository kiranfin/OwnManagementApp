import type { HexColor } from "./tag";
// Server module. Mirrors OwnManagementBackend/src/server/server.types.ts and service-views.ts.

/** A named tag tone or a color picked on the wheel. */
export type ServerColor = NamedServerColor | HexColor;

export type NamedServerColor = "blue" | "teal" | "plum" | "amber" | "green" | "red" | "stone";

/** The tag colors a server can have, in the order of the color picker. */
export const SERVER_COLORS: readonly NamedServerColor[] = ["blue", "teal", "plum", "amber", "green", "red", "stone"];

export type ServerMetricRange = "1h" | "24h" | "7d";
export type ServerMetricSeriesKey = "cpu" | "mem" | "netIn" | "netOut";

export type ServerMetrics = {
  range: ServerMetricRange;
  stepSeconds: number;
  /** points: [timestamp in ms, value]. cpu and mem are percent, the network series bytes per second. */
  series: { key: ServerMetricSeriesKey; points: [number, number][] }[];
};

export type ServiceExpect = "2xx" | "200" | "json";

/** What a backend checks: a website, a Minecraft server, a TCP port, a systemd unit or a Docker container. */
export type CheckKind = "http" | "minecraft" | "tcp" | "systemd" | "docker";

/** `warning` is online with something to look at (certificate, full server, restarting). */
export type ServiceStatus = "online" | "slow" | "warning" | "offline" | "unknown" | "paused";
export type ServiceReason =
  | "process_missing"
  | "timeout"
  | "refused"
  | "http_status"
  | "unexpected_body"
  | "not_minecraft"
  | "unit_missing"
  | "unit_failed"
  | "container_missing"
  | "container_stopped"
  | "docker_unreadable"
  | "error"
  | "agent_offline"
  | "agent_outdated";

/** What a service in `warning` status has to show. */
export type ServiceWarning = "cert_expiring" | "full" | "restarting";

/** Settings that only some kinds read. The backend fills the defaults. */
export type CheckOptions = {
  /** Websites: follow redirects (default true). */
  followRedirects?: boolean;
  /** Websites: warn this many days before the certificate ends, 0 is off (default 14). */
  certWarnDays?: number;
  /** Minecraft: keep the player count of every check (default true). */
  trackPlayers?: boolean;
  /** systemd and Docker: warn from this many restarts per hour (default 3). */
  restartWarnPerHour?: number;
};

/** What a check found besides up or down. Only the fields of its kind are set. */
export type CheckDetails = {
  version?: string;
  motd?: string;
  players?: { online: number; max: number; sample?: string[] };
  certExpiresAt?: string;
  redirectedTo?: string;
  activeState?: string;
  subState?: string;
  activeSince?: string;
  memoryBytes?: number;
  restarts?: number;
  image?: string;
  health?: string;
};

export type MonitoredService = {
  id: string;
  serverId: string;
  name: string;
  kind: CheckKind;
  /** URL, host:port, unit name or container name, depending on `kind`. */
  target: string;
  options: CheckOptions;
  expect: ServiceExpect;
  timeoutMs: number;
  enabled: boolean;
  source: "manual" | "discovered";
  status: ServiceStatus;
  reason: ServiceReason | null;
  warning: ServiceWarning | null;
  lastCheck: {
    checkedAt: string;
    ok: boolean;
    statusCode: number | null;
    latencyMs: number | null;
    error: string | null;
    processRunning: boolean | null;
    details: CheckDetails | null;
  } | null;
  lastOkAt: string | null;
  /** Start of the current outage, null while online. */
  failingSince: string | null;
  uptime24h: number | null;
  uptime7d: number | null;
  avgLatency24h: number | null;
  /** Oldest first, at most 40. */
  recent: { checkedAt: string; state: "ok" | "slow" | "fail"; latencyMs: number | null }[];
  /** Minecraft: highest player count per hour of the last 24 hours, oldest first. Null for other kinds. */
  players24h: number[] | null;
};

export type HealthCheckResult = {
  ok: boolean;
  slow: boolean;
  statusCode: number | null;
  latencyMs: number | null;
  error: string | null;
  reason: Exclude<ServiceReason, "agent_offline" | "agent_outdated"> | null;
  processRunning: boolean | null;
  bodyPreview: string | null;
  details: CheckDetails | null;
};

/** How a found service got its name: "port" means nothing better than "Dienst auf Port N" was found. */
export type NameSource = "docker" | "package" | "env" | "systemd" | "health" | "path" | "port";

export type DiscoveredService = {
  /** "<serverId>:port:4100", also the key for "Ignorieren". */
  key: string;
  via: "process" | "docker";
  name: string;
  nameSource: NameSource;
  kind: CheckKind;
  /** Null for a container without a published port. */
  port: number | null;
  /** What the probe saw, e.g. version and players of a Minecraft server. */
  details: CheckDetails | null;
  command: string | null;
  directory: string | null;
  healthPath: string | null;
  statusCode: number | null;
  /** What goes into the target field of the backend. */
  suggestedTarget: string;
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
  agent: {
    state: ServerAgentState;
    lastSeenAt: string | null;
    version: string | null;
    outdated: boolean;
    /** The agent also reports for another account (only that fact, never whose). */
    sharedWithOtherAccounts: boolean;
  };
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
  /** Commands that wait for their server. */
  pending: PendingConnect[];
  updatedAt: string;
};

/** Where a connect command stands. The backend moves it forward by itself: `failed` only before `enrolled`. */
export type ConnectStage = "open" | "started" | "failed" | "enrolled" | "reporting";

/** What the entered address looks like to the backend: format, what a domain points to, private network or not. */
export type AddressCheck = {
  kind: "ipv4" | "ipv6" | "hostname" | "invalid";
  normalized: string;
  resolved: string[];
  private: boolean;
  /** False for a domain that does not resolve. An IP is always found. */
  found: boolean;
};

/** Whether the install came from the entered address. `from` is where it really came from. */
export type AddressMatch = { matches: boolean; from: string };

/** What "Server verbinden" shows: the command to run on the server. `code` is the readable form (7KQ4-MZ2P). */
export type ConnectCommand = { connectId: string; code: string; command: string; expiresAt: string };

/** Where a command stands and what connected with it. `failReason` is German text from the backend. */
export type ConnectStatus = {
  expiresAt: string;
  servers: { id: string; name: string }[];
  stage: ConnectStage;
  failReason: string | null;
  addressMatch: AddressMatch | null;
};

/** The live socket's `connect.progress` event, one per stage change. */
export type ConnectProgress = {
  connectId: string;
  stage: ConnectStage;
  failReason: string | null;
  addressMatch: AddressMatch | null;
  server: { id: string; name: string } | null;
};

/** A command that no server used yet: shown as "wartet auf Verbindung". */
export type PendingConnect = { connectId: string; name: string; address: string; expiresAt: string; stage: ConnectStage };
