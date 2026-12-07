import { useMemo } from "react";
import { View } from "react-native";
import { NoteSegment, splitChecklist } from "../../utils/notes";
import { Checkbox } from "../ui/Checkbox";
import { Text } from "../ui/Text";
import { NoteMarkdown } from "./NoteMarkdown";

type NoteBodyProps = {
  content: string;
  /** Called with the line of the ticked item. Without it the items can not be changed. */
  onToggleItem?: (lineIndex: number) => void;
};

/** Groups neighbouring checklist items, so they sit close together while text blocks keep their gap. */
function groupSegments(segments: NoteSegment[]) {
  const groups: NoteSegment[][] = [];

  for (const segment of segments) {
    const last = groups[groups.length - 1];
    if (segment.kind === "check" && last?.[0].kind === "check") last.push(segment);
    else groups.push([segment]);
  }

  return groups;
}

/** Note text: markdown blocks with real checkbox rows for `- [ ]` items, which can be ticked right here. */
export function NoteBody({ content, onToggleItem }: NoteBodyProps) {
  const groups = useMemo(() => groupSegments(splitChecklist(content)), [content]);

  return (
    <View className="gap-3 px-1">
      {groups.map((group, index) => {
        const first = group[0];

        if (first.kind === "markdown") return <NoteMarkdown key={`md-${index}`}>{first.text}</NoteMarkdown>;

        return (
          <View key={`check-${index}`}>
            {group.map((item) =>
              item.kind === "check" ? (
                <View className="min-h-11 flex-row items-center gap-1" key={item.lineIndex}>
                  <Checkbox
                    accessibilityLabel={item.text}
                    checked={item.checked}
                    disabled={!onToggleItem}
                    onChange={() => onToggleItem?.(item.lineIndex)}
                  />
                  <Text className={`flex-1 ${item.checked ? "line-through" : ""}`} tone={item.checked ? "muted" : "ink"} variant="bodyL">
                    {item.text}
                  </Text>
                </View>
              ) : null
            )}
          </View>
        );
      })}
    </View>
  );
}
