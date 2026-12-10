import { View } from "react-native";
import { TischtennisMatch } from "../../types";
import { formatMatchDate } from "../../utils/tischtennis";
import { ListGroup } from "../ui/ListGroup";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";

function MatchRow({ match }: { match: TischtennisMatch }) {
  const when = formatMatchDate(match.date);

  return (
    <View
      accessibilityLabel={`${when}, ${match.home} gegen ${match.away}, ${match.isHome ? "Heimspiel" : "Auswärtsspiel"}, ${match.league}`}
      accessible
      className="min-h-16 flex-row items-center gap-3 px-4 py-3"
    >
      <View className="min-w-0 flex-1 gap-0.5">
        <Text numberOfLines={1} tone="muted" variant="caption">
          <Text tabular tone="ink" variant="caption">
            {when}
          </Text>
          {match.league ? ` · ${match.league}` : ""}
        </Text>
        <Text numberOfLines={1} variant={match.isHome ? "h6" : "body"}>
          {match.home}
        </Text>
        <Text numberOfLines={1} variant={match.isHome ? "body" : "h6"}>
          {match.away}
        </Text>
      </View>
      <StatusPill label={match.isHome ? "Heim" : "Auswärts"} tone={match.isHome ? "success" : "neutral"} />
    </View>
  );
}

/** The next meetings in one group. The own team is bold, the pill says home or away. */
export function TischtennisMatchList({ matches }: { matches: TischtennisMatch[] }) {
  return <ListGroup>{matches.map((match) => <MatchRow key={match.id} match={match} />)}</ListGroup>;
}
