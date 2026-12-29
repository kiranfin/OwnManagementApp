import { Pressable, View } from "react-native";
import { Screen } from "../../components/layout/Screen";
import { NewMarketRow } from "../../components/shopping/NewMarketRow";
import { ShoppingSection } from "../../components/shopping/ShoppingSection";
import { ShoppingSheets } from "../../components/shopping/ShoppingSheets";
import { ArrowUpDown, Plus, ShoppingBasket } from "../../components/ui/icons";
import { IconButton } from "../../components/ui/IconButton";
import { ScreenHeader } from "../../components/ui/ScreenHeader";
import { StaleNotice } from "../../components/ui/StaleNotice";
import { StateView } from "../../components/ui/StateView";
import { Text } from "../../components/ui/Text";
import { useTokens } from "../../theme/useTokens";
import { nextMarketColor } from "../../utils/shopping";
import { ShoppingRouteParams, useShoppingScreen } from "./useShoppingScreen";

type ShoppingScreenProps = {
  navigation?: { goBack(): void };
  route?: { params?: ShoppingRouteParams };
};

export function ShoppingScreen({ navigation, route }: ShoppingScreenProps) {
  const tokens = useTokens();
  const screen = useShoppingScreen(route?.params);
  const { addingMarket, createMarket, lists, openMarkets, query, sectionProps, setAddingMarket, startMarket, summary } = screen;

  if (query.isLoading) return <StateView title="Einkauf wird geladen" type="loading" />;
  if (query.isError && !query.data) {
    return <StateView actionLabel="Erneut versuchen" message={query.error.message} onAction={() => query.refetch()} title="Einkauf konnte nicht geladen werden" type="error" />;
  }

  return (
    <>
      <View className="flex-1">
        <Screen onRefresh={() => query.refetch()}>
          <ScreenHeader
            actions={<IconButton accessibilityLabel="Märkte bearbeiten" disabled={!lists.length} icon={ArrowUpDown} onPress={openMarkets} />}
            onBack={() => navigation?.goBack()}
            subtitle={summary}
            title="Einkauf"
          />
          <StaleNotice query={query} />

          {lists.length ? (
            lists.map((list, index) => <ShoppingSection key={list.id} {...sectionProps(list, index)} />)
          ) : (
            <StateView icon={ShoppingBasket} message="Leg unten deinen ersten Markt an, zum Beispiel Lidl oder dm." title="Noch keine Märkte" />
          )}

          {addingMarket ? (
            <NewMarketRow color={nextMarketColor(lists)} onCreate={(name) => createMarket(name, nextMarketColor(lists), true)} onEnd={() => setAddingMarket(false)} />
          ) : (
            <Pressable accessibilityRole="button" onPress={startMarket} className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-md border-[1.5px] border-dashed border-line-strong active:opacity-70">
              <Plus color={tokens.inkSoft} size={18} />
              <Text tone="soft" variant="label">
                Markt hinzufügen
              </Text>
            </Pressable>
          )}
        </Screen>
      </View>

      <ShoppingSheets screen={screen} />
    </>
  );
}
