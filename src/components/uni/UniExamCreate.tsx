import { useState } from "react";
import { useUniActions } from "../../hooks/useUniActions";
import { UniCourse } from "../../types";
import { uniTone } from "../../utils/uni";
import { NEW_EXAM_FORM } from "../../utils/uniExamForm";
import { BottomSheet } from "../ui/BottomSheet";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Tag } from "../ui/Tag";
import { UniExamSheet } from "./UniExamSheet";

type UniExamCreateProps = {
  /** The course the exam belongs to. Without one the sheet asks first. */
  course: UniCourse | null;
  courses: UniCourse[];
  onClose: () => void;
};

/** "Prüfung hinzufügen": asks for the course when it is not known yet, then for the day, the times and the place. */
export function UniExamCreate({ course, courses, onClose }: UniExamCreateProps) {
  const { addExam } = useUniActions();
  const [picked, setPicked] = useState<UniCourse | null>(course);

  if (!picked) {
    return (
      <BottomSheet onClose={onClose} title="Für welches Fach?">
        <ListGroup>
          {courses.map((entry) => (
            <ListRow key={entry.id} onPress={() => setPicked(entry)} right={<Tag label={entry.abbreviation} tone={uniTone(entry.color)} />} title={entry.title} />
          ))}
        </ListGroup>
      </BottomSheet>
    );
  }

  return <UniExamSheet initial={NEW_EXAM_FORM} onClose={onClose} onSave={(input) => addExam.mutate({ courseId: picked.id, ...input }, { onSuccess: onClose })} saving={addExam.isPending} title={picked.title} />;
}
