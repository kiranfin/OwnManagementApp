import { useQueryClient } from "@tanstack/react-query";
import { View } from "react-native";
import { CocConnectForm } from "../../components/coc/CocConnectForm";
import { CocProfileCard } from "../../components/coc/CocProfileCard";
import { CocWarCard } from "../../components/coc/CocWarCard";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { AlertCircle, ExternalLink, Sword } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { COC_APP_KEY } from "../../config/externalServices";
import { useCoc } from "../../hooks/useCoc";
import { useClockTick } from "../../hooks/useScreenTimers";
import { useCocStore } from "../../store/coc.store";
import { cocErrorMessage } from "../../utils/cocErrors";
import { openExternalApp } from "../../utils/externalApps";
import { formatClock } from "../../utils/todoDates";

const MINUTE_TICK_MS = 30_000;

/** Clash of Clans: short profile and the running war (also CWL). Everything else is in the CoC Tracker app. */
export function CocScreen({ navigation }: { navigation?: { goBack(): void } }) {
  const queryClient = useQueryClient();
  const clearPlayer = useCocStore((state) => state.clear);
  const { player, playerTag, summary, war } = useCoc();
  useClockTick(MINUTE_TICK_MS);

  const stand = player.data ? `${player.isError ? "Offline, " : ""}Stand ${formatClock(player.data.fetchedAt)}` : undefined;
  const header = (
    <ScreenHeader
      actions={<IconButton accessibilityLabel="In CoC Tracker öffnen" icon={ExternalLink} onPress={() => void openExternalApp("coc")} />}
      onBack={() => navigation?.goBack()}
      subtitle={stand ?? (playerTag ? undefined : "Nicht verbunden")}
      title="Clash of Clans"
    />
  );

  if (!COC_APP_KEY) {
    return (
      <Screen>
        {header}
        <StateView icon={AlertCircle} message="Diese App wurde ohne CoC Key gebaut. Setze EXPO_PUBLIC_COC_APP_KEY und baue neu." title="CoC Zugang fehlt im Build" />
      </Screen>
    );
  }

  if (!playerTag) {
    return (
      <Screen>
        {header}
        <CocConnectForm />
      </Screen>
    );
  }

  return (
    <Screen onRefresh={() => queryClient.invalidateQueries({ queryKey: ["coc"] })}>
      {header}

      {player.isPending ? (
        <SkeletonRows count={3} />
      ) : !summary ? (
        <StateView actionLabel="Erneut versuchen" icon={AlertCircle} message={cocErrorMessage(player.error)} onAction={() => void player.refetch()} title="Profil konnte nicht geladen werden" />
      ) : (
        <>
          <CocProfileCard onPress={() => void openExternalApp("coc")} profile={summary.profile} />
          {!player.data?.clan ? (
            <StateView icon={Sword} message="Tritt einem Clan bei, um Kriege zu sehen." title="Kein Clan" />
          ) : war.isPending ? (
            <SkeletonRows count={2} />
          ) : war.isError ? (
            <StateView actionLabel="Erneut versuchen" icon={AlertCircle} message={cocErrorMessage(war.error)} onAction={() => void war.refetch()} title="Krieg konnte nicht geladen werden" />
          ) : summary.war ? (
            <CocWarCard onPress={() => void openExternalApp("coc", "war")} war={summary.war} />
          ) : (
            <StateView icon={Sword} message="Dein Clan ist gerade nicht im Krieg. Sobald einer startet, siehst du ihn hier." title="Kein Krieg" />
          )}
        </>
      )}

      <View className="items-center gap-1 pt-2">
        <Button onPress={clearPlayer} variant="ghost">
          Account ändern
        </Button>
        <Text className="text-center" tone="muted" variant="caption">
          Daten über CoC Tracker, kein offizielles Supercell Angebot
        </Text>
      </View>
    </Screen>
  );
}
