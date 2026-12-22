import { Screen } from "../../components/layout/Screen";
import { LectureConnectForm } from "../../components/lectures/LectureConnectForm";
import { LectureConnectIntro } from "../../components/lectures/LectureConnectIntro";
import { LectureOverview } from "../../components/lectures/LectureOverview";
import { ExternalLink, SlidersHorizontal } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { useLectures } from "../../hooks/useLectures";
import { useLecturesActions } from "../../hooks/useLecturesActions";
import { openStudy, useLecturesSync } from "../../hooks/useLecturesSync";
import { useClockTick } from "../../hooks/useScreenTimers";
import { syncedLabel } from "../../utils/lectureLabels";
import { semesterLabel } from "../../utils/uniEvents";

/** What is over, read or new depends on the clock, so the page redraws once a minute. */
const TICK_MS = 60_000;

type LecturesScreenProps = {
  navigation: {
    goBack(): void;
    navigate(route: "LecturesLink" | "UniSettings"): void;
    navigate(route: "LecturesConnect"): void;
  };
};

/**
 * The Vorlesungen page: how many lectures are still unread, by week, and the way into KiranfinStudy. Without a
 * connection it is the setup.
 */
export function LecturesScreen({ navigation }: LecturesScreenProps) {
  useClockTick(TICK_MS);
  const lectures = useLectures();
  const view = lectures.data;
  const connected = Boolean(view?.connection);
  useLecturesSync(connected);
  const { sync } = useLecturesActions();

  if (lectures.isPending) return <StateView title="Vorlesungen werden geladen" type="loading" />;
  if (!view) {
    return <StateView actionLabel="Erneut versuchen" message={lectures.error?.message} onAction={() => void lectures.refetch()} title="Vorlesungen konnten nicht geladen werden" type="error" />;
  }

  const now = new Date();
  const { connection } = view;

  if (!connection) {
    return (
      <Screen>
        <ScreenHeader onBack={navigation.goBack} subtitle="Noch nicht verbunden" title="Vorlesungen" />
        <LectureConnectIntro />
        <LectureConnectForm />
      </Screen>
    );
  }

  const offline = connection.lastError?.code === "unreachable";
  // Best effort: when the question to Study cannot even be sent, the stored page is reloaded and shows the stale line.
  const refresh = () => sync.mutateAsync().catch(() => lectures.refetch());

  return (
    <Screen onRefresh={refresh}>
      <ScreenHeader
        actions={
          <>
            <IconButton accessibilityLabel="KiranfinStudy öffnen" icon={ExternalLink} onPress={() => void openStudy("")} tone="plain" />
            <IconButton accessibilityLabel="Vorlesungen Einstellungen" icon={SlidersHorizontal} onPress={() => navigation.navigate("LecturesLink")} tone="plain" />
          </>
        }
        onBack={navigation.goBack}
        subtitle={`${semesterLabel(now)}, ${offline ? "offline" : syncedLabel(connection.lastSuccessAt, now)}`}
        title="Vorlesungen"
      />
      <StaleNotice query={lectures} />
      <LectureOverview
        connection={connection}
        now={now}
        onLink={() => navigation.navigate("LecturesLink")}
        onReconnect={() => navigation.navigate("LecturesConnect")}
        onRetry={() => sync.mutate()}
        onUniSettings={() => navigation.navigate("UniSettings")}
        retrying={sync.isPending}
        subjects={view.subjects}
      />
    </Screen>
  );
}
