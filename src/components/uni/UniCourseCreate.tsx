import { useState } from "react";
import { UniCourse } from "../../types";
import { useUniActions } from "../../hooks/useUniActions";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";

const MAX_TITLE = 120;

type UniCourseCreateProps = {
  onClose: () => void;
  /** Called with the new course, so the screen can open it to set the abbreviation and color. */
  onCreated: (course: UniCourse) => void;
};

/** "Fach hinzufügen": a course by hand, only the name is asked. The abbreviation and color come from the name and can be changed afterwards. */
export function UniCourseCreate({ onClose, onCreated }: UniCourseCreateProps) {
  const { createCourse } = useUniActions();
  const [title, setTitle] = useState("");
  const ready = title.trim().length > 0;

  const submit = () => {
    if (ready) createCourse.mutate({ title: title.trim() }, { onSuccess: onCreated });
  };

  return (
    <BottomSheet onClose={onClose} title="Fach hinzufügen">
      <Field autoFocus label="Name" maxLength={MAX_TITLE} onChangeText={setTitle} onSubmitEditing={submit} placeholder="z. B. Numerik" returnKeyType="done" value={title} />
      <Button block disabled={!ready} loading={createCourse.isPending} onPress={submit}>
        Hinzufügen
      </Button>
    </BottomSheet>
  );
}
