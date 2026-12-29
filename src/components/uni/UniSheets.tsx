import { TodoEditor } from "../todos/TodoEditor";
import { UniCourseCreate } from "./UniCourseCreate";
import { UniCreateDeadline } from "./UniCreateDeadline";
import { UniExamCreate } from "./UniExamCreate";
import { UniExamEditor } from "./UniExamEditor";
import type { UniScreenState } from "../../screens/uni/useUniScreen";

/** The sheets of Uni, the same on the phone and in the Windows app. */
export function UniSheets({ onCourseCreated, screen }: { onCourseCreated: (courseId: string) => void; screen: UniScreenState }) {
  const { active, addingCourse, addingExam, creating, editingExam, editingTodo, setAddingCourse, setAddingExam, setCreating, setEditingExam, setEditingTodo } = screen;

  return (
    <>
      {creating ? <UniCreateDeadline course={creating.course} courses={active} onClose={() => setCreating(null)} /> : null}
      {addingCourse ? (
        <UniCourseCreate
          onClose={() => setAddingCourse(false)}
          onCreated={(course) => {
            setAddingCourse(false);
            onCourseCreated(course.id);
          }}
        />
      ) : null}
      {addingExam ? <UniExamCreate course={null} courses={active} onClose={() => setAddingExam(false)} /> : null}
      {editingExam ? <UniExamEditor course={editingExam} onClose={() => setEditingExam(null)} /> : null}
      <TodoEditor onClose={() => setEditingTodo(null)} todoId={editingTodo} />
    </>
  );
}
