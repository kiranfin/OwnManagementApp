import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { AccountLedgerRows } from "../../components/finance/AccountLedgerRows";
import { AllocationBar } from "../../components/finance/AllocationBar";
import { FinanceConnectSheets } from "../../components/finance/FinanceConnectSheets";
import { FinanceEmptyState } from "../../components/finance/FinanceEmptyState";
import { FinanceHero } from "../../components/finance/FinanceHero";
import { FinanceNotice } from "../../components/finance/FinanceNotice";
import { ReadOnlyLine } from "../../components/finance/ReadOnlyLine";
import { TransactionLedger } from "../../components/finance/TransactionLedger";
import { TransactionSheet } from "../../components/finance/TransactionSheet";
import { Screen } from "../../components/layout/Screen";
import { Eye, EyeOff, Plug } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { SectionTitle } from "../../components/ui/Typography";
import { useConnectRequest } from "../../hooks/useConnectRequest";
import { useFinanceOverview } from "../../hooks/useFinance";
import { useFinanceNavigation } from "../../navigation/financeRoutes";
import { useFinancePrivacyStore } from "../../store/financePrivacy.store";
import { FinanceOverview, FinanceOverviewAccount, FinanceRange, FinanceTransaction } from "../../types";
import { accountName, allocationSlices, overviewNotice, standLine } from "../../utils/financeView";

type BodyProps = { hidden: boolean; now: Date; onConnect: ReturnType<typeof useConnectRequest>["open"]; overview: FinanceOverview };

function OverviewBody({ hidden, now, onConnect, overview }: BodyProps) {
  const navigation = useFinanceNavigation();
  const [range, setRange] = useState<FinanceRange>("1M");
  const [openTransaction, setOpenTransaction] = useState<FinanceTransaction | null>(null);
  const slices = useMemo(() => allocationSlices(overview.accounts), [overview.accounts]);
  const notice = overviewNotice(overview.connections, now);
  const accountOf = (id: string) => overview.accounts.find((account) => account.id === id);
  const giro = overview.accounts.find((account) => account.kind === "GIRO");
  const openAccount = (account: FinanceOverviewAccount) => {
    if (account.kind === "DEPOT") navigation.navigate("FinanceDepot");
    else navigation.navigate("FinanceGiro", { accountId: account.id });
  };
  const sheetAccount = openTransaction ? accountOf(openTransaction.accountId) : undefined;

  return (
    <>
      {notice ? <FinanceNotice actionLabel="Neu anmelden" message={notice.message} onAction={() => onConnect("scalable")} title={notice.title} /> : null}
      <FinanceHero hidden={hidden} onRangeChange={setRange} range={range} rangeView={overview.ranges[range]} totalCents={overview.totalCents} />
      <View className="gap-3">
        <AllocationBar slices={slices} />
        <AccountLedgerRows accounts={overview.accounts} hidden={hidden} onOpen={openAccount} />
      </View>
      {overview.recent.length > 0 ? (
        <View className="gap-1">
          <View className="flex-row items-center justify-between">
            <SectionTitle>Letzte Umsätze</SectionTitle>
            {giro ? (
              <Pressable accessibilityRole="link" className="min-h-11 justify-center pl-3 active:opacity-70" onPress={() => navigation.navigate("FinanceGiro", { accountId: giro.id })}>
                <Text tone="accent" variant="labelS">
                  Alle
                </Text>
              </Pressable>
            ) : null}
          </View>
          <TransactionLedger hidden={hidden} now={now} onOpen={setOpenTransaction} transactions={overview.recent} />
        </View>
      ) : null}
      <ReadOnlyLine />
      <TransactionSheet
        accountLabel={sheetAccount ? [accountName(sheetAccount), sheetAccount.ibanMasked].filter(Boolean).join(", ") : ""}
        hidden={hidden}
        onClose={() => setOpenTransaction(null)}
        transaction={openTransaction}
      />
    </>
  );
}

/** Finanzen: total wealth with its history, the accounts, the last bookings. Read only, nothing here moves money. */
export function FinanceScreen() {
  const navigation = useFinanceNavigation();
  const query = useFinanceOverview();
  const hidden = useFinancePrivacyStore((state) => state.hidden);
  const toggleHidden = useFinancePrivacyStore((state) => state.toggle);
  const connect = useConnectRequest();
  const overview = query.data;
  const now = new Date();
  const empty = overview !== undefined && overview.connections.length === 0;

  const body = () => {
    if (query.isLoading) return <SkeletonRows count={5} />;
    if (!overview) return <StateView actionLabel="Erneut versuchen" message={query.error?.message} onAction={() => void query.refetch()} title="Finanzen konnten nicht geladen werden" type="error" />;
    if (empty) return <FinanceEmptyState onConnectBank={() => connect.open("bank")} onConnectScalable={() => connect.open("scalable")} />;

    return <OverviewBody hidden={hidden} now={now} onConnect={connect.open} overview={overview} />;
  };

  return (
    <View className="flex-1">
      <Screen onRefresh={() => query.refetch()}>
        <ScreenHeader
          actions={
            <>
              <IconButton accessibilityLabel={hidden ? "Beträge zeigen" : "Beträge verbergen"} icon={hidden ? EyeOff : Eye} onPress={toggleHidden} />
              <IconButton accessibilityLabel="Verbindungen" icon={Plug} onPress={() => navigation.navigate("FinanceConnections")} />
            </>
          }
          onBack={() => navigation.goBack()}
          subtitle={overview && !empty ? standLine(overview.asOf, now) : undefined}
          title="Finanzen"
        />
        {overview ? <StaleNotice query={query} /> : null}
        {body()}
      </Screen>
      <FinanceConnectSheets onClose={connect.close} request={connect.request} />
    </View>
  );
}
