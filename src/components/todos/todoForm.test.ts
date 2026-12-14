import { Todo } from "../../types";
import { applyParsedTitle, detailFormToCreate, detailFormToUpdate, emptyTodoForm, moveDraftSubtask, reminderLabel, todoToForm } from "./todoForm";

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
    const form = applyParsedTitle(emptyTodoForm("MAIN"), { date: new Date(2026, 11, 24), lane: "SIDE", repeat: null, time: "18:00", title: "Bescherung" });

    expect(form).toMatchObject({ lane: "SIDE", startDate: "2026-12-24", startTime: "18:00", title: "Bescherung" });
  });

  it("takes a repeat rule from the quick add line", () => {
    const form = applyParsedTitle(emptyTodoForm("MAIN"), {
      date: new Date(2026, 11, 14),
      lane: null,
      repeat: { interval: null, type: "WEEKLY", weekdays: [1, 4] },
      time: null,
      title: "Sport"
    });

    expect(form.repeat).toMatchObject({ type: "WEEKLY", weekdays: [1, 4] });
  });

  it("sends the repeat rule and the subtasks of a new todo", () => {
    const form = { ...emptyTodoForm("MAIN"), repeat: { interval: 2, type: "WEEKLY" as const, until: "", weekdays: [1, 4] }, startDate: "2026-12-14", subtasks: [" Eins ", "", "Zwei"], title: "Sport" };

    expect(detailFormToCreate(form)).toMatchObject({ recurrenceType: "WEEKLY", recurrenceWeekdays: [1, 4], subtasks: ["Eins", "Zwei"] });
    expect(detailFormToUpdate(form)).toMatchObject({ recurrenceInterval: null, recurrenceType: "WEEKLY", recurrenceWeekdays: [1, 4] });
  });

  it("never repeats a todo without a start date", () => {
    const form = { ...emptyTodoForm("MAIN"), repeat: { interval: 2, type: "DAILY" as const, until: "", weekdays: [] }, title: "Ohne Datum" };

    expect(detailFormToCreate(form)).not.toHaveProperty("recurrenceType");
    expect(detailFormToUpdate(form).recurrenceType).toBeNull();
  });

  it("reads the repeat rule of a stored todo into the form", () => {
    const todo = { description: null, endAt: null, priorityLane: "SIDE", recurrenceType: "MONTHLY", reminderAt: null, startAt: new Date(2026, 11, 1, 9, 0).toISOString(), title: "Miete" } as Todo;

    expect(todoToForm(todo).repeat.type).toBe("MONTHLY");
  });

  it("moves a draft subtask and keeps the list at the ends", () => {
    const titles = ["Eins", "Zwei", "Drei"];

    expect(moveDraftSubtask(titles, 1, -1)).toEqual(["Zwei", "Eins", "Drei"]);
    expect(moveDraftSubtask(titles, 1, 1)).toEqual(["Eins", "Drei", "Zwei"]);
    expect(moveDraftSubtask(titles, 0, -1)).toBe(titles);
    expect(moveDraftSubtask(titles, 2, 1)).toBe(titles);
  });
});
