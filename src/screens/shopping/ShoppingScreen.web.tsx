import { PageHeader } from "../../components/layout/desktop/PageHeader";
import { Screen } from "../../components/layout/Screen";
import { NewMarketRow } from "../../components/shopping/NewMarketRow";
import { ShoppingSection } from "../../components/shopping/ShoppingSection";
import { ShoppingSheets } from "../../components/shopping/ShoppingSheets";
import { Button } from "../../components/ui/Button";
import { ArrowUpDown, Plus, ShoppingBasket } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { nextMarketColor } from "../../utils/shopping";
import { ShoppingRouteParams, useShoppingScreen } from "./useShoppingScreen";

const PAGE_WIDTH = 1240;
const COLUMNS = { alignItems: "start", display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" } as const;

/** Einkauf in the Windows app: every market is a column of its own. */
export function ShoppingScreen({ route }: { route?: { params?: ShoppingRouteParams } }) {
  const screen = useShoppingScreen(route?.params);
  const { addingMarket, allChecked, clearChecked, createMarket, lists, openMarkets, query, sectionProps, setAddingMarket, startMarket, summary } = screen;

  if (query.isLoading) return <StateView title="Einkauf wird geladen" type="loading" />;
  if (query.isError && !query.data) {
    return <StateView actionLabel="Erneut versuchen" message={query.error.message} onAction={() => query.refetch()} title="Einkauf konnte nicht geladen werden" type="error" />;
  }

  return (
    <Screen columnWidth={PAGE_WIDTH} onRefresh={() => query.refetch()}>
      <PageHeader
        actions={
          <>
            <IconButton accessibilityLabel="Märkte bearbeiten" disabled={!lists.length} icon={ArrowUpDown} onPress={openMarkets} tone="plain" />
            {allChecked ? (
              <Button onPress={() => void clearChecked()} size="sm" variant="secondary">
                Abgehakte entfernen
              </Button>
            ) : null}
            <Button icon={Plus} onPress={startMarket} size="sm">
              Markt
            </Button>
          </>
        }
        subtitle={summary}
        title="Einkauf"
      />
      <StaleNotice query={query} />

      {!lists.length && !addingMarket ? (
        <StateView actionLabel="Markt anlegen" icon={ShoppingBasket} message="Leg deinen ersten Markt an, zum Beispiel Lidl oder dm." onAction={startMarket} title="Noch keine Märkte" />
      ) : (
        <div style={COLUMNS}>
          {lists.map((list, index) => (
            <ShoppingSection key={list.id} {...sectionProps(list, index)} />
          ))}
          {addingMarket ? <NewMarketRow color={nextMarketColor(lists)} onCreate={(name) => createMarket(name, nextMarketColor(lists), true)} onEnd={() => setAddingMarket(false)} /> : null}
        </div>
      )}

      <ShoppingSheets screen={screen} />
    </Screen>
  );
}
