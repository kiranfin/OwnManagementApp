import { nightFromSessions, SessionLike } from "./sleepSessions";

const at = (day: number, hour: number, minute = 0) => Date.UTC(2026, 11, day, hour, minute);
const iso = (value: number) => new Date(value).toISOString();
const session = (start: number, end: number, stages: SessionLike["stages"] = undefined): SessionLike => ({ endTime: iso(end), stages, startTime: iso(start) });
const stage = (start: number, end: number, kind: number) => ({ endTime: iso(end), stage: kind, startTime: iso(start) });
const WINDOW = { from: at(20, 17), to: at(21, 13) };

describe("nightFromSessions", () => {
  it("takes a session without stages as the whole night", () => {
    const night = nightFromSessions([session(at(20, 22, 30), at(21, 6, 30))], WINDOW.from, WINDOW.to, "c1");

    expect(night).toMatchObject({ asleepMin: 480, awakeMin: 0, bedAt: iso(at(20, 22, 30)), source: "HEALTH_CONNECT", wakeAt: iso(at(21, 6, 30)) });
    expect(night?.stages).toBeUndefined();
  });

  it("reads stages and counts the awake blocks as awake time", () => {
    const stages = [stage(at(20, 22), at(21, 0), 4), stage(at(21, 0), at(21, 0, 20), 1), stage(at(21, 0, 20), at(21, 3), 5), stage(at(21, 3), at(21, 6), 6)];
    const night = nightFromSessions([session(at(20, 22), at(21, 6), stages)], WINDOW.from, WINDOW.to, "c1");

    expect(night).toMatchObject({ asleepMin: 460, awakeMin: 20, awakenings: [{ at: iso(at(21, 0)), min: 20 }] });
    expect(night?.stages?.map((entry) => entry.stage)).toEqual(["light", "awake", "deep", "rem"]);
  });

  it("joins sessions that follow each other closely", () => {
    const night = nightFromSessions([session(at(20, 23), at(21, 2)), session(at(21, 2, 20), at(21, 6))], WINDOW.from, WINDOW.to, "c1");

    expect(night).toMatchObject({ bedAt: iso(at(20, 23)), wakeAt: iso(at(21, 6)) });
  });

  it("takes the longest night and ignores naps and short sessions", () => {
    const night = nightFromSessions([session(at(20, 19), at(20, 19, 40)), session(at(20, 23), at(21, 7))], WINDOW.from, WINDOW.to, "c1");

    expect(night?.bedAt).toBe(iso(at(20, 23)));
    expect(nightFromSessions([session(at(21, 1), at(21, 3))], WINDOW.from, WINDOW.to, "c1")).toBeNull();
  });

  it("ignores sessions that start outside the window", () => {
    expect(nightFromSessions([session(at(19, 22), at(20, 6))], WINDOW.from, WINDOW.to, "c1")).toBeNull();
  });
});
