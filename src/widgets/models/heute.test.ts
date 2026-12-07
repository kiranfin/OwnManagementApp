import { Birthday, TodayDashboard, Todo } from "../../types";
import { buildHeuteView } from "./heute";

// The lucide icons of the app are ES modules that jest does not load, and this model never draws them.
jest.mock("../../components/ui/icons", () => ({}));

const NOW = new Date(2026, 11, 7, 12, 0);
const at = (day: number, hour = 9) => new Date(2026, 11, day, hour).toISOString();

function todo(id: string, startAt: string, patch: Partial<Todo> = {}): Todo {
  return {
    area: "PERSONAL",
    calendarEnabled: false,
    category: null,
    completedAt: null,
    description: null,
    endAt: null,
    id,
    priorityLane: "MAIN",
    reminderAt: null,
    startAt,
    status: "OPEN",
    title: id,
    ...patch
  };
}

const dashboard = { household: { dueToday: [{ id: "a" }, { id: "b" }], overdue: [{ id: "a" }] }, integrations: { weather: null } } as unknown as TodayDashboard;
const lea: Birthday = { day: 8, id: "l", month: 12, name: "Lea", note: null, year: 2000 };

describe("buildHeuteView", () => {
  const todos = [todo("Steuer", at(6, 10)), todo("Zahnarzt", at(7, 14)), todo("Übung", at(7, 16), { priorityLane: "UNI_WORK" }), todo("Paket", at(7, 17), { priorityLane: "SIDE" })];
  const view = buildHeuteView({ birthdays: [lea], dashboard, todos }, NOW);

  it("writes the date and the counts", () => {
    expect(view.day).toBe(7);
    expect(view.weekday).toBe("Montag");
    expect(view.month).toBe("Dezember");
    expect(view.countText).toBe("4 offen, 1 drüber");
    expect(view.next).toBe("4 offen, als Nächstes Zahnarzt 14:00");
  });

  it("puts overdue first and tags the lanes", () => {
    expect(view.rows.map((row) => row.id)).toEqual(["Steuer", "Zahnarzt", "Übung", "Paket"]);
    expect(view.rows[0].right).toEqual({ kind: "overdue", text: "1 Tag drüber" });
    expect(view.rows[1].right).toEqual({ kind: "time", text: "14:00" });
    expect(view.rows[2].right).toEqual({ kind: "pill", text: "Uni", tone: "green" });
    expect(view.rows[3].right).toEqual({ kind: "pill", text: "Side", tone: "amber" });
  });

  it("builds the tiles for household and a birthday tomorrow, none for missing departures", () => {
    expect(view.tiles).toEqual([
      { kind: "household", title: "Haushalt", value: "2 fällig" },
      { kind: "birthday", title: "Geburtstag", value: "Lea, morgen" }
    ]);
  });

  it("works with nothing loaded yet", () => {
    const empty = buildHeuteView({}, NOW);
    expect(empty.rows).toEqual([]);
    expect(empty.tiles).toEqual([]);
    expect(empty.next).toBe("0 offen");
    expect(empty.weather).toBeNull();
  });
});
