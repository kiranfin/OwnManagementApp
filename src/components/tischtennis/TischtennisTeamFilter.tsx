import { ScrollView } from "react-native";
import { useClubTeams } from "../../hooks/useTischtennis";
import { useTischtennisStore } from "../../store/tischtennis.store";
import { Chip } from "../ui/Chip";

/**
 * Team filter as a row of chips that scrolls sideways: "Alle" and every team of the saved club. The choice is remembered
 * and also used by the card on Heute. While the teams load only "Alle" (or the saved team) is shown.
 */
export function TischtennisTeamFilter() {
  const club = useTischtennisStore((state) => state.club);
  const team = useTischtennisStore((state) => state.team);
  const setTeam = useTischtennisStore((state) => state.setTeam);
  const teams = useClubTeams(club?.organization, club?.clubNumber);
  const list = teams.data ?? (team ? [team] : []);

  return (
    <ScrollView className="-mx-4" contentContainerClassName="gap-2 px-4" horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false}>
      <Chip active={!team} label="Alle" onPress={() => setTeam(null)} />
      {list.map((candidate) => (
        <Chip active={team?.id === candidate.id} key={candidate.id} label={candidate.name} onPress={() => setTeam(candidate)} />
      ))}
    </ScrollView>
  );
}
