import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { TischtennisMatchList } from "../../components/tischtennis/TischtennisMatchList";
import { TischtennisSetup } from "../../components/tischtennis/TischtennisSetup";
import { TischtennisTeamSheet } from "../../components/tischtennis/TischtennisTeamSheet";
import { Button } from "../../components/ui/Button";
import { Chip } from "../../components/ui/Chip";
import { AlertCircle, ExternalLink, Trophy } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useNextMatches } from "../../hooks/useTischtennis";
import { openExternalApp } from "../../utils/externalApps";
import { formatClock } from "../../utils/todoDates";

function openApp() {
  void openExternalApp("tischtennis");
}

/** Tischtennis: the next meetings of the saved club, optionally of one team. TTR and the rest are in MyTTR Tracker. */
export function TischtennisScreen({ navigation }: { navigation?: { goBack(): void } }) {
  const queryClient = useQueryClient();
  const { club, fetchedAt, next, schedule, season, team } = useNextMatches();
  const [changing, setChanging] = useState(false);
  const [teamSheet, setTeamSheet] = useState(false);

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
        {header(club ? club.name : "Nicht eingerichtet")}
        <TischtennisSetup onCancel={club ? () => setChanging(false) : undefined} onDone={() => setChanging(false)} />
      </Screen>
    );
  }

  return (
    <Screen onRefresh={() => queryClient.invalidateQueries({ queryKey: ["tischtennis", "schedule"] })}>
      {header(club.name)}
      <View className="flex-row">
        <Chip active={Boolean(team)} label={team?.name ?? "Alle Mannschaften"} onPress={() => setTeamSheet(true)} />
      </View>

      {schedule.isPending ? (
        <SkeletonRows count={4} />
      ) : schedule.isError && !schedule.data ? (
        <StateView actionLabel="Erneut versuchen" icon={AlertCircle} message={schedule.error.message} onAction={() => void schedule.refetch()} title="Spielplan konnte nicht geladen werden" />
      ) : next.length ? (
        <TischtennisMatchList matches={next} />
      ) : (
        <StateView icon={Trophy} message="Im Sommer erscheint hier der neue Spielplan." title="Keine Spiele mehr in dieser Saison" />
      )}

      <View className="items-center gap-1 pt-2">
        <Button onPress={() => setChanging(true)} variant="ghost">
          Verein ändern
        </Button>
        <Text className="text-center" tabular tone="muted" variant="caption">
          {fetchedAt ? `Stand ${formatClock(fetchedAt)}, ` : ""}Saison {season.replace("--", "/")} über MyTTR Tracker
        </Text>
      </View>

      <TischtennisTeamSheet onClose={() => setTeamSheet(false)} visible={teamSheet} />
    </Screen>
  );
}
