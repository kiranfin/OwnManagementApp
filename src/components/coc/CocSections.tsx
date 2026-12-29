import { View } from "react-native";
import type { useCoc } from "../../hooks/useCoc";
import { useTokens } from "../../theme/useTokens";
import { attackPlan } from "../../utils/coc";
import { cocErrorMessage } from "../../utils/cocErrors";
import { openExternalApp } from "../../utils/externalApps";
import { formatClock } from "../../utils/todoDates";
import { AlertCircle, Swords, WifiOff } from "../ui/icons";
import { NoticePanel } from "../ui/NoticePanel";
import { SkeletonRows } from "../ui/Skeleton";
import { Text } from "../ui/Text";
import { CocAttacksRow } from "./CocAttacksRow";
import { CocWarBoard } from "./CocWarBoard";

export const SOURCE_NOTE = "Daten über CoC Tracker, kein offizielles Supercell Angebot";

/** Shown above the war when the phone is offline: the profile below is the remembered one. */
export function CocOfflineNote({ fetchedAt }: { fetchedAt: string }) {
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

/** The war board, or a calm notice when there is no clan, no war or no connection. */
export function CocWar({ coc }: { coc: ReturnType<typeof useCoc> }) {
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

  return <CocWarBoard onPress={() => void openExternalApp("coc", "war")} war={summary.war} />;
}

/** The player's own attacks, nothing while there is no war to take part in. */
export function CocAttacks({ coc }: { coc: ReturnType<typeof useCoc> }) {
  const { player, summary, war } = coc;
  const plan = player.data?.clan && !war.isPending && !war.isError && summary?.war ? attackPlan(summary.war) : null;

  return plan ? <CocAttacksRow plan={plan} /> : null;
}
