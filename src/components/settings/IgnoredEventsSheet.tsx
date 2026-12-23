import { useIgnoredEventsStore } from "../../store/ignoredEvents.store";
import { formatRangeWithTimes } from "../../utils/todoRange";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { todoSheetContent } from "../todos/todoSheetLayout";

/** The calendar entries the user ignored, newest first, each with a way back. */
export function IgnoredEventsSheet({ onClose }: { onClose: () => void }) {
  const ignored = useIgnoredEventsStore((state) => state.ignored);
  const restore = useIgnoredEventsStore((state) => state.restore);

  return (
    <BottomSheet onClose={onClose} title="Ignorierte Termine">
      <BottomSheetScrollView contentContainerStyle={todoSheetContent} keyboardShouldPersistTaps="handled">
        {ignored.length === 0 ? (
          <Text tone="muted" variant="body">
            Keine ignorierten Termine.
          </Text>
        ) : (
          <ListGroup>
            {[...ignored].reverse().map((event) => (
              <ListRow
                key={event.key}
                right={
                  <Button onPress={() => restore(event.key)} size="sm" variant="secondary">
                    Anzeigen
                  </Button>
                }
                subtitle={event.series ? "Ganze Serie" : formatRangeWithTimes(event) || undefined}
                title={event.title}
              />
            ))}
          </ListGroup>
        )}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
