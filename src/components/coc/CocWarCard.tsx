import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { CocWarSummary } from "../../utils/coc";
import { Card } from "../ui/Card";
import { AlertCircle, Check, Star } from "../ui/icons";
import { StatusPill, statusToneColors, StatusTone } from "../ui/StatusPill";
import { Text } from "../ui/Text";

const PHASE_TONES: Record<CocWarSummary["phase"], StatusTone> = {
  ended: "neutral",
  inWar: "danger",
  preparation: "accent"
};

function OpenAttacksNote({ war }: { war: CocWarSummary }) {
  const tokens = useTokens();
  if (!war.openAttacksText) return null;
  const done = war.openAttackCount === 0;
  const colors = statusToneColors(done ? "success" : "warning", tokens);
  const Icon = done ? Check : AlertCircle;

  return (
    <View className="flex-row items-center gap-2 rounded-sm px-3 py-2.5" style={{ backgroundColor: colors.background }}>
      <Icon color={colors.text} size={18} />
      <Text className="flex-1" tone={done ? "success" : "warning"} variant="labelS">
        {war.openAttacksText}
      </Text>
      <Text tone={done ? "success" : "warning"} variant="caption">
        {war.teamSize} gegen {war.teamSize}
      </Text>
    </View>
  );
}

/** The running war: phase, countdown, stars of both sides, destruction and the player's open attacks. Tap opens the war tab of CoC Tracker. */
export function CocWarCard({ onPress, war }: { onPress: () => void; war: CocWarSummary }) {
  const tokens = useTokens();
  const showNote = war.phase === "inWar";

  return (
    <Card onPress={onPress}>
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row flex-wrap items-center gap-1.5">
          <StatusPill label={war.phaseLabel} tone={PHASE_TONES[war.phase]} />
          {war.roundLabel ? <StatusPill label={war.roundLabel} /> : null}
        </View>
        {war.countdown ? (
          <Text tabular tone="muted" variant="bodyS">
            {war.countdown}
          </Text>
        ) : null}
      </View>

      <View className="flex-row items-center gap-2">
        <Text className="min-w-0 flex-1" numberOfLines={1} variant="labelS">
          {war.ownName}
        </Text>
        <View className="flex-row items-center gap-1.5">
          <Star color={tokens.tagAmberText} fill={tokens.tagAmberText} size={22} />
          <Text tabular variant="h1">
            {war.stars}
          </Text>
        </View>
        <Text className="min-w-0 flex-1 text-right" numberOfLines={1} variant="labelS">
          {war.opponentName}
        </Text>
      </View>
      <Text className="text-center" tabular tone="muted" variant="caption">
        Zerstörung {war.destruction}
      </Text>

      {showNote ? <OpenAttacksNote war={war} /> : war.phase === "preparation" ? (
        <View className="rounded-sm bg-surface-sunken px-3 py-2.5">
          <Text tone="soft" variant="bodyS">
            Angriffe gibt es ab dem Kampftag.
          </Text>
        </View>
      ) : null}
    </Card>
  );
}
