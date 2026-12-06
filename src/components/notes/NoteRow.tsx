import { Pressable, View } from "react-native";
import { Note } from "../../types";
import { previewText, relativeDate, tagTone } from "../../utils/notes";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";

const VISIBLE_TAGS = 2;

type NoteRowProps = {
  note: Note;
  onLongPress: () => void;
  onPress: () => void;
};

/** One note in the list: title, two lines of preview, tags and the date of the last change. */
export function NoteRow({ note, onLongPress, onPress }: NoteRowProps) {
  const preview = previewText(note.content);

  return (
    <Pressable
      accessibilityHint="Gedrückt halten für Anheften und Löschen"
      accessibilityRole="button"
      className="gap-1 px-4 py-3 active:opacity-70"
      onLongPress={onLongPress}
      onPress={onPress}
    >
      <Text numberOfLines={1} variant="h6">
        {note.title}
      </Text>
      {preview ? (
        <Text numberOfLines={2} tone="soft" variant="bodyS">
          {preview}
        </Text>
      ) : null}
      <View className="mt-1.5 flex-row items-center gap-1.5">
        {note.tags.slice(0, VISIBLE_TAGS).map((tag) => (
          <Tag key={tag} label={tag} tone={tagTone(tag)} />
        ))}
        {note.tags.length > VISIBLE_TAGS ? <Text tone="muted" variant="caption">{`+${note.tags.length - VISIBLE_TAGS}`}</Text> : null}
        <Text tone="muted" variant="caption">
          {relativeDate(note.updatedAt)}
        </Text>
      </View>
    </Pressable>
  );
}
