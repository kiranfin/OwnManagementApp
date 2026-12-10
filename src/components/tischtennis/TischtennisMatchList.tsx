import { View } from "react-native";
import { TischtennisMatch } from "../../types";
import { groupByMonth, matchDateParts, matchPlace } from "../../utils/tischtennis";
import { ListGroup } from "../ui/ListGroup";
import { Text } from "../ui/Text";

/** One meeting: a date tile (green for a home match), the opponent and a meta line with place, time and league. */
function MatchRow({ match, showLeague }: { match: TischtennisMatch; showLeague: boolean }) {
  const parts = matchDateParts(match.date);
  const place = matchPlace(match);
  const meta = showLeague && match.league ? `${place}, ${match.league}` : place;
  const tile = match.isHome ? "bg-tag-green" : "bg-surface-sunken";
  const tileText = match.isHome ? "text-tag-green-text" : "text-ink-soft";

  return (
    <View
      accessibilityLabel={`${parts.weekday} ${parts.date}, ${match.isHome ? "gegen" : "bei"} ${match.opponent}, ${meta}`}
      accessible
      className="min-h-16 flex-row items-center gap-3 px-3.5 py-2.5"
    >
      <View className={`h-12 w-11 items-center justify-center rounded-sm ${tile}`}>
        <Text className={`${tileText} uppercase`} variant="caption">
          {parts.weekday}
        </Text>
        <Text className={tileText} tabular variant="h5">
          {parts.day}.
        </Text>
      </View>
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} variant="h6">
          <Text tone="muted" variant="body">
            {match.isHome ? "gegen " : "bei "}
          </Text>
          {match.opponent}
        </Text>
        <Text numberOfLines={1} tabular tone="muted" variant="caption">
          {meta}
        </Text>
      </View>
    </View>
  );
}

type MatchListProps = {
  matches: TischtennisMatch[];
  now: Date;
  /** With all teams the league tells the teams apart, with one team it is the same on every row. */
  showLeague: boolean;
};

/** The meetings after the next one, grouped by month. */
export function TischtennisMatchList({ matches, now, showLeague }: MatchListProps) {
  return (
    <View className="gap-4">
      {groupByMonth(matches, now).map((month) => (
        <View className="gap-2" key={month.key}>
          <Text accessibilityRole="header" className="px-1" tone="muted" variant="labelS">
            {month.title}
          </Text>
          <ListGroup>
            {month.matches.map((match) => (
              <MatchRow key={match.id} match={match} showLeague={showLeague} />
            ))}
          </ListGroup>
        </View>
      ))}
    </View>
  );
}
