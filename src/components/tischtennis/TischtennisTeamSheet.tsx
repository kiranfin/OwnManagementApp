import { useClubTeams } from "../../hooks/useTischtennis";
import { useTischtennisStore } from "../../store/tischtennis.store";
import { ALL_TEAMS_VALUE, teamOptions } from "../../utils/tischtennis";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { RadioList } from "../ui/RadioList";
import { SkeletonRows } from "../ui/Skeleton";
import { Text } from "../ui/Text";

/** Pick one team of the saved club, or all of them. The choice is remembered and also used by the card on Heute. */
export function TischtennisTeamSheet({ onClose, visible }: { onClose: () => void; visible: boolean }) {
  const club = useTischtennisStore((state) => state.club);
  const team = useTischtennisStore((state) => state.team);
  const setTeam = useTischtennisStore((state) => state.setTeam);
  const teams = useClubTeams(club?.organization, club?.clubNumber, visible);

  return (
    <BottomSheet onClose={onClose} title="Mannschaft" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: 32, paddingHorizontal: 20 }}>
        {teams.isPending ? (
          <SkeletonRows count={3} />
        ) : teams.isError ? (
          <Text tone="danger" variant="bodyS">
            {teams.error.message}
          </Text>
        ) : (
          <RadioList
            onChange={(value) => {
              setTeam(teams.data.find((candidate) => candidate.id === value) ?? null);
              onClose();
            }}
            options={teamOptions(teams.data)}
            value={team?.id ?? ALL_TEAMS_VALUE}
          />
        )}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
