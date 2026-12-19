import { useEffect, useState } from "react";
import { View } from "react-native";
import { Screen } from "../layout/Screen";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Eye, Pencil } from "../ui/icons";
import { ScreenHeader } from "../ui/ScreenHeader";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";
import { parseTags, toggleChecklistItem } from "../../utils/notes";
import { NoteBody } from "./NoteBody";
import { TagInput } from "./TagInput";

const TITLE_MAX = 160;
const CONTENT_MAX = 50000;

export type NoteDraft = {
  content: string;
  tags: string[];
  title: string;
};

type NoteEditorFormProps = {
  initial: NoteDraft;
  isEditing: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSave: (draft: NoteDraft) => void;
  /** Reports whether there are unsaved changes, so the screen can ask before it closes. */
  onDirtyChange: (dirty: boolean) => void;
};

type Mode = "text" | "preview";

/** Title, tags and markdown with a preview. Does not know about the backend, the screen saves. */
export function NoteEditorForm({ initial, isEditing, isSaving, onClose, onDirtyChange, onSave }: NoteEditorFormProps) {
  const [title, setTitle] = useState(initial.title);
  const [tags, setTags] = useState(initial.tags);
  const [draftTag, setDraftTag] = useState("");
  const [content, setContent] = useState(initial.content);
  const [mode, setMode] = useState<Mode>("text");

  const currentTags = parseTags([...tags, draftTag].join(","));
  const dirty = title !== initial.title || content !== initial.content || currentTags.join() !== initial.tags.join();
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  return (
    <Screen>
      <ScreenHeader
        actions={
          <Button disabled={!title.trim()} loading={isSaving} onPress={() => onSave({ content, tags: currentTags, title: title.trim() })} size="sm">
            {isSaving ? "Wird gespeichert" : "Speichern"}
          </Button>
        }
        onClose={onClose}
        title={isEditing ? "Notiz bearbeiten" : "Neue Notiz"}
      />

      <Field label="Titel" maxLength={TITLE_MAX} onChangeText={setTitle} placeholder="Worum geht es?" value={title} />
      <TagInput draft={draftTag} onChangeDraft={setDraftTag} onChangeTags={setTags} tags={tags} />

      <View className="gap-1.5">
        <View className="flex-row items-center justify-between">
          <Text tone="soft" variant="labelS">
            Markdown
          </Text>
          <View className="w-[240px]">
            <Segmented
              onChange={setMode}
              options={[
                { icon: Pencil, label: "Text", value: "text" },
                { icon: Eye, label: "Vorschau", value: "preview" }
              ]}
              value={mode}
            />
          </View>
        </View>

        {mode === "text" ? (
          <Field hideLabel inputClassName="min-h-[300px]" label="Markdown" maxLength={CONTENT_MAX} multiline onChangeText={setContent} value={content} />
        ) : (
          <View className="min-h-[300px] rounded-md border border-line bg-surface p-3">
            {content.trim() ? (
              <NoteBody content={content} onToggleItem={(lineIndex) => setContent((current) => toggleChecklistItem(current, lineIndex))} />
            ) : (
              <Text tone="muted" variant="body">
                Noch nichts zum Anzeigen.
              </Text>
            )}
          </View>
        )}
      </View>

      <Text tone="muted" variant="bodyS">
        Markdown unterstützt Überschriften, Tabellen, Checklisten, Links und Bild-URLs.
      </Text>
    </Screen>
  );
}
