import { useState } from "react";
import { Screen } from "../../components/layout/Screen";
import { LectureConnectForm } from "../../components/lectures/LectureConnectForm";
import { LectureConnectIntro } from "../../components/lectures/LectureConnectIntro";
import { Button } from "../../components/ui/Button";
import { ListGroup, ListRow } from "../../components/ui/ListGroup";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useLectures } from "../../hooks/useLectures";
import { useLecturesActions } from "../../hooks/useLecturesActions";
import { showAlert } from "../../store/alert.store";
import { LectureConnection } from "../../types";
import { syncedLabel } from "../../utils/lectureLabels";

/** The saved connection: where it leads, how old the data is, and the two ways to change it. */
function Connected({ connection }: { connection: LectureConnection }) {
  const { disconnect } = useLecturesActions();
  const refused = connection.lastError?.code === "unauthorized";
  const [renewing, setRenewing] = useState(refused);

  const confirmDisconnect = () =>
    showAlert("Verbindung trennen?", "Die Fächer, ihre Verknüpfungen und verschobene Termine werden hier gelöscht. In KiranfinStudy bleibt alles.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => disconnect.mutate(), style: "destructive", text: "Trennen" }
    ]);

  return (
    <>
      <ListGroup>
        <ListRow subtitle={connection.host} title="Server" />
        <ListRow subtitle={syncedLabel(connection.lastSuccessAt, new Date())} title="Letzter Abgleich" />
      </ListGroup>
      {connection.lastError ? (
        <Text className="px-1" tone="warning" variant="bodyS">
          {connection.lastError.message}
        </Text>
      ) : null}
      {renewing ? (
        <LectureConnectForm onConnected={() => setRenewing(false)} />
      ) : (
        <Button block onPress={() => setRenewing(true)} variant="secondary">
          Neu verbinden
        </Button>
      )}
      <Button loading={disconnect.isPending} onPress={confirmDisconnect} variant="danger-text">
        Verbindung trennen
      </Button>
    </>
  );
}

/** Setting up the connection to KiranfinStudy, later its state and how to end it. */
export function LecturesConnectScreen({ navigation }: { navigation: { goBack(): void } }) {
  const lectures = useLectures();
  const view = lectures.data;

  if (lectures.isPending) return <StateView title="Vorlesungen werden geladen" type="loading" />;
  if (!view) {
    return <StateView actionLabel="Erneut versuchen" message={lectures.error?.message} onAction={() => void lectures.refetch()} title="Vorlesungen konnten nicht geladen werden" type="error" />;
  }

  return (
    <Screen>
      <ScreenHeader onBack={navigation.goBack} subtitle={view.connection ? "Verbindung" : "Noch nicht verbunden"} title="KiranfinStudy" />
      {view.connection ? (
        <Connected connection={view.connection} />
      ) : (
        <>
          <LectureConnectIntro />
          <LectureConnectForm />
        </>
      )}
    </Screen>
  );
}
