import { makeFind } from "../test/serverFixtures";
import { AddressCheck, DiscoveredService } from "../types";
import { addedLabel, addLabel, addressKind, addressNote, checkedBackends, hiddenNote, offeredBackends, pendingShort, stageRows, suggestName } from "./serverConnect";

describe("addressKind", () => {
  it("recognises IPv4, IPv6 and host names like the backend", () => {
    expect(addressKind("203.0.113.7")).toBe("ipv4");
    expect(addressKind(" 192.168.1.20 ")).toBe("ipv4");
    expect(addressKind("2001:db8::1")).toBe("ipv6");
    expect(addressKind("[::1]")).toBe("ipv6");
    expect(addressKind("::ffff:203.0.113.7")).toBe("ipv6");
    expect(addressKind("1:2:3:4:5:6:7:8")).toBe("ipv6");
    expect(addressKind("Kiranfin.DuckDNS.org")).toBe("hostname");
    expect(addressKind("raspberrypi")).toBe("hostname");
    expect(addressKind("example.com.")).toBe("hostname");
  });

  it("refuses what is no machine address", () => {
    for (const input of ["", "  ", "kiranfin duckdns", "https://example.com", "example.com/x", "example.com:80", "-bad.com", "a..b", "999.1.1.1", "1.2.3", "ex_ample.com", "1:2:3:4:5:6:7", "1::2::3", "gggg::1", "x".repeat(64) + ".com"]) {
      expect(addressKind(input)).toBe("invalid");
    }
  });
});

describe("suggestName", () => {
  it("takes the first label of a domain and leaves an IP to the user", () => {
    expect(suggestName("kiranfin.duckdns.org")).toBe("kiranfin");
    expect(suggestName("Web-1.Example.com")).toBe("web-1");
    expect(suggestName("203.0.113.7")).toBe("");
    expect(suggestName("not valid")).toBe("");
    expect(suggestName("")).toBe("");
  });
});

describe("addressNote", () => {
  const check = (overrides: Partial<AddressCheck>): AddressCheck => ({ found: true, kind: "hostname", normalized: "kiranfin.duckdns.org", private: false, resolved: ["203.0.113.7"], ...overrides });

  it("says where a domain points to", () => {
    expect(addressNote(check({}))).toEqual({ text: "kiranfin.duckdns.org zeigt auf 203.0.113.7", tone: "ok" });
    expect(addressNote(check({ resolved: ["203.0.113.7", "203.0.113.8", "203.0.113.9"] }))?.text).toBe("kiranfin.duckdns.org zeigt auf 203.0.113.7 und 2 weitere");
  });

  it("calls a private address a home network and warns about a domain that does not resolve", () => {
    expect(addressNote(check({ kind: "ipv4", normalized: "192.168.1.20", private: true, resolved: ["192.168.1.20"] }))?.tone).toBe("home");
    expect(addressNote(check({ found: false, resolved: [] }))).toMatchObject({ tone: "warning" });
  });

  it("has nothing to say about a public IP", () => {
    expect(addressNote(check({ kind: "ipv4", normalized: "203.0.113.7" }))).toBeNull();
  });
});

describe("stageRows", () => {
  const states = (stage: Parameters<typeof stageRows>[0], expired = false) => stageRows(stage, {}, expired).map((row) => row.state);

  it("walks the three rows through the stages", () => {
    expect(states("open")).toEqual(["active", "todo", "todo"]);
    expect(states("started")).toEqual(["done", "active", "todo"]);
    expect(states("enrolled")).toEqual(["done", "done", "active"]);
    expect(states("reporting")).toEqual(["done", "done", "done"]);
  });

  it("marks the install row when the script failed and stops the spinner of an expired command", () => {
    expect(states("failed")).toEqual(["done", "failed", "todo"]);
    expect(stageRows("failed", {}, false)[1].label).toBe("Installation abgebrochen");
    expect(states("open", true)).toEqual(["todo", "todo", "todo"]);
  });

  it("words a row by its state and gives the active one a note", () => {
    const [first, second] = stageRows("started", {});

    expect(first).toMatchObject({ label: "Befehl gestartet", note: null });
    expect(second).toMatchObject({ label: "Agent wird installiert", note: "Lädt Node, legt den Nutzer om-agent an und startet den Dienst." });
  });

  it("shows when a step was seen, or the next time we saw when the app skipped it", () => {
    const times = { enrolled: "2026-12-17T14:03:00Z", started: "2026-12-17T14:02:00Z" };

    expect(stageRows("enrolled", times).map((row) => row.time)).toEqual(["2026-12-17T14:02:00Z", "2026-12-17T14:03:00Z", null]);
    expect(stageRows("enrolled", { enrolled: "2026-12-17T14:03:00Z" }).map((row) => row.time)).toEqual(["2026-12-17T14:03:00Z", "2026-12-17T14:03:00Z", null]);
  });
});

describe("backends of step 3", () => {
  const found = (port: number, healthPath: string | null): DiscoveredService =>
    makeFind({
      healthPath,
      key: `s1:port:${port}`,
      kind: healthPath ? "http" : "tcp",
      name: `app-${port}`,
      nameSource: "package",
      port,
      statusCode: healthPath ? 200 : null,
      suggestedTarget: healthPath ? `http://127.0.0.1:${port}${healthPath}` : `127.0.0.1:${port}`
    });
  const minecraft = makeFind({ key: "s1:port:25565", kind: "minecraft", port: 25565 });
  const container = makeFind({ key: "s1:docker:web", kind: "docker", port: null });
  const list = [found(3001, "/health"), found(5432, null), found(3002, "/healthz"), found(6379, null)];

  it("offers websites with a health route, Minecraft servers and open ports", () => {
    expect(offeredBackends(list).map((item) => item.port)).toEqual([3001, 5432, 3002, 6379]);
    expect(offeredBackends([minecraft]).map((item) => item.kind)).toEqual(["minecraft"]);
    expect(offeredBackends([makeFind({ healthPath: null })])).toEqual([]);
  });

  it("leaves units and containers for the form and says how many", () => {
    expect(offeredBackends([container])).toEqual([]);
    expect(hiddenNote([container])).toBe("1 weiterer Dienst steht unter Backend hinzufügen");
    expect(hiddenNote([container, makeFind({ healthPath: null }), found(3001, "/health")])).toBe("2 weitere Dienste stehen unter Backend hinzufügen");
    expect(hiddenNote(list)).toBeNull();
  });

  it("starts with everything checked and removes what the user unticked", () => {
    const offered = offeredBackends(list);

    expect(checkedBackends(offered, new Set()).map((item) => item.port)).toEqual([3001, 5432, 3002, 6379]);
    expect(checkedBackends(offered, new Set(["s1:port:3001"])).map((item) => item.port)).toEqual([5432, 3002, 6379]);
  });

  it("words the button and the toast", () => {
    expect(addLabel(0)).toBe("Fertig");
    expect(addLabel(1)).toBe("1 Backend hinzufügen");
    expect(addLabel(3)).toBe("3 Backends hinzufügen");
    expect(addedLabel(1)).toBe("1 Backend hinzugefügt");
    expect(addedLabel(3)).toBe("3 Backends hinzugefügt");
  });
});

describe("pendingShort", () => {
  it("takes two letters of the name", () => {
    expect(pendingShort("kiranfin")).toBe("KI");
    expect(pendingShort("web-1")).toBe("WE");
    expect(pendingShort("--")).toBe("S");
  });
});
