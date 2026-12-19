import { View } from "react-native";
import { FinanceConnectionWithAccounts } from "../../types";
import { connectionState, loginLeftText, shortDay, stand } from "../../utils/financeView";
import { Button } from "../ui/Button";
import { ProgressBar } from "../ui/ProgressBar";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";

/** Scalable ends its login after 7 days, the bar counts them down. */
const LOGIN_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

type ConnectionCardProps = {
  busy: boolean;
  /** The text of the bank while it waits for the approval of this connection's read. */
  challenge: string | null;
  connection: FinanceConnectionWithAccounts;
  now: Date;
  onChooseAccounts: () => void;
  onReconnect: () => void;
  onSync: () => void;
};

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-h-9 flex-row items-center justify-between gap-3">
      <Text tone="muted" variant="bodyS">
        {label}
      </Text>
      <Text tabular variant="bodyS">
        {value}
      </Text>
    </View>
  );
}

/** One connection: what it is, whether it works, when it was read last and the actions that fit it. */
export function ConnectionCard({ busy, challenge, connection, now, onChooseAccounts, onReconnect, onSync }: ConnectionCardProps) {
  const state = connectionState(connection, now);
  const scalable = connection.kind === "SCALABLE";
  const accountCount = connection.accounts.filter((account) => account.visible).length;
  const left = connection.expiresAt ? Math.max(0, Date.parse(connection.expiresAt) - now.getTime()) : 0;
  const needsLogin = connection.status === "EXPIRED" || connection.status === "NEEDS_APPROVAL";

  return (
    <View className="gap-3 rounded-md border border-line bg-surface p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} variant="h5">
            {connection.institution}
          </Text>
          <Text tone="muted" variant="bodyS">
            {scalable ? "Scalable CLI, nur lesen" : `FinTS mit S-pushTAN, ${accountCount === 1 ? "1 Konto" : `${accountCount} Konten`}`}
          </Text>
        </View>
        <StatusPill label={state.label} tone={state.tone} />
      </View>
      <View>
        <Line label="Zuletzt abgerufen" value={stand(connection.lastSuccessAt, now)} />
        {!scalable && connection.expiresAt ? <Line label="Freigabe gilt bis" value={shortDay(connection.expiresAt, now)} /> : null}
      </View>
      {scalable && connection.expiresAt ? (
        <ProgressBar label="Anmeldung" thin value={left / (LOGIN_DAYS * DAY_MS)} valueLabel={loginLeftText(connection.expiresAt, now)} />
      ) : null}
      {connection.lastError && state.tone === "danger" ? (
        <Text tone="danger" variant="bodyS">
          {connection.lastError}
        </Text>
      ) : null}
      {challenge ? (
        <Text accessibilityLiveRegion="polite" tone="warning" variant="bodyS">
          {`Öffne die S-pushTAN App und gib „${challenge}“ frei.`}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap gap-2.5">
        {needsLogin && scalable ? <Button onPress={onReconnect}>Neu anmelden</Button> : null}
        {scalable && !needsLogin && connection.expiresAt && left < DAY_MS ? <Button onPress={onReconnect}>Neu anmelden</Button> : null}
        {!needsLogin ? (
          <Button loading={busy} onPress={onSync} size="sm" variant="secondary">
            Jetzt abrufen
          </Button>
        ) : null}
        {!scalable ? (
          <Button onPress={onChooseAccounts} size="sm" variant="outline">
            Konten wählen
          </Button>
        ) : null}
      </View>
    </View>
  );
}
