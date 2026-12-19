import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import { Share, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { ConnectTarget } from "../../api/server.api";
import { useConnectCommand, useConnectStatus } from "../../hooks/useServerConnect";
import { formatTimeOfDay } from "../../utils/server";
import { Button } from "../ui/Button";
import { Check, Copy, Share as ShareIcon } from "../ui/icons";
import { LoadingIndicator } from "../ui/LoadingIndicator";
import { Text } from "../ui/Text";
import { ConnectStages, useStageTimes } from "./ConnectStages";

/** The "Gültig bis" line notices the end of the validity within this time. */
const CLOCK_TICK_MS = 15 * 1000;
const COPIED_LABEL_MS = 2000;

type ConnectCommandStepProps = {
  /** What the user entered, to compare with where the server reported from. Null when reconnecting (the stored one is meant). */
  address: string | null;
  /** Shown in the title and the validity line. */
  name: string;
  /** "Agent neu installieren": the command is bound to a server that exists. */
  reconnect: boolean;
  /** "Abbrechen" while nothing is connected yet: withdraws the command (or only closes the sheet, the owner decides). */
  onCancel: (connectId: string) => void;
  /** Called with the server that reported, from the button at the end. */
  onNext: (server: { id: string; name: string }) => void;
  target: ConnectTarget;
};

/**
 * Step 2: the command for one server, and what happens with it. Copy or share it, run it on the server, and the
 * checklist follows the live events. It asks for a command when it mounts, so mount it anew for each opening.
 */
export function ConnectCommandStep({ address, name, onCancel, onNext, reconnect, target }: ConnectCommandStepProps) {
  const { command, creating, failed, refresh } = useConnectCommand(target);
  const status = useConnectStatus(command?.connectId ?? null).data;
  const times = useStageTimes(command?.connectId ?? null, status?.stage);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);

  const stage = status?.stage ?? "open";
  const server = status?.servers[0] ?? null;
  const expiry = command ? new Date(status?.expiresAt ?? command.expiresAt).getTime() : Infinity;
  const expired = (stage === "open" || stage === "started") && expiry <= now;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), COPIED_LABEL_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    if (!command) return;
    await Clipboard.setStringAsync(command.command);
    setCopied(true);
  };

  const share = async () => {
    if (!command) return;
    try {
      await Share.share({ message: command.command });
    } catch (error) {
      showAlert("Teilen nicht möglich", error instanceof Error ? error.message : "Fehler");
    }
  };

  if (!command) {
    return failed ? (
      <Button onPress={refresh} variant="outline">
        Erneut versuchen
      </Button>
    ) : (
      <LoadingIndicator />
    );
  }

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text variant="h5">{`Auf ${name} ausführen`}</Text>
        <Text tone="muted" variant="bodyS">
          {reconnect
            ? "Holt die neueste Version, Name, Farbe und Backends bleiben. Der alte Agent läuft weiter, bis der neue übernimmt."
            : "Linux mit systemd, als root oder mit sudo. Der Befehl installiert einen kleinen Agent, der die Auslastung misst und deine Backends prüft."}
        </Text>
      </View>

      {expired ? (
        <View className="gap-3 rounded-sm bg-warning-soft p-3.5">
          <Text tone="warning" variant="labelS">
            Der Befehl ist abgelaufen
          </Text>
          <Button disabled={creating} loading={creating} onPress={refresh} size="sm" style={{ alignSelf: "flex-start" }} variant="primary">
            Neuen Befehl holen
          </Button>
        </View>
      ) : (
        <>
          <View className="rounded-sm bg-surface-sunken p-3.5">
            <Text selectable style={{ fontFamily: "monospace" }} variant="bodyS">
              {command.command}
            </Text>
          </View>
          <View className="flex-row gap-2.5">
            <Button icon={copied ? Check : Copy} onPress={() => void copy()} style={{ flex: 1 }}>
              {copied ? "Kopiert" : "Kopieren"}
            </Button>
            <Button icon={ShareIcon} onPress={() => void share()} style={{ flex: 1 }} variant="outline">
              Teilen
            </Button>
          </View>
          <View className="flex-row items-center justify-between gap-3">
            <Text className="flex-1" tone="muted" variant="caption">{`Gültig bis ${formatTimeOfDay(command.expiresAt)}, nur für ${name}`}</Text>
            <Button disabled={creating} onPress={refresh} size="sm" variant="ghost">
              Neuer Befehl
            </Button>
          </View>
        </>
      )}

      <ConnectStages expired={expired} stage={stage} times={times} />

      {status?.addressMatch && !status.addressMatch.matches ? (
        <View className="rounded-sm bg-warning-soft p-3.5">
          <Text tone="warning" variant="bodyS">
            {`Hat sich von ${status.addressMatch.from} gemeldet, nicht von ${address ?? "der gespeicherten Adresse"}. Wenn der Server hinter einem Router oder Proxy steht, passt das.`}
          </Text>
        </View>
      ) : null}

      {stage === "failed" ? (
        <View className="gap-3 rounded-sm bg-danger-soft p-3.5">
          <Text tone="danger" variant="bodyS">
            {status?.failReason ?? "Die Installation ist fehlgeschlagen."}
          </Text>
          <Button disabled={creating} loading={creating} onPress={refresh} size="sm" style={{ alignSelf: "flex-start" }} variant="danger">
            Neuer Befehl
          </Button>
        </View>
      ) : null}

      {stage === "open" || stage === "started" || stage === "failed" ? (
        <Button onPress={() => onCancel(command.connectId)} variant="ghost">
          Abbrechen
        </Button>
      ) : null}

      {stage === "reporting" && server ? (
        <Button onPress={() => onNext(server)}>{reconnect ? "Fertig" : "Backends wählen"}</Button>
      ) : stage !== "failed" && !expired ? (
        <Text className="text-center" tone="muted" variant="caption">
          Du kannst das Fenster schließen. Der Server erscheint, sobald er sich meldet.
        </Text>
      ) : null}
    </View>
  );
}
