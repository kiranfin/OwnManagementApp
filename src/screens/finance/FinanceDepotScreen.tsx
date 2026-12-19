import { useState } from "react";
import { View } from "react-native";
import { DepotHeader } from "../../components/finance/DepotHeader";
import { DepotSideCards } from "../../components/finance/DepotSideCards";
import { HoldingRows } from "../../components/finance/HoldingRows";
import { HoldingSheet } from "../../components/finance/HoldingSheet";
import { SavingsPlanRows } from "../../components/finance/SavingsPlanRows";
import { Screen } from "../../components/layout/Screen";
import { Eye, EyeOff } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { SkeletonRows } from "../../components/ui/Skeleton";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { SectionTitle } from "../../components/ui/Typography";
import { useAfterTransition } from "../../hooks/useAfterTransition";
import { useFinanceDepot } from "../../hooks/useFinance";
import { useFinanceNavigation } from "../../navigation/financeRoutes";
import { useFinancePrivacyStore } from "../../store/financePrivacy.store";
import { FinanceHolding, FinanceRange } from "../../types";
import { planOf } from "../../utils/financeDepot";
import { standLine } from "../../utils/financeView";
import { ApiError } from "../../api/client";

/** The Scalable depot: value and chart, the settlement account, the positions and the savings plans. Read only. */
export function FinanceDepotScreen() {
  const navigation = useFinanceNavigation();
  const settled = useAfterTransition();
  const hidden = useFinancePrivacyStore((state) => state.hidden);
  const toggleHidden = useFinancePrivacyStore((state) => state.toggle);
  const [range, setRange] = useState<FinanceRange>("1M");
  const [open, setOpen] = useState<FinanceHolding | null>(null);
  const query = useFinanceDepot(range);
  const depot = query.data;

  const body = () => {
    if (query.isLoading) return <SkeletonRows count={5} />;
    if (!depot) {
      // The depot only exists after the first read of Scalable.
      const notYet = query.error instanceof ApiError && query.error.status === 404;
      return notYet ? (
        <StateView message="Sobald Scalable das erste Mal abgerufen wurde, erscheint das Depot hier." title="Noch kein Depot" />
      ) : (
        <StateView actionLabel="Erneut versuchen" message={query.error?.message} onAction={() => void query.refetch()} title="Depot konnte nicht geladen werden" type="error" />
      );
    }

    return (
      <>
        <StaleNotice query={query} />
        <DepotHeader depot={depot} hidden={hidden} onRangeChange={setRange} range={range} />
        <DepotSideCards depot={depot} hidden={hidden} />
        {settled && depot.holdings.length > 0 ? (
          <View className="gap-2">
            <SectionTitle>Positionen</SectionTitle>
            <HoldingRows hidden={hidden} holdings={depot.holdings} onOpen={setOpen} />
          </View>
        ) : null}
        {settled && depot.savingsPlans.length > 0 ? (
          <View className="gap-2">
            <SectionTitle>Sparpläne</SectionTitle>
            <SavingsPlanRows hidden={hidden} plans={depot.savingsPlans} />
          </View>
        ) : null}
      </>
    );
  };

  return (
    <View className="flex-1">
      <Screen onRefresh={() => query.refetch()}>
        <ScreenHeader
          actions={<IconButton accessibilityLabel={hidden ? "Beträge zeigen" : "Beträge verbergen"} icon={hidden ? EyeOff : Eye} onPress={toggleHidden} />}
          onBack={() => navigation.goBack()}
          subtitle={depot ? standLine(depot.account.balanceAt, new Date()) : undefined}
          title="Depot"
        />
        {body()}
      </Screen>
      <HoldingSheet hidden={hidden} holding={open} onClose={() => setOpen(null)} plan={open && depot ? planOf(open, depot.savingsPlans) : null} />
    </View>
  );
}
