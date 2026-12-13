import { useUniActions } from "../../hooks/useUniActions";
import { UniCourse } from "../../types";
import { examToForm } from "../../utils/uniExamForm";
import { UniExamSheet } from "./UniExamSheet";

type UniExamEditorProps = { course: UniCourse | null; onClose: () => void };

/** The exam sheet of an existing exam, with saving and removing wired to the Uni actions. Nothing for a course without an exam. */
export function UniExamEditor({ course, onClose }: UniExamEditorProps) {
  const { updateEvent } = useUniActions();

  if (!course?.exam) return null;

  const { id } = course.exam;

  return (
    <UniExamSheet
      initial={examToForm(course.exam)}
      onClose={onClose}
      onRemove={() => updateEvent.mutate({ dismissed: true, id }, { onSuccess: onClose })}
      onSave={(input) => updateEvent.mutate({ id, ...input }, { onSuccess: onClose })}
      saving={updateEvent.isPending}
      title={course.title}
    />
  );
}
