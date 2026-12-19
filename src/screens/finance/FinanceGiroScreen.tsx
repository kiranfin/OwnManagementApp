import { RouteProp, useRoute } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { GiroHeaderCard } from "../../components/finance/GiroHeaderCard";
import { TransactionDayList } from "../../components/finance/TransactionDayList";
import { TransactionSheet } from "../../components/finance/TransactionSheet";
import { Screen } from "../../components/layout/Screen";
import { Button } from "../../components/ui/Button";
import { Eye, EyeOff } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SearchField } from "../../components/ui/SearchField";
import { Segmented } from "../../components/ui/Segmented";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useFinanceAccount, useFinanceTransactions } from "../../hooks/useFinance";
import { FinanceRoutes, useFinanceNavigation } from "../../navigation/financeRoutes";
import { useFinancePrivacyStore } from "../../store/financePrivacy.store";
import { FinanceTransaction } from "../../types";
import { accountName, FILTER_OPTIONS, matchesFilter, TransactionFilter } from "../../utils/financeView";

const SEARCH_DELAY_MS = 350;

/** One bank account: balance and month on top, then every booking, searchable. Board "Giro". */
export function FinanceGiroScreen() {
  const navigation = useFinanceNavigation();
  const { accountId } = useRoute<RouteProp<FinanceRoutes, "FinanceGiro">>().params;
  const hidden = useFinancePrivacyStore((state) => state.hidden);
  const toggleHidden = useFinancePrivacyStore((state) => state.toggle);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<TransactionFilter>("all");
  const [open, setOpen] = useState<FinanceTransaction | null>(null);
  const q = useDebouncedValue(search, SEARCH_DELAY_MS);
  const account = useFinanceAccount(accountId);
  const bookings = useFinanceTransactions(accountId, q);
  const now = new Date();
  const items = useMemo(() => (bookings.data?.pages.flatMap((page) => page.items) ?? []).filter((item) => matchesFilter(item, filter)), [bookings.data, filter]);
  const detail = account.data;

  const list = () => {
    if (bookings.isLoading) return <SkeletonRows count={6} />;
    if (bookings.isError && !bookings.data) return <StateView actionLabel="Erneut versuchen" message={bookings.error.message} onAction={() => void bookings.refetch()} title="Umsätze konnten nicht geladen werden" type="error" />;
    if (items.length === 0) return <StateView message={q ? undefined : "Sobald die Bank Umsätze meldet, siehst du sie hier."} title={q || filter !== "all" ? "Keine Umsätze dazu gefunden." : "Noch keine Umsätze"} />;

    return (
      <>
        <TransactionDayList hidden={hidden} now={now} onOpen={setOpen} transactions={items} />
        {bookings.hasNextPage ? (
          <Button loading={bookings.isFetchingNextPage} onPress={() => void bookings.fetchNextPage()} variant="secondary">
            Ältere Umsätze laden
          </Button>
        ) : null}
      </>
    );
  };

  return (
    <View className="flex-1">
      <Screen onRefresh={() => Promise.all([account.refetch(), bookings.refetch()])}>
        <ScreenHeader
          actions={<IconButton accessibilityLabel={hidden ? "Beträge zeigen" : "Beträge verbergen"} icon={hidden ? EyeOff : Eye} onPress={toggleHidden} />}
          onBack={() => navigation.goBack()}
          subtitle={detail?.account.ibanMasked ?? undefined}
          title={detail ? accountName(detail.account) : "Girokonto"}
        />
        {detail ? <StaleNotice query={account} /> : null}
        {detail ? <GiroHeaderCard detail={detail} hidden={hidden} now={now} /> : account.isError ? null : <SkeletonRows count={2} />}
        <SearchField onChangeText={setSearch} placeholder="Name, Verwendungszweck oder Betrag" value={search} />
        <Segmented onChange={setFilter} options={FILTER_OPTIONS} value={filter} />
        {list()}
      </Screen>
      <TransactionSheet accountLabel={detail ? [accountName(detail.account), detail.account.ibanMasked].filter(Boolean).join(", ") : ""} hidden={hidden} onClose={() => setOpen(null)} transaction={open} />
    </View>
  );
}
