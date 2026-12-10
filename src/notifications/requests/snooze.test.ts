import { activeSnooze, snoozeKey } from "./snooze";

const NOW = new Date(2026, 11, 10, 12, 0);
const at = (hour: number) => new Date(2026, 11, 10, hour, 0).toISOString();

describe("activeSnooze", () => {
  it("builds keys from module and item", () => {
    expect(snoozeKey("todos", "t1")).toBe("todos:t1");
  });

  it("returns the time of a snooze that is still ahead", () => {
    expect(activeSnooze({ "todos:t1": at(13) }, "todos:t1", NOW)).toEqual(new Date(at(13)));
  });

  it("returns null without a snooze, for a past one and for a broken value", () => {
    expect(activeSnooze({}, "todos:t1", NOW)).toBeNull();
    expect(activeSnooze({ "todos:t1": at(11) }, "todos:t1", NOW)).toBeNull();
    expect(activeSnooze({ "todos:t1": "kaputt" }, "todos:t1", NOW)).toBeNull();
  });

  it("returns null when the item's own reminder time lies after the snooze", () => {
    expect(activeSnooze({ "todos:t1": at(13) }, "todos:t1", NOW, new Date(at(15)))).toBeNull();
    expect(activeSnooze({ "todos:t1": at(13) }, "todos:t1", NOW, new Date(at(12)))).toEqual(new Date(at(13)));
  });
});
