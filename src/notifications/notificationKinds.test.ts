import { HOUSEHOLD_CATEGORY, HOUSEHOLD_LATE_CATEGORY, householdCategoryFor, kindForCategory, NOTIFICATION_KINDS, TODO_CATEGORY } from "./notificationKinds";

describe("notification kinds", () => {
  it("gives each type its own channel, icon and tone", () => {
    const { household, todo } = NOTIFICATION_KINDS;
    expect(household.channelId).not.toBe(todo.channelId);
    expect(household.smallIcon).not.toBe(todo.smallIcon);
    expect(household.color).not.toBe(todo.color);
    expect([todo.subtitle, household.subtitle]).toEqual(["Todo", "Haushalt"]);
  });

  it("finds the type of a category, and nothing for categories without their own look", () => {
    expect(kindForCategory(TODO_CATEGORY)).toBe("todo");
    expect(kindForCategory(HOUSEHOLD_CATEGORY)).toBe("household");
    expect(kindForCategory(HOUSEHOLD_LATE_CATEGORY)).toBe("household");
    expect(kindForCategory("health-water")).toBeNull();
    expect(kindForCategory(undefined)).toBeNull();
  });

  it("switches household reminders to the late category at 18:30", () => {
    expect(householdCategoryFor(new Date(2026, 11, 10, 18, 29))).toBe(HOUSEHOLD_CATEGORY);
    expect(householdCategoryFor(new Date(2026, 11, 10, 18, 30))).toBe(HOUSEHOLD_LATE_CATEGORY);
  });
});
