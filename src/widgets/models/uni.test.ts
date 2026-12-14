import { UniEvent, UniToday } from "../../types";
import { buildUniWidgetView } from "./uni";

// Monday, 14 Dec 2026, 9:40 local time.
const NOW = new Date(2026, 11, 14, 9, 40);
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();

const lecture = (id: string, abbreviation: string, startAt: string): UniEvent => ({
  abbreviation,
  color: "BLUE",
  courseId: abbreviation,
  endAt: new Date(new Date(startAt).getTime() + 90 * 60_000).toISOString(),
  groupName: null,
  id,
  kind: "LECTURE",
  location: "V 38.04",
  possibleDeadline: false,
  source: "CAMPUS",
  startAt,
  title: abbreviation,
  topic: null
});

const today = (overrides: Partial<UniToday> = {}): UniToday => ({
  deadlines: [],
  nextEvent: null,
  nextExam: null,
  openAssignments: 0,
  status: { failing: false, feeds: 2, lastSuccessAt: null },
  todayEvents: [],
  upcomingExams: [],
  ...overrides
});

describe("buildUniWidgetView", () => {
  it("lays out the current week with today marked and what comes next", () => {
    const next = lecture("a", "ASE", at(14, 11, 30));
    const view = buildUniWidgetView(today({ nextEvent: next, todayEvents: [next] }), [next, lecture("o", "OPT", at(15, 9, 45))], NOW);

    expect(view).toMatchObject({ failing: false, headline: "1 Termin heute", setUp: true, weekLabel: "14. bis 20. Dez." });
    expect(view.days[0]).toMatchObject({ today: true, marks: [{ abbreviation: "ASE", kind: "lecture" }] });
    expect(view.days[1].marks[0].abbreviation).toBe("OPT");
    expect(view.next?.short).toBe("ASE, V 38.04");
    expect(view.agenda.map((row) => row.title)).toEqual(["ASE Vorlesung"]);
  });

  it("names the week in the header when nothing is coming", () => {
    expect(buildUniWidgetView(today(), [], NOW).headline).toBe("14. bis 20. Dez.");
  });

  it("asks for the setup without a calendar link", () => {
    expect(buildUniWidgetView(today({ status: { failing: false, feeds: 0, lastSuccessAt: null } }), [], NOW).setUp).toBe(false);
  });
});
