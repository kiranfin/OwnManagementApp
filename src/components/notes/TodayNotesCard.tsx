import { Pressable, View } from "react-native";
import { Note } from "../../types";
import { previewText } from "../../utils/notes";
import { Pin } from "../ui/icons";
import { ListGroup } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { useTokens } from "../../theme/useTokens";

const VISIBLE_NOTES = 3;
const PREVIEW_LENGTH = 80;

type TodayNotesCardProps = {
  /** Pinned notes from the dashboard, newest change first. */
  notes: Note[];
  onOpen: (note: Note) => void;
  onShowAll: () => void;
};

/** Heute widget: up to three pinned notes with one line of preview. Renders nothing when no note is pinned. */
export function TodayNotesCard({ notes, onOpen, onShowAll }: TodayNotesCardProps) {
  const tokens = useTokens();

  if (!notes.length) return null;

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between px-1">
        <View className="flex-row items-center gap-1.5">
          <Pin color={tokens.accentText} size={16} />
          <Text variant="h5">Notizen</Text>
        </View>
        <Pressable accessibilityRole="link" hitSlop={10} onPress={onShowAll}>
          <Text tone="accent" variant="labelS">
            Alle
          </Text>
        </Pressable>
      </View>
      <ListGroup>
        {notes.slice(0, VISIBLE_NOTES).map((note) => {
          const preview = previewText(note.content, PREVIEW_LENGTH);

          return (
            <Pressable accessibilityRole="button" className="min-h-14 justify-center gap-0.5 px-4 py-2.5 active:opacity-70" key={note.id} onPress={() => onOpen(note)}>
              <Text numberOfLines={1} variant="body">
                {note.title}
              </Text>
              {preview ? (
                <Text numberOfLines={1} tone="muted" variant="bodyS">
                  {preview}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </ListGroup>
    </View>
  );
}
