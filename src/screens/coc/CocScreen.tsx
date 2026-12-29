import { View } from "react-native";
import { CocConnectForm } from "../../components/coc/CocConnectForm";
import { CocProfileStrip } from "../../components/coc/CocProfileStrip";
import { CocAttacks, CocOfflineNote, CocWar, SOURCE_NOTE } from "../../components/coc/CocSections";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { AlertCircle, ExternalLink } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { COC_APP_KEY } from "../../config/externalServices";
import { cocErrorMessage } from "../../utils/cocErrors";
import { openExternalApp } from "../../utils/externalApps";
import { formatClock } from "../../utils/todoDates";
import { useCocScreen } from "./useCocScreen";

/** Clash of Clans: the running war as a score board, the player's attacks and a slim profile. Everything else is in CoC Tracker. */
export function CocScreen({ navigation }: { navigation?: { goBack(): void } }) {
  const { clearPlayer, coc, fetchedAt, offline, playerTag, refresh, subtitle } = useCocScreen();
  const { player, summary } = coc;
  const header = (
    <ScreenHeader
      actions={<IconButton accessibilityLabel="In CoC Tracker öffnen" icon={ExternalLink} onPress={() => void openExternalApp("coc")} />}
      onBack={() => navigation?.goBack()}
      subtitle={subtitle}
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
        <Text className="text-center" tone="muted" variant="caption">
          {SOURCE_NOTE}
        </Text>
      </Screen>
    );
  }

  return (
    <Screen onRefresh={refresh}>
      {header}

      {player.isPending ? (
        <SkeletonRows count={3} />
      ) : !summary ? (
        <StateView actionLabel="Erneut versuchen" icon={AlertCircle} message={cocErrorMessage(player.error)} onAction={() => void player.refetch()} title="Profil konnte nicht geladen werden" />
      ) : (
        <>
          {offline && fetchedAt ? <CocOfflineNote fetchedAt={fetchedAt} /> : null}
          <CocWar coc={coc} />
          <CocAttacks coc={coc} />
          <CocProfileStrip profile={summary.profile} />
        </>
      )}

      <View className="items-center pt-2">
        <Button onPress={clearPlayer} variant="ghost">
          Account ändern
        </Button>
        <Text className="text-center" tabular tone="muted" variant="caption">
          {fetchedAt && !offline ? `Stand ${formatClock(fetchedAt)}, ` : ""}
          {SOURCE_NOTE}
        </Text>
      </View>
    </Screen>
  );
}
