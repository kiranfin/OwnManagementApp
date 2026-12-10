import { View } from "react-native";
import { useNextMatches } from "../../hooks/useTischtennis";
import { useTokens } from "../../theme/useTokens";
import { matchDateParts, matchPlace } from "../../utils/tischtennis";
import { Home, MapPin } from "../ui/icons";
import { PaddleIcon } from "../ui/PaddleIcon";
import { Text } from "../ui/Text";
import { TodayWidget, TodayWidgetHeader, todayWidgetText } from "../today/TodayWidget";

const TONE = "green";
const TEXT = todayWidgetText[TONE];

/**
 * Tischtennis tile on Heute, half width: day and date of the next meeting, the opponent, home or away with the time.
 * Renders nothing while no club is saved or the schedule is not loaded.
 */
export function TodayTischtennisWidget({ onPress }: { onPress: () => void }) {
  const tokens = useTokens();
  const { club, next, schedule } = useNextMatches();
  const match = next[0];

  if (!club || !schedule.data) return null;

  if (!match) {
    return (
      <TodayWidget accessibilityLabel="Tischtennis: Saison vorbei, keine Spiele mehr" onPress={onPress} size="half" tone={TONE}>
        <TodayWidgetHeader icon={PaddleIcon} title="Tischtennis" tone={TONE} />
        <View>
          <Text className={TEXT} variant="h4">
            Saison vorbei
          </Text>
          <Text className={TEXT} variant="bodyS">
            Neuer Spielplan im Sommer
          </Text>
        </View>
        <Text className={TEXT} variant="labelS">
          Keine Spiele
        </Text>
      </TodayWidget>
    );
  }

  const parts = matchDateParts(match.date);
  const place = matchPlace(match);
  const PlaceIcon = match.isHome ? Home : MapPin;
  const versus = `${match.isHome ? "gegen" : "bei"} ${match.opponent}`;

  return (
    <TodayWidget accessibilityLabel={`Tischtennis: ${parts.weekday} ${parts.date}, ${versus}, ${place}`} onPress={onPress} size="half" tone={TONE}>
      <TodayWidgetHeader icon={PaddleIcon} title="Tischtennis" tone={TONE} />
      <View>
        <Text className={TEXT} tabular variant="h3">
          {parts.weekday} {parts.date}
        </Text>
        <Text className={TEXT} numberOfLines={2} variant="bodyS">
          {versus}
        </Text>
      </View>
      <View className="flex-row items-center gap-1.5">
        <PlaceIcon color={tokens.tagGreenText} size={16} />
        <Text className={TEXT} tabular variant="labelS">
          {place}
        </Text>
      </View>
    </TodayWidget>
  );
}
