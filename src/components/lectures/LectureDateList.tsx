import { dayNumber } from "../../utils/lectureLabels";
import { PlacedLecture } from "../../utils/lectures";
import { formatWeekday } from "../../utils/todoDates";
import { ListGroup } from "../ui/ListGroup";
import { PRESS_SCALE, PressableScale } from "../ui/PressableScale";
import { Text } from "../ui/Text";

/** The lectures of a subject by number with their date. A moved one shows its date in the accent color. */
export function LectureDateList({ lectures, onSelect }: { lectures: PlacedLecture[]; onSelect: (lectureId: string) => void }) {
  return (
    <ListGroup>
      {lectures.map(({ lecture, startAt }) => {
        const date = startAt ? `${formatWeekday(startAt)} ${dayNumber(startAt)}` : "kein Termin";

        return (
          <PressableScale
            accessibilityLabel={`Vorlesung ${lecture.number}, ${lecture.title}, ${date}${lecture.pinned ? ", verschoben" : ""}`}
            accessibilityRole="button"
            className="min-h-14 flex-row items-center gap-3 px-4 py-1.5"
            key={lecture.id}
            onPress={() => onSelect(lecture.id)}
            pressedScale={PRESS_SCALE.row}
          >
            <Text className="min-w-6" tabular tone="muted" variant="h6">
              {lecture.number}
            </Text>
            <Text className="min-w-0 flex-1" numberOfLines={1} variant="body">
              {lecture.title}
            </Text>
            <Text tabular tone={lecture.pinned ? "accent" : "muted"} variant="labelS">
              {date}
            </Text>
          </PressableScale>
        );
      })}
    </ListGroup>
  );
}
