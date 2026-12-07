import { useEffect, useState } from "react";
import { View } from "react-native";
import { Note } from "../../types";
import { BottomSheet } from "../ui/BottomSheet";
import { Pin, PinOff, Trash2 } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";

type NoteActionsSheetProps = {
  onClose: () => void;
  onDelete: (note: Note) => void;
  onTogglePin: (note: Note) => void;
  /** Hides the pin row where the screen has its own pin button. */
  withPin?: boolean;
  /** The note to act on, null closes the sheet. */
  note: Note | null;
};

/** Long press menu of a note in the list (pin or unpin, delete) and the more menu of the detail screen. */
export function NoteActionsSheet({ note, onClose, onDelete, onTogglePin, withPin = true }: NoteActionsSheetProps) {
  // Keeps the last note while the sheet slides out.
  const [shown, setShown] = useState<Note | null>(note);

  useEffect(() => {
    if (note) setShown(note);
  }, [note]);

  return (
    <BottomSheet onClose={onClose} title={shown?.title} visible={Boolean(note)}>
      {shown ? (
        <View className="px-5 pb-7">
          <ListGroup>
            {withPin ? (
              <ListRow
                icon={shown.pinned ? PinOff : Pin}
                onPress={() => {
                  onClose();
                  onTogglePin(shown);
                }}
                title={shown.pinned ? "Lösen" : "Anheften"}
              />
            ) : null}
            <ListRow
              destructive
              icon={Trash2}
              onPress={() => {
                onClose();
                onDelete(shown);
              }}
              title="Löschen"
            />
          </ListGroup>
        </View>
      ) : null}
    </BottomSheet>
  );
}
