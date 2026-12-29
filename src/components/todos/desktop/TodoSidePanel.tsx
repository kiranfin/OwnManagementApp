import { CreateTodoInput } from "../../../api/todos.api";
import { PriorityLane, Todo } from "../../../types";
import { toIsoDate } from "../../../utils/todoDates";
import { BottomSheet } from "../../ui/BottomSheet";
import { TodoDetailBody } from "../TodoDetailBody";
import { DayPanelBody } from "./DayPanelBody";
import { OpenTodoMenu } from "./todoMenu";
import { TodoPanelState } from "./useTodoPanel";

type TodoSidePanelProps = {
  /** The todos of the clicked day. */
  dayTodos: Todo[];
  defaultLane: PriorityLane;
  onCreate: (input: CreateTodoInput, onCreated: () => void) => void;
  onMenu: OpenTodoMenu;
  onToggle: (todo: Todo) => void;
  panel: TodoPanelState;
};

/** The side panel of Todos: the details of a todo, or a day with its quick add. It stays while the page is used. */
export function TodoSidePanel({ dayTodos, defaultLane, onCreate, onMenu, onToggle, panel }: TodoSidePanelProps) {
  const { close, day, draft, openTodo, remove, todo } = panel;
  if (!todo && !day) return null;

  return (
    <BottomSheet beside desktop="panel" onClose={close} ownClose>
      {todo && draft.form ? (
        <TodoDetailBody form={draft.form} key={todo.id} onChange={draft.patch} onClose={close} onDelete={remove} onToggle={onToggle} todo={todo} />
      ) : day ? (
        <DayPanelBody day={day} defaultLane={defaultLane} key={toIsoDate(day)} onClose={close} onCreate={onCreate} onMenu={onMenu} onOpen={openTodo} onToggle={onToggle} todos={dayTodos} />
      ) : null}
    </BottomSheet>
  );
}
