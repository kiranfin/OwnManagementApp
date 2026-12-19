import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { CWL_ROUNDS, CocWarSideSummary, CocWarSummary } from "../../utils/coc";
import { formatClock } from "../../utils/todoDates";
import { Star } from "../ui/icons";
import { ProgressBar } from "../ui/ProgressBar";
import { Text } from "../ui/Text";
import { PressableScale } from "../ui/PressableScale";

const AMBER_TEXT = "text-tag-amber-text";
const DESTRUCTION_MAX = 100;

/** One side of the board: clan name, stars as a big numeral and the destruction bar. The opponent side is dimmed and right aligned. */
function Side({ opponent, side, showDestruction }: { opponent?: boolean; side: CocWarSideSummary; showDestruction: boolean }) {
  const tokens = useTokens();
  const align = opponent ? "items-end" : "items-start";

  return (
    <View className={`min-w-0 flex-1 gap-1.5 ${align}`}>
      <Text className={AMBER_TEXT} numberOfLines={1} variant="labelS">
        {side.name}
      </Text>
      <View className={`flex-row items-center gap-1.5 ${opponent ? "opacity-55" : ""}`}>
        {opponent ? null : <Star color={tokens.tagAmberText} fill={tokens.tagAmberText} size={24} />}
        <Text adjustsFontSizeToFit className={AMBER_TEXT} numberOfLines={1} tabular variant="numeral">
          {side.stars}
        </Text>
      </View>
      {showDestruction ? (
        <View className="w-full gap-1">
          <ProgressBar reverse={opponent} tone="amber" value={side.destruction / DESTRUCTION_MAX} />
          <Text className={AMBER_TEXT} tabular variant="caption">
            {side.destructionText} Zerstörung
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Battle day progress with the countdown on the left and the end time on the right. */
function DayProgress({ war }: { war: CocWarSummary }) {
  if (war.phaseProgress === null) return null;

  return (
    <View className="gap-1.5">
      <ProgressBar thin tone="amber" value={war.phaseProgress} />
      <View className="flex-row justify-between">
        <Text className={AMBER_TEXT} tabular variant="caption">
          {war.countdown}
        </Text>
        {war.deadline ? (
          <Text className={AMBER_TEXT} tabular variant="caption">
            um {formatClock(war.deadline)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Preparation: who we play against, when the battle day starts and, in a league war, the round. */
function Preparation({ war }: { war: CocWarSummary }) {
  return (
    <View className="gap-0.5">
      <Text className={AMBER_TEXT} numberOfLines={1} variant="labelS">
        {war.own.name} gegen
      </Text>
      <Text className={AMBER_TEXT} numberOfLines={2} variant="h2">
        {war.opponent.name}
      </Text>
      <Text className={AMBER_TEXT} tabular variant="bodyS">
        {war.teamSize} gegen {war.teamSize}
        {war.deadline ? `, Kampftag ab ${formatClock(war.deadline)}` : ""}
      </Text>
    </View>
  );
}

/**
 * The running war as a score board in the CoC color: phase and countdown on top, both sides with stars and destruction,
 * the battle day progress below. In preparation it names the opponent instead. Tap opens the war tab of CoC Tracker.
 */
export function CocWarBoard({ onPress, war }: { onPress: () => void; war: CocWarSummary }) {
  const preparation = war.phase === "preparation";
  const label = preparation
    ? `${war.phaseLabel} gegen ${war.opponent.name}, ${war.countdown ?? ""}`
    : `${war.phaseLabel}, Sterne ${war.stars}, ${war.countdown ?? ""}`;

  return (
    <PressableScale accessibilityLabel={label} accessibilityRole="button" className="gap-4 rounded-lg bg-tag-amber p-5" onPress={onPress}>
      <View className="flex-row items-center justify-between gap-2">
        <Text className={`${AMBER_TEXT} uppercase`} variant="caption">
          {war.phaseLabel}
        </Text>
        <Text className={AMBER_TEXT} numberOfLines={1} tabular variant="labelS">
          {preparation ? war.countdown : war.roundLabel ?? `${war.teamSize} gegen ${war.teamSize}`}
        </Text>
      </View>

      {preparation ? (
        <Preparation war={war} />
      ) : (
        <View className="flex-row items-end gap-3">
          <Side showDestruction side={war.own} />
          <Text className={`${AMBER_TEXT} pb-9`} variant="labelS">
            gegen
          </Text>
          <Side opponent showDestruction side={war.opponent} />
        </View>
      )}

      {preparation && war.cwlRound !== null && war.roundLabel ? <RoundDots label={war.roundLabel} round={war.cwlRound} /> : <DayProgress war={war} />}
    </PressableScale>
  );
}

/** League war round line: "Ligakrieg, Runde 4 von 7" and one dot per round (played filled, current as a ring). */
function RoundDots({ label, round }: { label: string; round: number }) {
  return (
    <View className="gap-3">
      <View className="h-px bg-tag-amber-text opacity-20" />
      <View className="flex-row items-center justify-between gap-3">
        <Text className={AMBER_TEXT} variant="labelS">
          {label}
        </Text>
        <View className="flex-row items-center gap-1.5">
          {Array.from({ length: CWL_ROUNDS }, (_, index) => {
            const number = index + 1;
            if (number === round) return <View className="size-3 rounded-full border-2 border-tag-amber-text" key={number} />;
            return <View className={`size-2 rounded-full bg-tag-amber-text ${number < round ? "" : "opacity-25"}`} key={number} />;
          })}
        </View>
      </View>
    </View>
  );
}
