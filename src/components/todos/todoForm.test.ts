import { Todo } from "../../types";
import { applyParsedTitle, detailFormToCreate, detailFormToUpdate, emptyTodoForm, reminderLabel, todoToForm } from "./todoForm";

const local = (value: string | null | undefined) => (value ? new Date(value) : null);

describe("todoForm", () => {
  it("turns an empty form into a create body without dates", () => {
    expect(detailFormToCreate({ ...emptyTodoForm("MAIN"), title: "  Steuer  " })).toEqual({
      description: undefined,
      endAt: undefined,
      priorityLane: "MAIN",
      reminderAt: undefined,
      reminderEnabled: true,
      startAt: undefined,
      title: "Steuer"
    });
  });

  it("puts the reminder before the start and moves an end before the start to the next day", () => {
    const update = detailFormToUpdate({ ...emptyTodoForm("SIDE"), endTime: "01:00", reminderOffset: 15, startDate: "2026-12-09", startTime: "23:00", title: "Nachtschicht" });

    expect(local(update.startAt)).toEqual(new Date(2026, 11, 9, 23, 0));
    expect(local(update.endAt)).toEqual(new Date(2026, 11, 10, 1, 0));
    expect(local(update.reminderAt)).toEqual(new Date(2026, 11, 9, 22, 45));
  });

  it("ignores an end date that is not after the start day and clears cleared fields", () => {
    const update = detailFormToUpdate({ ...emptyTodoForm("MAIN"), endDate: "2026-12-01", reminderOffset: "off", startDate: "2026-12-09", title: "x" });

    expect(update.endAt).toBeNull();
    expect(update.reminderAt).toBeNull();
    expect(update.reminderEnabled).toBe(false);
    expect(update.description).toBeNull();
  });

  it("reads an existing todo back into the form", () => {
    const todo = {
      description: null,
      endAt: null,
      priorityLane: "UNI_WORK",
      reminderAt: new Date(2026, 11, 9, 9, 30).toISOString(),
      startAt: new Date(2026, 11, 9, 10, 30).toISOString(),
      title: "Vorlesung"
    } as Todo;

    expect(todoToForm(todo)).toMatchObject({ lane: "UNI_WORK", reminderOffset: 60, startDate: "2026-12-09", startTime: "10:30" });
    expect(reminderLabel(60)).toBe("1 Std. vorher");
    expect(reminderLabel(7)).toBe("7 Min. vorher");
  });

  it("fills the form from a parsed quick add line", () => {
    const form = applyParsedTitle(emptyTodoForm("MAIN"), { date: new Date(2026, 11, 24), lane: "SIDE", time: "18:00", title: "Bescherung" });

    expect(form).toMatchObject({ lane: "SIDE", startDate: "2026-12-24", startTime: "18:00", title: "Bescherung" });
  });
});
