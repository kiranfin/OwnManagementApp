import { View } from "react-native";
import { useCoc } from "../../hooks/useCoc";
import { useTokens } from "../../theme/useTokens";
import { CocSummary } from "../../utils/coc";
import { AlertCircle, Star, Sword } from "../ui/icons";
import { Text } from "../ui/Text";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";

const TONE = "amber";

function WarBody({ war }: { war: NonNullable<CocSummary["war"]> }) {
  const tokens = useTokens();

  return (
    <>
      <View>
        <View className="flex-row items-center gap-1.5">
          <Star color={tokens.tagAmberText} fill={tokens.tagAmberText} size={20} />
          <Text className={todayWidgetText[TONE]} tabular variant="h2">
            {war.stars}
          </Text>
        </View>
        <Text className={todayWidgetText[TONE]} numberOfLines={2} variant="bodyS">
          {[war.roundLabel, war.countdown ? `${war.phaseLabel}, ${war.countdown}` : war.phaseLabel].filter(Boolean).join(", ")}
        </Text>
      </View>
      {war.openAttacksText ? (
        <View className="flex-row items-center gap-1.5">
          <AlertCircle color={tokens.tagAmberText} size={16} />
          <Text className={todayWidgetText[TONE]} numberOfLines={1} variant="labelS">
            {war.openAttacksText}
          </Text>
        </View>
      ) : (
        <Text className={todayWidgetText[TONE]} variant="labelS">
          {war.phaseLabel}
        </Text>
      )}
    </>
  );
}

/**
 * Clash of Clans tile on Heute, half width: stars, phase and open attacks in a war, otherwise Rathaus and trophies.
 * Renders nothing while the module is not set up or the profile is not loaded.
 */
export function TodayCocWidget({ onPress }: { onPress: () => void }) {
  const { player, summary, war } = useCoc();

  if (!summary) return null;
  const warLoading = Boolean(player.data?.clan) && war.isPending;
  const { profile } = summary;
  const label = summary.war ? `Clash of Clans: ${summary.war.phaseLabel}, Sterne ${summary.war.stars}` : `Clash of Clans: Rathaus ${profile.townHall}, ${profile.trophies} Trophäen`;

  return (
    <TodayWidget accessibilityLabel={label} onPress={onPress} size="half" tone={TONE}>
      <TodayWidgetHeader icon={Sword} title="Clash of Clans" tone={TONE} />
      {summary.war ? (
        <WarBody war={summary.war} />
      ) : (
        <>
          <View>
            <Text className={todayWidgetText[TONE]} tabular variant="h2">
              Rathaus {profile.townHall}
            </Text>
            <Text className={todayWidgetText[TONE]} tabular variant="bodyS">
              {profile.trophies.toLocaleString("de-DE")} Trophäen
            </Text>
          </View>
          <Text className={todayWidgetText[TONE]} variant="labelS">
            {war.isError ? "Krieg nicht ladbar" : warLoading ? "Lädt" : "Kein Krieg"}
          </Text>
        </>
      )}
    </TodayWidget>
  );
}
