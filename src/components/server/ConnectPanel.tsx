import * as Clipboard from "expo-clipboard";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Share, View } from "react-native";
import { useConnectCommand, useConnectStatus } from "../../hooks/useServerConnect";
import { useTokens } from "../../theme/useTokens";
import { formatTimeOfDay, joinNames } from "../../utils/server";
import { Button } from "../ui/Button";
import { Check, Copy, Share as ShareIcon } from "../ui/icons";
import { LoadingIndicator } from "../ui/LoadingIndicator";
import { Text } from "../ui/Text";

/** The "Gültig bis" line notices the end of the hour within this time. */
const CLOCK_TICK_MS = 15 * 1000;
const COPIED_LABEL_MS = 2000;

type ConnectPanelProps = {
  /** Called once with the first server that connected, to select it on the page. */
  onConnected: (server: { id: string; name: string }) => void;
  /** The button under a connected server. Without it the panel has none and the page itself takes over. */
  onDone?: () => void;
  /** Set for "Neu verbinden": the command then belongs to this server only. */
  server?: { id: string; name: string } | null;
};

/**
 * The command that connects a server: copy or share it, run it on the server, and the panel turns into "verbunden" as
 * soon as the backend has the machine. Used inline on the empty page and in the sheet of the plus button. It asks for
 * a command when it mounts, so mount it anew for each opening.
 */
export function ConnectPanel({ onConnected, onDone, server = null }: ConnectPanelProps) {
  const tokens = useTokens();
  const { command, creating, failed, refresh } = useConnectCommand(server?.id ?? null);
  const status = useConnectStatus(command?.connectId ?? null);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const announced = useRef<string | null>(null);

  const connected = status.data?.servers ?? [];
  const expired = Boolean(command && connected.length === 0 && new Date(command.expiresAt).getTime() <= now);
  const first = connected[0];

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), COPIED_LABEL_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!first || announced.current === first.id) return;
    announced.current = first.id;
    onConnected(first);
  }, [first, onConnected]);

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
      Alert.alert("Teilen nicht möglich", error instanceof Error ? error.message : "Fehler");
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
      <Text tone="muted" variant="bodyS">
        {server
          ? `Führe diesen Befehl auf ${server.name} aus. Er ersetzt den Agent dort und verbindet den Server neu.`
          : "Führe diesen Befehl auf deinem Server aus (Linux mit systemd, als root oder mit sudo). Er installiert einen kleinen Agent, der Auslastung misst und deine Backends prüft."}
      </Text>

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
            <Text tone="muted" variant="caption">{`Gültig bis ${formatTimeOfDay(command.expiresAt)}`}</Text>
            <Button disabled={creating} onPress={refresh} size="sm" variant="ghost">
              Neuer Befehl
            </Button>
          </View>
        </>
      )}

      <View className="min-h-12 flex-row items-center gap-2.5 rounded-sm bg-surface-sunken px-3.5 py-2.5">
        {first ? <Check color={tokens.successText} size={18} /> : <ActivityIndicator color={tokens.accentText} />}
        <Text className="flex-1" tone={first ? "success" : "soft"} variant="labelS">
          {first ? `${joinNames(connected.map((entry) => entry.name))} verbunden` : "Wartet auf deinen Server"}
        </Text>
      </View>

      {first && onDone ? <Button onPress={onDone}>Fertig</Button> : null}
    </View>
  );
}
