import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { TeamList } from "../../components/tischtennis/TischtennisCalendarSheet";
import { TischtennisMatchList } from "../../components/tischtennis/TischtennisMatchList";
import { TischtennisNextMatch } from "../../components/tischtennis/TischtennisNextMatch";
import { TischtennisSetup } from "../../components/tischtennis/TischtennisSetup";
import { Button } from "../../components/ui/Button";
import { Chip, ChipRow } from "../../components/ui/Chip";
import { AlertCircle, ExternalLink } from "../../components/ui/icons";
import { NoticePanel } from "../../components/ui/NoticePanel";
import { PaddleIcon } from "../../components/ui/PaddleIcon";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { Text } from "../../components/ui/Text";
import { useClubTeams, useNextMatches } from "../../hooks/useTischtennis";
import { useTischtennisStore } from "../../store/tischtennis.store";
import { openExternalApp } from "../../utils/externalApps";
import { formatClock } from "../../utils/todoDates";

const PAGE_WIDTH = 1100;
const COLUMNS = { alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 16 } as const;

/** "Alle" and every team of the club. The choice is remembered and also used by the card on Heute. */
function TeamChips() {
  const club = useTischtennisStore((state) => state.club);
  const team = useTischtennisStore((state) => state.team);
  const setTeam = useTischtennisStore((state) => state.setTeam);
  const teams = useClubTeams(club?.organization, club?.clubNumber);
  const list = teams.data ?? (team ? [team] : []);

  return (
    <ChipRow>
      <Chip active={!team} label="Alle Mannschaften" onPress={() => setTeam(null)} />
      {list.map((candidate) => (
        <Chip active={team?.id === candidate.id} key={candidate.id} label={candidate.name} onPress={() => setTeam(candidate)} />
      ))}
    </ChipRow>
  );
}

function Matches({ matches }: { matches: ReturnType<typeof useNextMatches> }) {
  const { next, schedule, team } = matches;
  if (schedule.isPending) return <SkeletonRows count={4} />;
  if (schedule.isError && !schedule.data) {
    return <NoticePanel actionLabel="Erneut versuchen" icon={AlertCircle} message={schedule.error.message} onAction={() => void schedule.refetch()} title="Spielplan nicht ladbar" />;
  }
  if (!next.length) return <NoticePanel icon={PaddleIcon} message="Die Saison ist gespielt. Der neue Spielplan kommt im Sommer." title="Keine Spiele mehr" tone="green" />;

  const now = new Date();
  const [first, ...rest] = next;
  return (
    <>
      <TischtennisNextMatch match={first} now={now} />
      {rest.length ? <TischtennisMatchList matches={rest} now={now} showLeague={!team} /> : null}
    </>
  );
}

/** Tischtennis in the Windows app: the meetings on the left, the teams that show up in the calendar beside them. */
export function TischtennisScreen() {
  const queryClient = useQueryClient();
  const matches = useNextMatches();
  const { club, fetchedAt, season } = matches;
  const [changing, setChanging] = useState(false);

  const header = (subtitle: string) => (
    <PageHeader
      actions={
        <Button icon={ExternalLink} onPress={() => void openExternalApp("tischtennis")} size="sm" variant="secondary">
          MyTTR Tracker öffnen
        </Button>
      }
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
    <Screen columnWidth={PAGE_WIDTH} onRefresh={() => queryClient.invalidateQueries({ queryKey: ["tischtennis", "schedule"] })}>
      {header(club.name)}
      <TeamChips />
      <div style={COLUMNS}>
        <div style={{ display: "flex", flex: "1.6 1 460px", flexDirection: "column", gap: 16, minWidth: 0 }}>
          <Matches matches={matches} />
        </div>
        <div style={{ flex: "1 1 300px", minWidth: 0 }}>
          <View className="gap-2">
            <Text accessibilityRole="header" variant="h6">
              Im Kalender
            </Text>
            <TeamList club={club} />
            <Text tone="muted" variant="bodyS">
              Eingeschaltete Mannschaften stehen in ihrer Farbe im Todo Kalender. Verlegte Spiele wandern von selbst mit.
            </Text>
            <View className="items-start">
              <Button onPress={() => setChanging(true)} size="sm" variant="ghost">
                Verein ändern
              </Button>
            </View>
          </View>
        </div>
      </div>
      <Text tabular tone="muted" variant="caption">
        Saison {season.replace("--", "/")}
        {fetchedAt ? `, Stand ${formatClock(fetchedAt)}` : ""}, über MyTTR Tracker
      </Text>
    </Screen>
  );
}
