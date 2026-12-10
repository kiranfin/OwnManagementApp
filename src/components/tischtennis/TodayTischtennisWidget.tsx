import { View } from "react-native";
import { useNextMatches } from "../../hooks/useTischtennis";
import { formatMatchDate } from "../../utils/tischtennis";
import { Trophy } from "../ui/icons";
import { Text } from "../ui/Text";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";

const TONE = "green";

/**
 * Tischtennis tile on Heute, half width: the next meeting with date, opponent and home or away.
 * Renders nothing while no club is saved or the schedule is not loaded.
 */
export function TodayTischtennisWidget({ onPress }: { onPress: () => void }) {
  const { club, next, schedule } = useNextMatches();
  const match = next[0];

  if (!club || !schedule.data) return null;

  if (!match) {
    return (
      <TodayWidget accessibilityLabel="Tischtennis: keine Spiele mehr in dieser Saison" onPress={onPress} size="half" tone={TONE}>
        <TodayWidgetHeader icon={Trophy} title="Tischtennis" tone={TONE} />
        <View>
          <Text className={todayWidgetText[TONE]} variant="h5">
            Keine Spiele mehr
          </Text>
          <Text className={todayWidgetText[TONE]} variant="bodyS">
            in dieser Saison
          </Text>
        </View>
        <View />
      </TodayWidget>
    );
  }

  const when = formatMatchDate(match.date);
  const where = match.isHome ? "Heim" : "Auswärts";

  return (
    <TodayWidget accessibilityLabel={`Tischtennis: ${when}, ${where}, gegen ${match.opponent}`} onPress={onPress} size="half" tone={TONE}>
      <TodayWidgetHeader icon={Trophy} title="Tischtennis" tone={TONE} />
      <View>
        <Text className={todayWidgetText[TONE]} tabular variant="h4">
          {when}
        </Text>
        <Text className={todayWidgetText[TONE]} numberOfLines={2} variant="bodyS">
          {match.isHome ? "gegen" : "bei"} {match.opponent}
        </Text>
      </View>
      <View className="self-start rounded-full bg-tag-green-text px-2.5 py-0.5">
        <Text className="text-tag-green" variant="caption">
          {where}
        </Text>
      </View>
    </TodayWidget>
  );
}
