import { useState } from "react";
import { View } from "react-native";
import { useCalendarTeams } from "../../hooks/useCalendarTeams";
import { useTokens } from "../../theme/useTokens";
import { TischtennisClub } from "../../types";
import { CalendarDays } from "../ui/icons";
import { ListGroup, ListRow } from "../ui/ListGroup";
import { tagInk } from "../ui/tagInk";
import { TischtennisCalendarSheet } from "./TischtennisCalendarSheet";

/** The "Im Kalender" row of the Tischtennis screen: the chosen teams with their colors, a tap opens the choice. */
export function TischtennisCalendarRow({ club }: { club: TischtennisClub }) {
  const tokens = useTokens();
  const chosen = useCalendarTeams();
  const [open, setOpen] = useState(false);

  return (
    <>
      <ListGroup>
        <ListRow
          chevron
          icon={CalendarDays}
          iconTone="green"
          onPress={() => setOpen(true)}
          right={
            chosen.length ? (
              <View className="flex-row gap-1">
                {chosen.map((team) => (
                  <View className="size-2.5 rounded-full" key={team.id} style={{ backgroundColor: tagInk(tokens, team.color) }} />
                ))}
              </View>
            ) : undefined
          }
          subtitle={chosen.length ? chosen.map((team) => team.name).join(", ") : "Aus"}
          title="Im Kalender"
        />
      </ListGroup>
      {open ? <TischtennisCalendarSheet club={club} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
