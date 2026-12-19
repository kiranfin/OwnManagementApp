import { useState } from "react";
import { View } from "react-native";
import { AccountVisibilitySheet } from "../../components/finance/AccountVisibilitySheet";
import { ConnectionCard } from "../../components/finance/ConnectionCard";
import { FinanceConnectSheets } from "../../components/finance/FinanceConnectSheets";
import { ReadOnlyLine } from "../../components/finance/ReadOnlyLine";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Plus } from "../../components/ui/icons";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useConnectionSync } from "../../hooks/useConnectionSync";
import { useConnectRequest } from "../../hooks/useConnectRequest";
import { useFinanceActions } from "../../hooks/useFinanceActions";
import { useFinanceConnections } from "../../hooks/useFinance";
import { useFinanceNavigation } from "../../navigation/financeRoutes";
import { showAlert } from "../../store/alert.store";
import { FinanceConnectionWithAccounts } from "../../types";

/** Connections of the module: bank and Scalable, their state, reading now, choosing accounts, signing in again, disconnecting. */
export function FinanceConnectionsScreen() {
  const navigation = useFinanceNavigation();
  const query = useFinanceConnections();
  const connect = useConnectRequest();
  const sync = useConnectionSync();
  const { remove } = useFinanceActions();
  const [picking, setPicking] = useState<FinanceConnectionWithAccounts | null>(null);
  const connections = query.data ?? [];
  const now = new Date();
  const hasBank = connections.some((connection) => connection.kind === "FINTS");
  const hasScalable = connections.some((connection) => connection.kind === "SCALABLE");

  const disconnectAll = () =>
    showAlert("Alle Verbindungen trennen?", "Die Zugangsdaten und alle abgerufenen Umsätze und Positionen werden auf deinem Server gelöscht.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => connections.forEach((connection) => remove.mutate(connection.id)), style: "destructive", text: "Trennen" }
    ]);

  const body = () => {
    if (query.isLoading) return <SkeletonRows count={3} />;
    if (!query.data) return <StateView actionLabel="Erneut versuchen" message={query.error?.message} onAction={() => void query.refetch()} title="Verbindungen konnten nicht geladen werden" type="error" />;

    return (
      <>
        <StaleNotice query={query} />
        {connections.map((connection) => (
          <ConnectionCard
            busy={sync.busyId === connection.id}
            challenge={sync.busyId === connection.id ? sync.challenge : null}
            connection={connection}
            key={connection.id}
            now={now}
            onChooseAccounts={() => setPicking(connection)}
            onReconnect={() => connect.open(connection.kind === "SCALABLE" ? "scalable" : "bank")}
            onSync={() => sync.sync(connection.id)}
          />
        ))}
        <View className="flex-row flex-wrap gap-2.5">
          {hasBank ? null : (
            <Button icon={Plus} onPress={() => connect.open("bank")} variant="secondary">
              Kreissparkasse verbinden
            </Button>
          )}
          {hasScalable ? null : (
            <Button icon={Plus} onPress={() => connect.open("scalable")} variant="secondary">
              Scalable verbinden
            </Button>
          )}
        </View>
        <View className="gap-2 rounded-md bg-surface-sunken p-4">
          <SectionTitle>Nur lesen</SectionTitle>
          <Text tone="soft" variant="bodyS">
            Die App ruft Kontostände, Umsätze, Positionen und Sparpläne ab. Überweisen, Kaufen, Verkaufen und Sparpläne ändern gibt es nicht, auch nicht versteckt.
          </Text>
        </View>
        {connections.length > 0 ? (
          <Button onPress={disconnectAll} variant="danger-text">
            Alle Verbindungen trennen
          </Button>
        ) : null}
        <ReadOnlyLine />
      </>
    );
  };

  return (
    <View className="flex-1">
      <Screen onRefresh={() => query.refetch()}>
        <ScreenHeader onBack={() => navigation.goBack()} title="Verbindungen" />
        {body()}
      </Screen>
      <AccountVisibilitySheet connection={picking} onClose={() => setPicking(null)} />
      <FinanceConnectSheets onClose={connect.close} request={connect.request} />
    </View>
  );
}
