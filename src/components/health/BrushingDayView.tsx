import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { BrushingSession } from "../../types";
import { brushingSlot, formatDuration } from "../../utils/brushing";
import { formatClock } from "../../utils/todoDates";
import { ChevronRight, Plus } from "../ui/icons";
import { PressableScale } from "../ui/PressableScale";
import { Text } from "../ui/Text";
import { BrushingBar, PRESSURE_FILL } from "./BrushingBar";
import { BrushingDots } from "./BrushingDots";
import { BrushingDayText, goalText, pressureText } from "./brushingText";

/** The row about the toothbrush under the brushings. Null where the phone cannot connect one. */
export type BrushRow = { subtitle: string; title: string } | null;

type BrushingDayViewProps = {
  brush: BrushRow;
  goalSec: number;
  onAdd: () => void;
  onOpen: (session: BrushingSession) => void;
  onOpenBrush: () => void;
  perDay: number;
  sessions: BrushingSession[];
  text: BrushingDayText;
};

function Hero({ done, perDay, text }: { done: number; perDay: number; text: BrushingDayText }) {
  return (
    <View accessibilityLabel={`${text.headline}, ${text.detail}`} accessible className="flex-row items-center gap-4 rounded-lg bg-tag-teal p-5">
      <View className="min-w-0 flex-1">
        <Text className="text-tag-teal-text" tabular variant="h1">
          {text.headline}
        </Text>
        <Text className="mt-1 text-tag-teal-text" variant="bodyS">
          {text.detail}
        </Text>
      </View>
      <BrushingDots done={Math.min(done, perDay)} size={perDay > 3 ? "md" : "lg"} total={perDay} />
    </View>
  );
}

function SessionCard({ goalSec, onPress, session }: { goalSec: number; onPress: () => void; session: BrushingSession }) {
  const tokens = useTokens();
  const slot = brushingSlot(session.startedAt);
  const time = formatClock(session.startedAt);
  const pressure = pressureText(session);
  const goal = goalText(session.durationSec, goalSec);

  return (
    <PressableScale
      accessibilityLabel={`${slot}, ${time} Uhr, ${formatDuration(session.durationSec)} Minuten, ${goal.text}`}
      accessibilityRole="button"
      className="gap-3.5 rounded-md border border-line bg-surface px-4 py-3.5"
      onPress={onPress}
    >
      <View className="flex-row items-center gap-2">
        <View className="min-w-0 flex-1">
          <Text variant="h6">{slot}</Text>
          <Text tabular tone="muted" variant="bodyS">{`${time} Uhr`}</Text>
        </View>
        <Text tabular variant="h2">
          {formatDuration(session.durationSec)}
        </Text>
        <ChevronRight color={tokens.inkMuted} size={20} />
      </View>
      <BrushingBar goalSec={goalSec} session={session} />
      <View className="flex-row justify-between gap-3">
        <Text tone={pressure?.warn ? "warning" : "soft"} variant="labelS">
          {pressure?.text ?? "Von Hand eingetragen"}
        </Text>
        <Text tabular tone={goal.reached ? "soft" : "warning"} variant="labelS">
          {goal.text}
        </Text>
      </View>
    </PressableScale>
  );
}

function LegendItem({ className, label }: { className: string; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className={className} />
      <Text tone="muted" variant="caption">
        {label}
      </Text>
    </View>
  );
}

function PressureLegend({ goalSec }: { goalSec: number }) {
  return (
    <View className="flex-row flex-wrap gap-x-3.5 gap-y-1.5 px-1">
      <LegendItem className={`size-2.5 rounded-[3px] ${PRESSURE_FILL.low}`} label="zu wenig Druck" />
      <LegendItem className={`size-2.5 rounded-[3px] ${PRESSURE_FILL.good}`} label="gut" />
      <LegendItem className={`size-2.5 rounded-[3px] ${PRESSURE_FILL.high}`} label="zu viel" />
      <LegendItem className="h-3 w-0.5 bg-ink" label={`Ziel ${formatDuration(goalSec)}`} />
    </View>
  );
}

function Actions({ brush, onAdd, onOpenBrush }: Pick<BrushingDayViewProps, "brush" | "onAdd" | "onOpenBrush">) {
  const tokens = useTokens();

  return (
    <View className="overflow-hidden rounded-md border border-line bg-surface">
      <PressableScale accessibilityRole="button" className={`min-h-[52px] flex-row items-center gap-3 px-4 ${brush ? "border-b border-line" : ""}`} onPress={onAdd}>
        <Plus color={tokens.accentText} size={20} />
        <Text tone="accent" variant="labelS">
          Putzen nachtragen
        </Text>
      </PressableScale>
      {brush ? (
        <PressableScale accessibilityRole="button" className="min-h-[60px] flex-row items-center gap-3 px-4 py-2" onPress={onOpenBrush}>
          <View className="min-w-0 flex-1">
            <Text variant="labelS">{brush.title}</Text>
            <Text tabular tone="muted" variant="bodyS">
              {brush.subtitle}
            </Text>
          </View>
          <ChevronRight color={tokens.inkMuted} size={20} />
        </PressableScale>
      ) : null}
    </View>
  );
}

/** Tag: how often, then one card per brushing with duration and pressure, and the toothbrush. Board "Health Zähneputzen". */
export function BrushingDayView({ brush, goalSec, onAdd, onOpen, onOpenBrush, perDay, sessions, text }: BrushingDayViewProps) {
  return (
    <View className="gap-4">
      <Hero done={sessions.length} perDay={perDay} text={text} />
      {sessions.map((session) => (
        <SessionCard goalSec={goalSec} key={session.id} onPress={() => onOpen(session)} session={session} />
      ))}
      {sessions.some((session) => session.highPressureSec !== null) ? <PressureLegend goalSec={goalSec} /> : null}
      <Actions brush={brush} onAdd={onAdd} onOpenBrush={onOpenBrush} />
    </View>
  );
}
