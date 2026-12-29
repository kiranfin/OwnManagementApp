import { useDesktopUpdate } from "../../../hooks/useDesktopUpdate";
import { Button } from "../../ui/Button";
import { Download } from "../../ui/icons";
import { ListRow } from "../../ui/ListGroup";

type Status = Pick<ReturnType<typeof useDesktopUpdate>, "checkedAt" | "failed" | "installing" | "update">;

function statusText({ checkedAt, failed, installing, update }: Status) {
  if (installing) return "Wird geladen, die App startet danach neu";
  if (update) return `Version ${update.version} ist da`;
  if (failed) return "Die Suche nach Updates ist fehlgeschlagen";
  if (!checkedAt) return "Noch nicht geprüft";

  const time = new Date(checkedAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  return `Aktuell, zuletzt um ${time} Uhr geprüft`;
}

/** The version of the Windows app with the search for a newer one and its installation. */
export function UpdateRow() {
  const desktopUpdate = useDesktopUpdate();
  const { checking, checkNow, install, installing, update, version } = desktopUpdate;

  return (
    <ListRow
      icon={Download}
      right={
        update ? (
          <Button loading={installing} onPress={install} size="sm">
            Jetzt neu starten
          </Button>
        ) : (
          <Button loading={checking} onPress={checkNow} size="sm" variant="outline">
            Nach Updates suchen
          </Button>
        )
      }
      subtitle={statusText(desktopUpdate)}
      title={`OwnManagement ${version}`}
    />
  );
}
