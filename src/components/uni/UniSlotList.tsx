import { View } from "react-native";
import { UniSlot } from "../../types";
import { slotStart, slotText } from "../../utils/uniCourses";
import { ListGroup } from "../ui/ListGroup";
import { Text } from "../ui/Text";

/** The weekly dates of a course as C@MPUS lists them: day and start, kind with end, room. */
export function UniSlotList({ slots }: { slots: UniSlot[] }) {
  return (
    <ListGroup>
      {slots.map((slot) => (
        <View className="min-h-14 flex-row items-center gap-3 px-4 py-3" key={`${slot.kind}-${slot.weekday}-${slot.startTime}-${slot.room}`}>
          <Text className="w-[84px]" tabular variant="labelS">
            {slotStart(slot)}
          </Text>
          <View className="min-w-0 flex-1">
            <Text variant="bodyS">{slotText(slot)}</Text>
            {slot.room ? (
              <Text tone="muted" variant="bodyS">
                {slot.room}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </ListGroup>
  );
}
