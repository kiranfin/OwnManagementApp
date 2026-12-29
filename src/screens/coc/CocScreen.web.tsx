import { View } from "react-native";
import { CocConnectForm } from "../../components/coc/CocConnectForm";
import { CocProfileStrip } from "../../components/coc/CocProfileStrip";
import { CocAttacks, CocOfflineNote, CocWar, SOURCE_NOTE } from "../../components/coc/CocSections";
import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { AlertCircle, ExternalLink } from "../../components/ui/icons";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { COC_APP_KEY } from "../../config/externalServices";
import { cocErrorMessage } from "../../utils/cocErrors";
import { openExternalApp } from "../../utils/externalApps";
import { formatClock } from "../../utils/todoDates";
import { useCocScreen } from "./useCocScreen";

const PAGE_WIDTH = 1100;
const COLUMNS = { alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 16 } as const;

/** Clash of Clans in the Windows app: the war board on the left, attacks and profile beside it. */
export function CocScreen() {
  const { clearPlayer, coc, fetchedAt, offline, playerTag, refresh, subtitle } = useCocScreen();
  const { player, summary } = coc;
  const header = (
    <PageHeader
      actions={
        <Button icon={ExternalLink} onPress={() => void openExternalApp("coc")} size="sm" variant="secondary">
          CoC Tracker öffnen
        </Button>
      }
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
    <Screen columnWidth={PAGE_WIDTH} onRefresh={refresh}>
      {header}
      {player.isPending ? (
        <SkeletonRows count={3} />
      ) : !summary ? (
        <StateView actionLabel="Erneut versuchen" icon={AlertCircle} message={cocErrorMessage(player.error)} onAction={() => void player.refetch()} title="Profil konnte nicht geladen werden" />
      ) : (
        <>
          {offline && fetchedAt ? <CocOfflineNote fetchedAt={fetchedAt} /> : null}
          <div style={COLUMNS}>
            <div style={{ display: "flex", flex: "1.7 1 460px", flexDirection: "column", minWidth: 0 }}>
              <CocWar coc={coc} />
            </div>
            <div style={{ display: "flex", flex: "1 1 300px", flexDirection: "column", gap: 16, minWidth: 0 }}>
              <CocAttacks coc={coc} />
              <CocProfileStrip profile={summary.profile} />
              <View className="items-start">
                <Button onPress={clearPlayer} size="sm" variant="ghost">
                  Account ändern
                </Button>
              </View>
            </div>
          </div>
        </>
      )}
      <Text tabular tone="muted" variant="caption">
        {fetchedAt && !offline ? `Stand ${formatClock(fetchedAt)}, ` : ""}
        {SOURCE_NOTE}
      </Text>
    </Screen>
  );
}
