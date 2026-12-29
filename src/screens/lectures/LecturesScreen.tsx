import { Screen } from "../../components/layout/Screen";
import { LectureConnectForm } from "../../components/lectures/LectureConnectForm";
import { LectureConnectIntro } from "../../components/lectures/LectureConnectIntro";
import { LectureOverview } from "../../components/lectures/LectureOverview";
import { ExternalLink, SlidersHorizontal } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { openStudy } from "../../hooks/useLecturesSync";
import { syncedLabel } from "../../utils/lectureLabels";
import { semesterLabel } from "../../utils/uniEvents";
import { useLecturesScreen } from "./useLecturesScreen";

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
  const { lectures, refresh, sync, view } = useLecturesScreen();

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
