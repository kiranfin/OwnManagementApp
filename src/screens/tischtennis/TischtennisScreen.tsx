import { useQueryClient } from "@tanstack/react-query";
import { ReactNode, useState } from "react";
import { View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { TischtennisCalendarRow } from "../../components/tischtennis/TischtennisCalendarRow";
import { TischtennisMatchList } from "../../components/tischtennis/TischtennisMatchList";
import { TischtennisNextMatch } from "../../components/tischtennis/TischtennisNextMatch";
import { TischtennisSetup } from "../../components/tischtennis/TischtennisSetup";
import { TischtennisTeamFilter } from "../../components/tischtennis/TischtennisTeamFilter";
import { Button } from "../../components/ui/Button";
import { AlertCircle, ExternalLink } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { NoticePanel } from "../../components/ui/NoticePanel";
import { PaddleIcon } from "../../components/ui/PaddleIcon";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { Text } from "../../components/ui/Text";
import { useNextMatches } from "../../hooks/useTischtennis";
import { openExternalApp } from "../../utils/externalApps";
import { formatClock } from "../../utils/todoDates";

function openApp() {
  void openExternalApp("tischtennis");
}

/** Ticket for the next meeting and the rest by month, or a notice while loading failed or the season is over. */
function MatchesSection({ calendarRow, matches }: { calendarRow: ReactNode; matches: ReturnType<typeof useNextMatches> }) {
  const { next, schedule, team } = matches;
  if (schedule.isPending) return <SkeletonRows count={4} />;
  if (schedule.isError && !schedule.data) {
    return (
      <>
        <NoticePanel actionLabel="Erneut versuchen" icon={AlertCircle} message={schedule.error.message} onAction={() => void schedule.refetch()} title="Spielplan nicht ladbar" />
        {calendarRow}
      </>
    );
  }
  if (!next.length) {
    return (
      <>
        <NoticePanel icon={PaddleIcon} message="Die Saison ist gespielt. Der neue Spielplan kommt im Sommer." title="Keine Spiele mehr" tone="green" />
        {calendarRow}
      </>
    );
  }

  const now = new Date();
  const [first, ...rest] = next;
  return (
    <>
      <TischtennisNextMatch match={first} now={now} />
      {calendarRow}
      {rest.length ? <TischtennisMatchList matches={rest} now={now} showLeague={!team} /> : null}
    </>
  );
}

/** Tischtennis: the next meeting as a ticket and the following ones by month, filtered by team. TTR and the rest are in MyTTR Tracker. */
export function TischtennisScreen({ navigation }: { navigation?: { goBack(): void } }) {
  const queryClient = useQueryClient();
  const matches = useNextMatches();
  const { club, fetchedAt, season } = matches;
  const [changing, setChanging] = useState(false);

  const header = (subtitle?: string) => (
    <ScreenHeader
      actions={<IconButton accessibilityLabel="In MyTTR Tracker öffnen" icon={ExternalLink} onPress={openApp} />}
      onBack={() => navigation?.goBack()}
      subtitle={subtitle}
      title="Tischtennis"
    />
  );

  if (!club || changing) {
    return (
      <Screen>
        {header("Einrichten")}
        <TischtennisSetup onCancel={club ? () => setChanging(false) : undefined} onDone={() => setChanging(false)} />
      </Screen>
    );
  }

  return (
    <Screen onRefresh={() => queryClient.invalidateQueries({ queryKey: ["tischtennis", "schedule"] })}>
      {header(club.name)}
      <TischtennisTeamFilter />
      <MatchesSection calendarRow={<TischtennisCalendarRow club={club} />} matches={matches} />

      <View className="items-center pt-2">
        <Button onPress={() => setChanging(true)} variant="ghost">
          Verein ändern
        </Button>
        <Text className="text-center" tabular tone="muted" variant="caption">
          Saison {season.replace("--", "/")}
          {fetchedAt ? `, Stand ${formatClock(fetchedAt)}` : ""}, über MyTTR Tracker
        </Text>
      </View>
    </Screen>
  );
}
