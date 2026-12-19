import { ConnectionState, LiveConnection, SocketLike, connectionReducer, parseLiveMessage, reconnectDelay, socketUrl } from "./liveConnection";

class FakeSocket implements SocketLike {
  onclose: SocketLike["onclose"] = null;
  onmessage: SocketLike["onmessage"] = null;
  onopen: SocketLike["onopen"] = null;
  sent: string[] = [];
  closed = false;

  send(data: string) {
    this.sent.push(data);
  }

  close() {
    this.closed = true;
  }

  say(message: object) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }
}

function build(token: string | null = "t1", refreshed: string | null = "t2") {
  const sockets: FakeSocket[] = [];
  let current = token;
  const refreshToken = jest.fn(() => {
    current = refreshed;
    return Promise.resolve(refreshed);
  });
  const connection = new LiveConnection({
    createSocket: () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket;
    },
    getToken: () => current,
    getUrl: () => "wss://om.example/api/live",
    refreshToken
  });

  return { connection, refreshToken, sockets };
}

describe("connectionReducer", () => {
  const state = (status: ConnectionState["status"], attempt = 0): ConnectionState => ({ attempt, status });

  it("goes idle -> connecting -> open and forgets the failed tries once open", () => {
    expect(connectionReducer(state("idle"), "start")).toEqual(state("connecting"));
    expect(connectionReducer(state("connecting", 3), "opened")).toEqual(state("open"));
  });

  it("counts a drop as one more failed try and tries again from waiting", () => {
    expect(connectionReducer(state("open"), "closed")).toEqual(state("waiting", 1));
    expect(connectionReducer(state("waiting", 1), "closed")).toEqual(state("waiting", 2));
    expect(connectionReducer(state("waiting", 2), "start")).toEqual(state("connecting", 2));
  });

  it("stays idle when a closed socket is reported after stop, and stop always ends idle", () => {
    expect(connectionReducer(state("idle"), "closed")).toEqual(state("idle"));
    expect(connectionReducer(state("open", 0), "stop")).toEqual(state("idle"));
    expect(connectionReducer(state("open"), "start")).toEqual(state("open"));
    expect(connectionReducer(state("idle"), "opened")).toEqual(state("idle"));
  });
});

describe("helpers", () => {
  it("doubles the pause up to half a minute", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(reconnectDelay)).toEqual([1000, 2000, 4000, 8000, 16000, 30000, 30000]);
  });

  it("turns the api address into the socket address", () => {
    expect(socketUrl("https://om.example/api")).toBe("wss://om.example/api/live");
    expect(socketUrl("http://192.168.1.5:3000/api/")).toBe("ws://192.168.1.5:3000/api/live");
  });

  it("reads json messages with a type and ignores everything else", () => {
    expect(parseLiveMessage('{"type":"ready"}')).toEqual({ type: "ready" });
    for (const raw of [null, 5, "nope", "[]", "null", '{"x":1}', '{"type":5}']) expect(parseLiveMessage(raw)).toBeNull();
  });
});

describe("LiveConnection", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("opens on the first holder, sends the token as the first message and is up after ready", () => {
    const { connection, sockets } = build();
    const changed = jest.fn();
    connection.onStatus(changed);

    connection.acquire();
    sockets[0].onopen?.();
    expect(JSON.parse(sockets[0].sent[0])).toEqual({ token: "t1", type: "auth" });
    expect(connection.isUp()).toBe(false);

    sockets[0].say({ type: "ready" });
    expect(connection.isUp()).toBe(true);
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it("shares one socket between holders and closes it when the last one lets go", () => {
    const { connection, sockets } = build();

    const first = connection.acquire();
    const second = connection.acquire();
    expect(sockets).toHaveLength(1);

    first();
    first();
    expect(sockets[0].closed).toBe(false);

    second();
    expect(sockets[0].closed).toBe(true);
    expect(connection.isUp()).toBe(false);
  });

  it("hands events to the handlers of their type only", () => {
    const { connection, sockets } = build();
    const overview = jest.fn();
    const progress = jest.fn();
    connection.subscribe("server.overview", overview);
    const off = connection.subscribe("connect.progress", progress);
    connection.acquire();

    sockets[0].say({ overview: { servers: [] }, type: "server.overview" });
    sockets[0].say({ stage: "started", type: "connect.progress" });
    off();
    sockets[0].say({ stage: "enrolled", type: "connect.progress" });

    expect(overview).toHaveBeenCalledWith({ overview: { servers: [] }, type: "server.overview" });
    expect(progress).toHaveBeenCalledTimes(1);
  });

  it("reconnects after a drop with a growing pause", () => {
    const { connection, sockets } = build();
    connection.acquire();
    sockets[0].say({ type: "ready" });

    sockets[0].onclose?.({ code: 1006 });
    expect(connection.isUp()).toBe(false);
    jest.advanceTimersByTime(999);
    expect(sockets).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(sockets).toHaveLength(2);

    sockets[1].onclose?.({ code: 1006 });
    jest.advanceTimersByTime(1999);
    expect(sockets).toHaveLength(2);
    jest.advanceTimersByTime(1);
    expect(sockets).toHaveLength(3);
  });

  it("asks for a fresh token when the backend refuses it, and uses it for the next try", async () => {
    const { connection, refreshToken, sockets } = build("old", "fresh");
    connection.acquire();

    sockets[0].onclose?.({ code: 4401 });
    await Promise.resolve();
    jest.advanceTimersByTime(1000);
    sockets[1].onopen?.();

    expect(refreshToken).toHaveBeenCalledTimes(1);
    expect(JSON.parse(sockets[1].sent[0])).toEqual({ token: "fresh", type: "auth" });
  });

  it("does not open without a session", () => {
    const { connection, sockets } = build(null);

    connection.acquire();

    expect(sockets).toHaveLength(0);
  });

  it("closes in the background, comes back with the app and never reconnects without a holder", () => {
    const { connection, sockets } = build();
    const release = connection.acquire();

    connection.setActive(false);
    expect(sockets[0].closed).toBe(true);
    jest.advanceTimersByTime(60_000);
    expect(sockets).toHaveLength(1);

    connection.setActive(true);
    expect(sockets).toHaveLength(2);

    release();
    sockets[1].onclose?.({ code: 1006 });
    jest.advanceTimersByTime(60_000);
    expect(sockets).toHaveLength(2);
  });

  it("ignores messages and closes of a socket it already left", () => {
    const { connection, sockets } = build();
    const handler = jest.fn();
    connection.subscribe("x", handler);
    const release = connection.acquire();

    release();
    sockets[0].say({ type: "x" });
    sockets[0].onclose?.({ code: 1000 });

    expect(handler).not.toHaveBeenCalled();
    expect(connection.isUp()).toBe(false);
  });
});
