import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { TischtennisMatch } from "../../types";
import { matchDateParts, matchPlace, nextMatchLabel } from "../../utils/tischtennis";
import { Home, MapPin } from "../ui/icons";
import { Text } from "../ui/Text";

const GREEN_TEXT = "text-tag-green-text";

/** The next meeting as a ticket in the Tischtennis color: a big date on the left, the opponent, place and league on the right. */
export function TischtennisNextMatch({ match, now }: { match: TischtennisMatch; now: Date }) {
  const tokens = useTokens();
  const parts = matchDateParts(match.date);
  const place = matchPlace(match);
  const PlaceIcon = match.isHome ? Home : MapPin;

  return (
    <View
      accessibilityLabel={`${nextMatchLabel(match.date, now)}: ${parts.weekday} ${parts.date}, ${match.own} ${match.isHome ? "gegen" : "bei"} ${match.opponent}, ${place}${match.league ? `, ${match.league}` : ""}`}
      accessible
      className="flex-row gap-4 rounded-lg bg-tag-green px-5 py-4"
    >
      <View className="w-14 items-center justify-center">
        <Text className={`${GREEN_TEXT} uppercase`} variant="caption">
          {parts.weekday}
        </Text>
        <Text className={GREEN_TEXT} tabular variant="h1">
          {parts.day}
        </Text>
        <Text className={GREEN_TEXT} variant="labelS">
          {parts.month}
        </Text>
      </View>
      <View className="w-px bg-tag-green-text opacity-25" />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className={`${GREEN_TEXT} uppercase`} variant="caption">
          {nextMatchLabel(match.date, now)}
        </Text>
        <Text className={`${GREEN_TEXT} mt-1`} numberOfLines={1} variant="labelS">
          {match.own} {match.isHome ? "gegen" : "bei"}
        </Text>
        <Text className={GREEN_TEXT} numberOfLines={2} variant="h3">
          {match.opponent}
        </Text>
        <View className="mt-1.5 flex-row items-center gap-1.5">
          <PlaceIcon color={tokens.tagGreenText} size={16} />
          <Text className={`${GREEN_TEXT} min-w-0 flex-1`} numberOfLines={1} tabular variant="labelS">
            {place}
            {match.league ? `, ${match.league}` : ""}
          </Text>
        </View>
      </View>
    </View>
  );
}
