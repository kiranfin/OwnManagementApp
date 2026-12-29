import { View } from "react-native";
import { useClubTeams } from "../../hooks/useTischtennis";
import { useTischtennisStore } from "../../store/tischtennis.store";
import { TischtennisClub, TischtennisTeam } from "../../types";
import { nextTeamColor } from "../../utils/tischtennisCalendar";
import { todoSheetContent } from "../todos/todoSheetLayout";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { ColorChoice } from "../ui/ColorChoice";
import { useTagColorOptions } from "../ui/useTagColorOptions";
import { AlertCircle } from "../ui/icons";
import { ListGroup } from "../ui/ListGroup";
import { NoticePanel } from "../ui/NoticePanel";
import { PaddleIcon } from "../ui/PaddleIcon";
import { SkeletonRows } from "../ui/Skeleton";
import { Switch } from "../ui/Switch";
import { Text } from "../ui/Text";

/** One team: name and league with a switch, the color dots below while it is on. */
function TeamRow({ team }: { team: TischtennisTeam }) {
  const chosen = useTischtennisStore((state) => state.calendarTeams);
  const setCalendarTeam = useTischtennisStore((state) => state.setCalendarTeam);
  const colorOptions = useTagColorOptions();
  const removeCalendarTeam = useTischtennisStore((state) => state.removeCalendarTeam);
  const entry = chosen.find((candidate) => candidate.id === team.id);

  return (
    <View className="py-2.5">
      <View className="min-h-11 flex-row items-center gap-3 px-4">
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} variant="body">
            {team.name}
          </Text>
          {team.league ? (
            <Text numberOfLines={1} tone="muted" variant="bodyS">
              {team.league}
            </Text>
          ) : null}
        </View>
        <Switch
          accessibilityLabel={`${team.name} im Kalender`}
          onChange={(on) => (on ? setCalendarTeam({ color: nextTeamColor(chosen), id: team.id, name: team.name }) : removeCalendarTeam(team.id))}
          value={Boolean(entry)}
        />
      </View>
      {entry ? (
        // Little side padding, so the seven 44px dots fit a 360 wide phone.
        <View className="px-1 pt-1">
          <ColorChoice accessibilityLabel={`Farbe für ${team.name}`} onChange={(color) => setCalendarTeam({ ...entry, color })} options={colorOptions} value={entry.color} />
        </View>
      ) : null}
    </View>
  );
}

/** The teams of the club with their switches. The Windows app shows them on the page itself. */
export function TeamList({ club }: { club: TischtennisClub }) {
  const teams = useClubTeams(club.organization, club.clubNumber);

  if (teams.isPending) return <SkeletonRows count={4} />;
  if (teams.isError && !teams.data) {
    return <NoticePanel actionLabel="Erneut versuchen" icon={AlertCircle} message={teams.error.message} onAction={() => void teams.refetch()} title="Mannschaften nicht ladbar" />;
  }
  if (!teams.data?.length) return <NoticePanel icon={PaddleIcon} message="Für diese Saison sind noch keine Mannschaften gemeldet." title="Keine Mannschaften" />;

  return (
    <ListGroup>
      {teams.data.map((team) => (
        <TeamRow key={team.id} team={team} />
      ))}
    </ListGroup>
  );
}

/** "Im Kalender": which teams show up in the todo calendar and in which color. Every change is saved at once. */
export function TischtennisCalendarSheet({ club, onClose }: { club: TischtennisClub; onClose: () => void }) {
  return (
    <BottomSheet onClose={onClose} title="Im Kalender">
      <BottomSheetScrollView contentContainerStyle={todoSheetContent}>
        <Text tone="muted" variant="bodyS">
          Spiele dieser Mannschaften anzeigen
        </Text>
        <TeamList club={club} />
        <Text className="px-1" tone="muted" variant="bodyS">
          Verlegte Spiele wandern von selbst mit.
        </Text>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
