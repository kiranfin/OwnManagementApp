import { Todo } from "../types";
import { isRecurringEntry, toIgnoredEvent, withoutIgnored } from "./ignoredEvents";

const entry = (externalKey: string) => ({ endAt: null, externalKey, startAt: "2026-12-21T10:00:00.000Z", title: externalKey }) as Todo;

const single = entry("7");
const monday = entry("12:1000");
const tuesday = entry("12:2000");
const all = [single, monday, tuesday];

describe("ignored calendar events", () => {
  it("keeps everything while nothing is ignored", () => {
    expect(withoutIgnored(all, [])).toEqual(all);
  });

  it("hides a single event", () => {
    expect(withoutIgnored(all, [toIgnoredEvent(single, false)!])).toEqual([monday, tuesday]);
  });

  it("hides only the chosen date of a series", () => {
    expect(withoutIgnored(all, [toIgnoredEvent(monday, false)!])).toEqual([single, tuesday]);
  });

  it("hides every date of an ignored series", () => {
    expect(withoutIgnored(all, [toIgnoredEvent(monday, true)!])).toEqual([single]);
  });

  it("tells recurring entries apart", () => {
    expect(isRecurringEntry(monday)).toBe(true);
    expect(isRecurringEntry(single)).toBe(false);
  });
});
