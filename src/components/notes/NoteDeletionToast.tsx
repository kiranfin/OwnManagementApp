import { View } from "react-native";
import { useNoteDeletionStore } from "../../store/noteDeletion.store";
import { RotateCcw } from "../ui/icons";
import { Toast } from "../ui/Toast";

/** "Notiz gelöscht" with "Rückgängig", shown on the notes screens while a deletion can still be undone. Sits above the Fab. */
export function NoteDeletionToast() {
  const pending = useNoteDeletionStore((state) => state.pending);
  const flush = useNoteDeletionStore((state) => state.flush);
  const undo = useNoteDeletionStore((state) => state.undo);

  return (
    <View className="absolute inset-x-4 bottom-16" pointerEvents="box-none">
      <Toast actionIcon={RotateCcw} actionLabel="Rückgängig" onAction={undo} onHide={flush} toast={pending} />
    </View>
  );
}
