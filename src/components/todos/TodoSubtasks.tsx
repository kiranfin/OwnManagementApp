import { useSubtaskActions } from "../../hooks/useSubtaskActions";
import { isTempId } from "../../offline/tempId";
import { Todo } from "../../types";
import { subtasksOf } from "../../utils/subtasks";
import { SubtaskEntry, SubtaskList } from "./SubtaskList";
import { moveDraftSubtask } from "./todoForm";

/** Checklist of a saved todo. Every change is sent at once and shows in the cached list right away. */
export function SavedTodoSubtasks({ todo }: { todo: Todo }) {
  // A todo whose create is still running has no backend id, so its checklist cannot be changed yet.
  return isTempId(todo.id) ? null : <SavedSubtaskList todo={todo} />;
}

function SavedSubtaskList({ todo }: { todo: Todo }) {
  const actions = useSubtaskActions(todo.id);
  const subtasks = subtasksOf(todo);
  const find = (entry: SubtaskEntry) => subtasks.find((subtask) => subtask.id === entry.id);

  return (
    <SubtaskList
      entries={subtasks}
      onAdd={(title) => void actions.add(title)}
      onMove={(entry, direction) => {
        const subtask = find(entry);
        if (subtask) void actions.move(subtask, direction);
      }}
      onRemove={(entry) => {
        const subtask = find(entry);
        if (subtask) void actions.remove(subtask);
      }}
      onRename={(entry, title) => {
        const subtask = find(entry);
        if (subtask) void actions.rename(subtask, title);
      }}
      onToggle={(entry) => {
        const subtask = find(entry);
        if (subtask) void actions.toggle(subtask);
      }}
    />
  );
}

/** Checklist of a todo that is being created: the titles live in the form and go out with the create. */
export function DraftTodoSubtasks({ onChange, titles }: { onChange: (titles: string[]) => void; titles: string[] }) {
  const entries = titles.map((title, index) => ({ done: false, id: String(index), title }));
  const indexOf = (entry: SubtaskEntry) => Number(entry.id);

  return (
    <SubtaskList
      entries={entries}
      onAdd={(title) => onChange([...titles, title])}
      onMove={(entry, direction) => onChange(moveDraftSubtask(titles, indexOf(entry), direction))}
      onRemove={(entry) => onChange(titles.filter((_, index) => index !== indexOf(entry)))}
      onRename={(entry, title) => onChange(titles.map((current, index) => (index === indexOf(entry) ? title : current)))}
    />
  );
}
