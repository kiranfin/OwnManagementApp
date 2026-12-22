import { useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { weekRangeLabel, weekTitle } from "../../utils/lectureLabels";
import { LectureEntry, LectureWeek } from "../../utils/lectures";
import { ChevronDown, ChevronUp } from "../ui/icons";
import { Text } from "../ui/Text";
import { LectureRow } from "./LectureRow";

function pill(week: LectureWeek) {
  if (week.openCount > 0) return { box: "bg-warning-soft", label: `${week.openCount} offen`, tone: "warning" as const };
  if (week.upcomingCount > 0) return { box: "bg-surface-sunken", label: "kommt noch", tone: "muted" as const };
  return { box: "bg-success-soft", label: "gelesen", tone: "success" as const };
}

type WeekProps = { expanded: boolean; first: boolean; onOpenEntry: (entry: LectureEntry) => void; onToggle: () => void; week: LectureWeek };

function Week({ expanded, first, onOpenEntry, onToggle, week }: WeekProps) {
  const tokens = useTokens();
  const { box, label, tone } = pill(week);
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <View className={first ? "" : "border-t border-line"}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        className="min-h-[60px] flex-row items-center gap-2.5 py-2 pl-4 pr-3 active:opacity-70"
        onPress={onToggle}
      >
        <View className="min-w-0 flex-1">
          <Text variant="h6">{weekTitle(week)}</Text>
          <Text tone="muted" variant="bodyS">
            {weekRangeLabel(week)}
          </Text>
        </View>
        <View className={`rounded-full px-2 py-1 ${box}`}>
          <Text tone={tone} variant="caption">
            {label}
          </Text>
        </View>
        <Chevron color={tokens.lineStrong} size={20} />
      </Pressable>
      {expanded ? week.entries.map((entry) => <LectureRow entry={entry} key={entry.key} onPress={onOpenEntry} />) : null}
    </View>
  );
}

type LectureWeekListProps = {
  expanded: ReadonlySet<number>;
  onOpenEntry: (entry: LectureEntry) => void;
  onToggle: (weekStart: number) => void;
  /** Oldest first, shown newest first. */
  weeks: LectureWeek[];
};

/** "Nach Woche": one row per week that opens its lectures. Weeks with nothing left fold away behind one button. */
export function LectureWeekList({ expanded, onOpenEntry, onToggle, weeks }: LectureWeekListProps) {
  const [showDone, setShowDone] = useState(false);
  const isDone = (week: LectureWeek) => week.openCount === 0 && !week.isCurrent;
  const done = weeks.filter(isDone).length;
  const shown = [...weeks].reverse().filter((week) => showDone || !isDone(week) || expanded.has(week.start.getTime()));
  const doneLabel = showDone ? "Gelesene Wochen ausblenden" : done === 1 ? "1 gelesene Woche anzeigen" : `${done} gelesene Wochen anzeigen`;

  return (
    <View className="gap-2">
      <Text accessibilityRole="header" className="px-1" tone="muted" variant="labelS">
        Nach Woche
      </Text>
      <View className="overflow-hidden rounded-md border border-line bg-surface">
        {shown.map((week, index) => (
          <Week
            expanded={expanded.has(week.start.getTime())}
            first={index === 0}
            key={week.start.getTime()}
            onOpenEntry={onOpenEntry}
            onToggle={() => onToggle(week.start.getTime())}
            week={week}
          />
        ))}
        {done > 0 ? (
          <Pressable
            accessibilityRole="button"
            className={`min-h-12 items-center justify-center active:opacity-70 ${shown.length > 0 ? "border-t border-line" : ""}`}
            onPress={() => setShowDone((current) => !current)}
          >
            <Text tone="accent" variant="labelS">
              {doneLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
