/** One message from the backend: `type` says what happened, the rest is its content. */
export type LiveEvent = { type: string } & Record<string, unknown>;
export type LiveHandler = (event: LiveEvent) => void;

/** The part of `WebSocket` the connection uses, so tests can bring their own. */
export type SocketLike = {
  close(code?: number, reason?: string): void;
  onclose: ((event: { code: number }) => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onopen: (() => void) | null;
  send(data: string): void;
};

export type ConnectionDeps = {
  createSocket: (url: string) => SocketLike;
  getToken: () => string | null;
  getUrl: () => string;
  /** Called when the backend refuses the token (4401). Resolves to a fresh token, or null when the session is gone. */
  refreshToken: () => Promise<string | null>;
};

/** idle: nobody needs it. connecting: socket open, auth sent. open: the backend said ready. waiting: closed, retry planned. */
export type ConnectionState = { status: "idle" | "connecting" | "open" | "waiting"; attempt: number };
export type ConnectionAction = "start" | "opened" | "closed" | "stop";

const CLOSE_UNAUTHORIZED = 4401;
const FIRST_RETRY_MS = 1000;
const MAX_RETRY_MS = 30 * 1000;

export const IDLE: ConnectionState = { attempt: 0, status: "idle" };

/** How the connection moves. A close while nobody needs the socket stays idle, a close otherwise counts one more failed try. */
export function connectionReducer(state: ConnectionState, action: ConnectionAction): ConnectionState {
  switch (action) {
    case "start":
      return state.status === "idle" || state.status === "waiting" ? { attempt: state.attempt, status: "connecting" } : state;
    case "opened":
      return state.status === "connecting" ? { attempt: 0, status: "open" } : state;
    case "closed":
      return state.status === "idle" ? state : { attempt: state.attempt + 1, status: "waiting" };
    case "stop":
      return IDLE;
  }
}

/** One second, then doubling up to half a minute. */
export function reconnectDelay(attempt: number): number {
  return Math.min(MAX_RETRY_MS, FIRST_RETRY_MS * 2 ** Math.max(0, attempt - 1));
}

/** `https://host/api` becomes `wss://host/api/live`. */
export function socketUrl(apiUrl: string): string {
  return `${apiUrl.replace(/\/+$/, "").replace(/^http/, "ws")}/live`;
}

export function parseLiveMessage(raw: unknown): LiveEvent | null {
  if (typeof raw !== "string") return null;

  try {
    const message: unknown = JSON.parse(raw);
    return typeof message === "object" && message !== null && typeof (message as { type?: unknown }).type === "string" ? (message as LiveEvent) : null;
  } catch {
    // Not JSON: nothing the app knows, so it is ignored.
    return null;
  }
}

/**
 * The app's one socket to the backend. Screens that want live data hold it open (`acquire`), the last one to let go closes
 * it, and it reconnects with a growing pause when the connection drops. The token goes in the first message, never in the URL.
 */
export class LiveConnection {
  private state: ConnectionState = IDLE;
  private holders = 0;
  private active = true;
  private socket: SocketLike | null = null;
  private retry: ReturnType<typeof setTimeout> | null = null;
  private readonly handlers = new Map<string, Set<LiveHandler>>();
  private readonly listeners = new Set<() => void>();

  constructor(private readonly deps: ConnectionDeps) {}

  /** Asks for the socket and returns the way to let go of it. */
  acquire = (): (() => void) => {
    this.holders += 1;
    this.sync();
    let released = false;

    return () => {
      if (released) return;
      released = true;
      this.holders -= 1;
      this.sync();
    };
  };

  subscribe = (type: string, handler: LiveHandler): (() => void) => {
    const set = this.handlers.get(type) ?? new Set<LiveHandler>();
    set.add(handler);
    this.handlers.set(type, set);

    return () => {
      set.delete(handler);
    };
  };

  /** The app went to the background (false) or came back (true): the socket is not kept in the background. */
  setActive(active: boolean) {
    this.active = active;
    this.sync();
  }

  /** For `useSyncExternalStore`. */
  onStatus = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  isUp = (): boolean => this.state.status === "open";

  private sync() {
    const wanted = this.holders > 0 && this.active;
    if (wanted && (this.state.status === "idle" || this.state.status === "waiting") && !this.retry) this.open();
    if (!wanted && this.state.status !== "idle") this.shutDown();
  }

  private move(action: ConnectionAction) {
    const before = this.state.status === "open";
    this.state = connectionReducer(this.state, action);
    if (before !== this.isUp()) this.listeners.forEach((listener) => listener());
  }

  private open() {
    const token = this.deps.getToken();
    if (!token) return;

    this.move("start");
    const socket = this.deps.createSocket(this.deps.getUrl());
    this.socket = socket;

    socket.onopen = () => socket.send(JSON.stringify({ token, type: "auth" }));
    socket.onmessage = (event) => this.receive(socket, event.data);
    socket.onclose = (event) => this.closed(socket, event.code);
  }

  private receive(socket: SocketLike, raw: unknown) {
    if (socket !== this.socket) return;

    const event = parseLiveMessage(raw);
    if (!event) return;
    if (event.type === "ready") {
      this.move("opened");
      return;
    }

    this.handlers.get(event.type)?.forEach((handler) => handler(event));
  }

  private closed(socket: SocketLike, code: number) {
    if (socket !== this.socket) return;

    this.socket = null;
    this.move("closed");
    if (this.holders === 0 || !this.active) return;

    if (code === CLOSE_UNAUTHORIZED) {
      void this.deps.refreshToken().then(() => this.planRetry());
      return;
    }
    this.planRetry();
  }

  private planRetry() {
    if (this.retry || this.holders === 0 || !this.active) return;

    this.retry = setTimeout(() => {
      this.retry = null;
      this.sync();
    }, reconnectDelay(this.state.attempt));
  }

  private shutDown() {
    if (this.retry) clearTimeout(this.retry);
    this.retry = null;

    const socket = this.socket;
    this.socket = null;
    this.move("stop");
    socket?.close();
  }
}
