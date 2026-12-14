import { canSyncNow, isLinked, isSyncStale, nextEpisodeText, nextEpisodeTextWithTime, syncStatusText } from "./watchSync";

// Sunday 13 Dec 2026, 12:00 local time
const NOW = new Date(2026, 11, 13, 12, 0);
const at = (day: number, hour = 0, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();

describe("nextEpisodeText", () => {
  it("names today, tomorrow, the weekday and later the date", () => {
    expect(nextEpisodeText({ nextEpisodeAt: at(13, 20), nextEpisodeLabel: "Folge 7" }, NOW)).toBe("Folge 7 · Heute");
    expect(nextEpisodeText({ nextEpisodeAt: at(14), nextEpisodeLabel: "Folge 7" }, NOW)).toBe("Folge 7 · Morgen");
    expect(nextEpisodeText({ nextEpisodeAt: at(17), nextEpisodeLabel: "Folge 7" }, NOW)).toBe("Folge 7 · Do");
    expect(nextEpisodeText({ nextEpisodeAt: at(24), nextEpisodeLabel: "Staffel 2, Folge 1" }, NOW)).toBe("Staffel 2, Folge 1 · Do, 24. Dez");
  });

  it("is null when nothing is announced or it is in the past", () => {
    expect(nextEpisodeText({ nextEpisodeAt: null, nextEpisodeLabel: null }, NOW)).toBeNull();
    expect(nextEpisodeText({ nextEpisodeAt: at(10), nextEpisodeLabel: "Folge 3" }, NOW)).toBeNull();
    expect(nextEpisodeText({}, NOW)).toBeNull();
  });

  it("adds the air time only when the source knows it", () => {
    expect(nextEpisodeTextWithTime({ nextEpisodeAt: at(17, 20, 15), nextEpisodeLabel: "Folge 7" }, NOW)).toBe("Folge 7 · Do, 20:15");
    expect(nextEpisodeTextWithTime({ nextEpisodeAt: at(17), nextEpisodeLabel: "Folge 7" }, NOW)).toBe("Folge 7 · Do");
  });
});

describe("sync state", () => {
  it("describes the age of the last sync", () => {
    expect(syncStatusText({ syncedAt: null }, NOW)).toBeNull();
    expect(syncStatusText({ syncedAt: new Date(NOW.getTime() - 20_000).toISOString() }, NOW)).toBe("Stand: gerade eben");
    expect(syncStatusText({ syncedAt: new Date(NOW.getTime() - 5 * 60_000).toISOString() }, NOW)).toBe("Stand: vor 5 Min.");
    expect(syncStatusText({ syncedAt: new Date(NOW.getTime() - 3 * 3_600_000).toISOString() }, NOW)).toBe("Stand: vor 3 Std.");
    expect(syncStatusText({ syncedAt: new Date(NOW.getTime() - 24 * 3_600_000).toISOString() }, NOW)).toBe("Stand: vor 1 Tag");
    expect(syncStatusText({ syncedAt: new Date(NOW.getTime() - 72 * 3_600_000).toISOString() }, NOW)).toBe("Stand: vor 3 Tagen");
  });

  it("allows a manual sync once a minute", () => {
    expect(canSyncNow({ syncedAt: null }, NOW)).toBe(true);
    expect(canSyncNow({ syncedAt: new Date(NOW.getTime() - 30_000).toISOString() }, NOW)).toBe(false);
    expect(canSyncNow({ syncedAt: new Date(NOW.getTime() - 61_000).toISOString() }, NOW)).toBe(true);
  });

  it("flags an automatic entry that was not synced for a day", () => {
    const old = new Date(NOW.getTime() - 25 * 3_600_000).toISOString();

    expect(isSyncStale({ autoSync: true, syncedAt: old }, NOW)).toBe(true);
    expect(isSyncStale({ autoSync: false, syncedAt: old }, NOW)).toBe(false);
    expect(isSyncStale({ autoSync: true, syncedAt: null }, NOW)).toBe(false);
  });

  it("knows whether an entry is linked", () => {
    expect(isLinked({ externalId: "TVMAZE:1" })).toBe(true);
    expect(isLinked({ externalId: null })).toBe(false);
    expect(isLinked({})).toBe(false);
  });
});
