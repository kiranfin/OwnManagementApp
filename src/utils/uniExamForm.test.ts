import { examFormError, examFormToInput, examToForm } from "./uniExamForm";

const exam = { endAt: new Date(2027, 2, 4, 12, 0).toISOString(), id: "e1", location: "V 38.01", startAt: new Date(2027, 2, 4, 10, 0).toISOString() };

describe("exam form", () => {
  it("reads the local day, times and place of an exam", () => {
    expect(examToForm(exam)).toEqual({ date: "2027-03-04", endTime: "12:00", location: "V 38.01", startTime: "10:00" });
  });

  it("writes the same instants back and clears an empty place", () => {
    const form = { ...examToForm(exam), location: "   " };

    expect(examFormToInput(form)).toEqual({ endAt: exam.endAt, location: null, startAt: exam.startAt });
  });

  it("refuses an end that is not after the start, and a missing day", () => {
    const form = examToForm(exam);

    expect(examFormError(form)).toBeNull();
    expect(examFormError({ ...form, endTime: "09:00" })).toBe("Das Ende muss nach dem Beginn liegen.");
    expect(examFormError({ ...form, date: "" })).toBe("Bitte wähle einen Tag und die Zeiten.");
  });
});
