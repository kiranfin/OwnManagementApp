import { useState } from "react";
import { View } from "react-native";
import { UniCourse } from "../../types";
import { LinkGroup, linkSummary, suggestionHint } from "../../utils/uni";
import { useTokens } from "../../theme/useTokens";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { ExternalLink, FileText } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { IconTile } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { courseInk } from "./toneInk";

const IGNORE = "ignore";

type UniOpenLinkCardProps = {
  courses: UniCourse[];
  group: LinkGroup;
  onAssign: (group: LinkGroup, courseId: string | null, ignored: boolean) => void;
  onOpen: (group: LinkGroup) => void;
  saving?: boolean;
};

/**
 * An ILIAS object that waits for a course: chips for every course and "Ignorieren", the suggestion preselected with a
 * line saying how sure it is. Nothing is saved before the button is pressed.
 */
export function UniOpenLinkCard({ courses, group, onAssign, onOpen, saving }: UniOpenLinkCardProps) {
  const tokens = useTokens();
  const suggested = courses.some((course) => course.id === group.suggestedCourseId) ? group.suggestedCourseId : null;
  const [choice, setChoice] = useState<string | null>(suggested);
  const chosen = courses.find((course) => course.id === choice);
  const hint = suggestionHint(suggested ? group.suggestion : null);

  return (
    <View className="gap-3 rounded-md border border-line bg-surface p-4">
      <View className="flex-row items-start gap-3">
        <IconTile icon={FileText} size={40} />
        <View className="min-w-0 flex-1">
          <Text variant="h6">{group.label}</Text>
          <Text tone="muted" variant="bodyS">
            {linkSummary(group)}
          </Text>
        </View>
        <IconButton accessibilityLabel="In ILIAS öffnen" icon={ExternalLink} onPress={() => onOpen(group)} size={18} tone="plain" />
      </View>
      <Text tone={suggested ? "warning" : "muted"} variant="caption">
        {hint}
      </Text>
      <ChipRow>
        {courses.map((course) => (
          <Chip active={choice === course.id} dotColor={courseInk(tokens, course.color)} key={course.id} label={course.abbreviation} onPress={() => setChoice(course.id)} />
        ))}
        <Chip active={choice === IGNORE} label="Ignorieren" onPress={() => setChoice(IGNORE)} />
      </ChipRow>
      {choice ? (
        <View className="items-end">
          <Button loading={saving} onPress={() => onAssign(group, chosen?.id ?? null, choice === IGNORE)} size="sm">
            {chosen ? `Zu ${chosen.abbreviation}` : "Ignorieren"}
          </Button>
        </View>
      ) : null}
    </View>
  );
}
