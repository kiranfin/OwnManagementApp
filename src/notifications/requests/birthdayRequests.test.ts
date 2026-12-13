import { Birthday, GiftIdea } from "../../types";
import { buildBirthdayRequests, MAX_BIRTHDAY_NOTIFICATIONS, resolveLeadDays } from "./birthdayRequests";

jest.mock("expo-notifications", () => ({
  SchedulableTriggerInputTypes: { DATE: "date" }
}));

// Sunday 13 Dec 2026, 12:00
const NOW = new Date(2026, 11, 13, 12, 0);

const gift = (id: string, done = false): GiftIdea => ({ done, doneAt: null, id, note: null, position: 0, priceCents: null, title: id, url: null });

function birthday(overrides: Partial<Birthday>): Birthday {
  return { day: 21, id: "b1", month: 12, name: "Lena", note: null, year: 2001, ...overrides };
}

const build = (list: Birthday[], lead = 7) => buildBirthdayRequests(list, "09:00", lead, NOW);

describe("birthday reminders", () => {
  it("adds an early reminder with age and open ideas next to the one on the day", () => {
    const requests = build([birthday({ giftIdeas: [gift("a"), gift("b"), gift("c", true)] })]);

    expect(requests.map((request) => request.identifier)).toEqual(["birthday-lead-b1-2026", "birthday-b1-2026"]);
    expect(requests[0].content.title).toBe("Lena hat in 7 Tagen Geburtstag");
    expect(requests[0].content.body).toBe("Wird 25 · 2 Geschenkideen offen");
    expect(requests[1].content.title).toBe("Lena hat heute Geburtstag");
  });

  it("words one day and a single idea", () => {
    const [lead] = build([birthday({ day: 15, giftIdeas: [gift("a")], leadDays: 1 })]);

    expect(lead.content.title).toBe("Lena hat morgen Geburtstag");
    expect(lead.content.body).toBe("Wird 25 · 1 Geschenkidee offen");
  });

  it("nudges when there is neither an age nor an idea", () => {
    const [lead] = build([birthday({ year: null })]);

    expect(lead.content.body).toBe("Zeit, ein Geschenk zu überlegen.");
  });

  it("skips the early reminder when its moment is past or it is turned off", () => {
    expect(build([birthday({ day: 16 })]).map((request) => request.identifier)).toEqual(["birthday-b1-2026"]);
    expect(build([birthday({ leadDays: 0 })]).map((request) => request.identifier)).toEqual(["birthday-b1-2026"]);
    expect(build([birthday({})], 0).map((request) => request.identifier)).toEqual(["birthday-b1-2026"]);
  });

  it("lets a person's own lead time win over the default", () => {
    expect(resolveLeadDays({ leadDays: 3 }, 7)).toBe(3);
    expect(resolveLeadDays({ leadDays: 0 }, 7)).toBe(0);
    expect(resolveLeadDays({}, 7)).toBe(7);
    expect(resolveLeadDays({ leadDays: null }, 14)).toBe(14);
  });

  it("counts back over the year change", () => {
    const [lead, day] = build([birthday({ day: 3, month: 1 })]);

    expect(lead.identifier).toBe("birthday-lead-b1-2027");
    expect(day.identifier).toBe("birthday-b1-2027");
    expect(new Date((lead.trigger as { date: Date }).date)).toEqual(new Date(2026, 11, 27, 9, 0));
  });

  it("puts the early reminder on 21 Feb for 29 Feb in a common year", () => {
    const [lead] = buildBirthdayRequests([birthday({ day: 29, month: 2 })], "09:00", 7, new Date(2027, 1, 1, 12, 0));

    expect(new Date((lead.trigger as { date: Date }).date)).toEqual(new Date(2027, 1, 21, 9, 0));
  });

  it("keeps the nearest 30 over early and day reminders together", () => {
    const people = Array.from({ length: 40 }, (_, index) => birthday({ day: 14 + (index % 17), id: `b${index}`, name: `P${index}`, month: 12 }));
    const requests = build(people);

    expect(requests).toHaveLength(MAX_BIRTHDAY_NOTIFICATIONS);
    const dates = requests.map((request) => (request.trigger as { date: Date }).date.getTime());
    expect(dates).toEqual([...dates].sort((a, b) => a - b));
  });
});
