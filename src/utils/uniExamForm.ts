import { CreateUniExamInput } from "../api/uni.api";
import { UniCourse } from "../types";
import { combineDateTime, toIsoDate, toTimeInput } from "./todoDates";

/** What the exam sheet edits: the day, the clock times ("HH:MM") and the place. */
export type ExamForm = { date: string; endTime: string; location: string; startTime: string };

type Exam = NonNullable<UniCourse["exam"]>;

/** The form of a new exam: no day yet, a two hour slot from nine. */
export const NEW_EXAM_FORM: ExamForm = { date: "", endTime: "11:00", location: "", startTime: "09:00" };

/** The form of an exam, in the phone's local time. */
export const examToForm = (exam: Exam): ExamForm => ({
  date: toIsoDate(new Date(exam.startAt)),
  endTime: toTimeInput(exam.endAt),
  location: exam.location ?? "",
  startTime: toTimeInput(exam.startAt)
});

/** Why the form cannot be saved, or `null`. */
export function examFormError(form: ExamForm): string | null {
  const start = combineDateTime(form.date, form.startTime);
  const end = combineDateTime(form.date, form.endTime);

  if (!start || !end) return "Bitte wähle einen Tag und die Zeiten.";
  if (end <= start) return "Das Ende muss nach dem Beginn liegen.";

  return null;
}

/** The request for a valid form. The exam ends on the day it starts. */
export function examFormToInput(form: ExamForm): CreateUniExamInput {
  return {
    endAt: (combineDateTime(form.date, form.endTime) as Date).toISOString(),
    location: form.location.trim() || null,
    startAt: (combineDateTime(form.date, form.startTime) as Date).toISOString()
  };
}
