import { useQueryClient } from "@tanstack/react-query";
import { View } from "react-native";
import { CocAttacksRow } from "../../components/coc/CocAttacksRow";
import { CocConnectForm } from "../../components/coc/CocConnectForm";
import { CocProfileStrip } from "../../components/coc/CocProfileStrip";
import { CocWarBoard } from "../../components/coc/CocWarBoard";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { AlertCircle, ExternalLink, Swords, WifiOff } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { NoticePanel } from "../../components/ui/NoticePanel";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { COC_APP_KEY } from "../../config/externalServices";
import { useCoc } from "../../hooks/useCoc";
import { useClockTick } from "../../hooks/useScreenTimers";
import { useIsOnline } from "../../offline/network";
import { useCocStore } from "../../store/coc.store";
import { useTokens } from "../../theme/useTokens";
import { attackPlan } from "../../utils/coc";
import { cocErrorMessage } from "../../utils/cocErrors";
import { openExternalApp } from "../../utils/externalApps";
import { formatClock } from "../../utils/todoDates";

const MINUTE_TICK_MS = 30_000;
const SOURCE_NOTE = "Daten über CoC Tracker, kein offizielles Supercell Angebot";

/** Shown above the war when the phone is offline: the profile below is the remembered one. */
function OfflineNote({ fetchedAt }: { fetchedAt: string }) {
  const tokens = useTokens();
  return (
    <View className="flex-row items-center gap-2 rounded-sm bg-warning-soft px-3.5 py-2.5">
      <WifiOff color={tokens.warningText} size={18} />
      <Text tabular tone="warning" variant="labelS">
        Offline, Profil von {formatClock(fetchedAt)}
      </Text>
    </View>
  );
}

/** The war block: board and attacks, or a calm notice when there is no clan, no war or no connection. */
function WarSection({ coc }: { coc: ReturnType<typeof useCoc> }) {
  const { player, summary, war } = coc;
  if (!player.data?.clan) {
    return <NoticePanel icon={Swords} message="Tritt einem Clan bei, dann siehst du hier seine Kriege." title="Kein Clan" tone="amber" />;
  }
  if (war.isPending) return <SkeletonRows count={2} />;
  if (war.isError) {
    return <NoticePanel actionLabel="Erneut versuchen" icon={AlertCircle} message={cocErrorMessage(war.error)} onAction={() => void war.refetch()} title="Krieg gerade nicht ladbar" />;
  }
  if (!summary?.war) {
    return <NoticePanel icon={Swords} message="Sobald dein Clan einen Krieg oder Ligakrieg startet, siehst du ihn hier." title="Gerade kein Krieg" tone="amber" />;
  }

  const plan = attackPlan(summary.war);
  return (
    <>
      <CocWarBoard onPress={() => void openExternalApp("coc", "war")} war={summary.war} />
      {plan ? <CocAttacksRow plan={plan} /> : null}
    </>
  );
}

/** Clash of Clans: the running war as a score board, the player's attacks and a slim profile. Everything else is in CoC Tracker. */
export function CocScreen({ navigation }: { navigation?: { goBack(): void } }) {
  const queryClient = useQueryClient();
  const clearPlayer = useCocStore((state) => state.clear);
  const coc = useCoc();
  const { player, playerTag, summary } = coc;
  const isOnline = useIsOnline();
  useClockTick(MINUTE_TICK_MS);

  const profile = summary?.profile;
  const subtitle = profile ? [profile.name, profile.clanName].filter(Boolean).join(", ") : playerTag ? undefined : "Nicht verbunden";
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

  const fetchedAt = player.data?.fetchedAt;
  const offline = Boolean(fetchedAt) && (!isOnline || player.isError);

  return (
    <Screen onRefresh={() => queryClient.invalidateQueries({ queryKey: ["coc"] })}>
      {header}

      {player.isPending ? (
        <SkeletonRows count={3} />
      ) : !summary ? (
        <StateView actionLabel="Erneut versuchen" icon={AlertCircle} message={cocErrorMessage(player.error)} onAction={() => void player.refetch()} title="Profil konnte nicht geladen werden" />
      ) : (
        <>
          {offline && fetchedAt ? <OfflineNote fetchedAt={fetchedAt} /> : null}
          <WarSection coc={coc} />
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
