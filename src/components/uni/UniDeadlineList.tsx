import { View } from "react-native";
import { Todo, UniCourse } from "../../types";
import { NO_COURSE_TILE } from "../../utils/uniCourses";
import { groupDeadlines } from "../../utils/uniDeadlines";
import { Button } from "../ui/Button";
import { ListGroup } from "../ui/ListGroup";
import { Plus } from "../ui/icons";
import { Text } from "../ui/Text";
import { UniDeadlineRow } from "./UniDeadlineRow";

type UniDeadlineListProps = {
  courses: Map<string, UniCourse>;
  now: Date;
  onCreate: () => void;
  onOpen: (todo: Todo) => void;
  onToggle: (todo: Todo) => void;
  todos: Todo[];
};

/** The Fristen tab: submissions grouped by overdue, this week, month and finished, with the button for a new one. */
export function UniDeadlineList({ courses, now, onCreate, onOpen, onToggle, todos }: UniDeadlineListProps) {
  const groups = groupDeadlines(todos, now);

  return (
    <View className="gap-4">
      {groups.length === 0 ? (
        <Text className="px-1" tone="muted" variant="bodyS">
          Noch keine Abgaben. Sobald ILIAS welche meldet, stehen sie hier.
        </Text>
      ) : null}
      {groups.map((group) => (
        <View className="gap-2" key={group.key}>
          <Text className="px-1" tone={group.key === "overdue" ? "danger" : "muted"} variant="labelS">
            {group.label}
          </Text>
          <ListGroup>
            {group.todos.map((todo) => (
              <UniDeadlineRow course={(todo.uniCourseId && courses.get(todo.uniCourseId)) || NO_COURSE_TILE} key={todo.id} now={now} onOpen={onOpen} onToggle={onToggle} todo={todo} />
            ))}
          </ListGroup>
        </View>
      ))}
      <Button block icon={Plus} onPress={onCreate} variant="secondary">
        Abgabe anlegen
      </Button>
      <Text className="text-center" tone="muted" variant="bodyS">
        Abgaben aus ILIAS sind Uni Todos und erscheinen auch im Kalender
      </Text>
    </View>
  );
}
