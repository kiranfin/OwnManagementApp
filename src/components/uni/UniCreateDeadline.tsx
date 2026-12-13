import { useState } from "react";
import { useTodoActions } from "../../hooks/useTodoActions";
import { UniCourse } from "../../types";
import { uniTone } from "../../utils/uni";
import { CreateTodoSheet } from "../todos/CreateTodoSheet";
import { BottomSheet } from "../ui/BottomSheet";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Tag } from "../ui/Tag";

type UniCreateDeadlineProps = {
  /** The course the submission belongs to. Without one the sheet asks first. */
  course: UniCourse | null;
  courses: UniCourse[];
  onClose: () => void;
};

/**
 * "Abgabe anlegen": asks for the course when it is not known yet, then opens the normal todo sheet. The todo lands in
 * the Uni area and lane and carries the course, like an imported one.
 */
export function UniCreateDeadline({ course, courses, onClose }: UniCreateDeadlineProps) {
  const actions = useTodoActions();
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

  return <CreateTodoSheet defaultLane="UNI_WORK" onClose={onClose} onSubmit={(input) => actions.create({ ...input, area: "UNI", uniCourseId: picked.id }, onClose)} />;
}
