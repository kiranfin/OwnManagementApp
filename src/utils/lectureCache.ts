import type { UpdateStudySubjectInput } from "../api/lectures.api";
import { LecturesView, LectureSubject } from "../types";

function choose(view: LecturesView, subject: LectureSubject, { courseId, mode }: UpdateStudySubjectInput): LectureSubject {
  const linked = courseId !== undefined;
  const course = linked ? (view.courses.find((entry) => entry.id === courseId) ?? null) : subject.course;

  return { ...subject, course, mode: mode ?? subject.mode, needsLink: linked ? false : subject.needsLink };
}

/** The page as it will look in its chips after a choice for one subject. The weeks only come with the answer. */
export function withSubjectChoice(view: LecturesView, subjectId: string, input: UpdateStudySubjectInput): LecturesView {
  return { ...view, subjects: view.subjects.map((subject) => (subject.id === subjectId ? choose(view, subject, input) : subject)) };
}
