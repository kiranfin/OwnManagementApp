import { HouseholdScreenState } from "../../screens/household/useHouseholdScreen";
import { CreateTaskSheet } from "./CreateTaskSheet";
import { HouseholdTaskDetailSheet } from "./HouseholdTaskDetailSheet";

/** The sheets of Haushalt: new routine, edit and details. `beside` keeps the Windows page usable next to the details. */
export function HouseholdSheets({ beside, screen }: { beside?: boolean; screen: HouseholdScreenState }) {
  const { actions, createMutation, createOpen, editForm, editingTask, form, inHousehold, openEditor, people, selectedTask } = screen;
  const { setCreateOpen, setEditForm, setEditingTask, setForm, setSelectedTask, updateMutation } = screen;

  return (
    <>
      <CreateTaskSheet
        form={form}
        loading={createMutation.isPending}
        onChange={setForm}
        onClose={() => setCreateOpen(false)}
        onSubmit={() => createMutation.mutate()}
        holder={people.me}
        members={people.canAssign ? people.members : []}
        showShared={inHousehold}
        visible={createOpen}
      />
      <CreateTaskSheet
        form={editForm}
        loading={updateMutation.isPending}
        onChange={setEditForm}
        onClose={() => setEditingTask(null)}
        onSubmit={() => {
          if (editingTask) updateMutation.mutate(editingTask);
        }}
        historyTaskId={editingTask?.id}
        holder={editingTask?.assignee ?? people.me}
        members={people.canAssign ? people.members : []}
        showShared={inHousehold}
        sheetTitle="Routine bearbeiten"
        submitLabel="Änderungen speichern"
        visible={Boolean(editingTask)}
      />
      <HouseholdTaskDetailSheet
        beside={beside}
        loading={Boolean(selectedTask && actions.completing.has(selectedTask.id)) || updateMutation.isPending}
        onClose={() => setSelectedTask(null)}
        onComplete={actions.complete}
        onDelete={actions.remove}
        onEdit={openEditor}
        task={selectedTask}
      />
    </>
  );
}
