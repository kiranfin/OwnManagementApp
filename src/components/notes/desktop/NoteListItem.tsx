import { Pressable, View } from "react-native";
import { ContextTarget } from "../../../desktop/ContextTarget";
import { Note } from "../../../types";
import { previewText, relativeDate, tagTone } from "../../../utils/notes";
import { Tag } from "../../ui/Tag";
import { Text } from "../../ui/Text";

type NoteListItemProps = {
  note: Note;
  onMenu: (note: Note, x: number, y: number) => void;
  onPress: () => void;
  selected: boolean;
};

/** A note in the narrow list of the window: title, one line of text, the first tag and the date. */
export function NoteListItem({ note, onMenu, onPress, selected }: NoteListItemProps) {
  const preview = previewText(note.content);

  return (
    <ContextTarget onMenu={(x, y) => onMenu(note, x, y)}>
      <Pressable accessibilityLabel={note.title} accessibilityRole="button" accessibilityState={{ selected }} className={`w-full rounded-sm px-3 py-2 ${selected ? "bg-accent-soft" : ""}`} onPress={onPress}>
        <Text numberOfLines={1} variant="h6">
          {note.title}
        </Text>
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {preview || "Leer"}
        </Text>
        <View className="flex-row items-center gap-1.5 pt-1">
          {note.tags.length ? <Tag label={note.tags[0]} tone={tagTone(note.tags[0])} /> : null}
          <Text tone="muted" variant="caption">
            {relativeDate(note.updatedAt)}
          </Text>
        </View>
      </Pressable>
    </ContextTarget>
  );
}
