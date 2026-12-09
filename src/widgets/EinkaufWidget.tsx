import { FlexWidget } from "react-native-android-widget";
import { ShoppingItem, ShoppingList } from "../types";
import { CLICK_ACTIONS } from "./clickActions";
import { fitRows, widgetSize } from "./layout";
import { appLink } from "./links";
import { fitMarkets, focusMarket, ITEM_ROW, MARKET_ROW, MarketBlock, openItemNames, openItems, otherMarketsLine, shoppingTotals, totalsLine } from "./models/shopping";
import { Column, Divider, Gap, Grow, Icon, Row, RoundButton } from "./parts/blocks";
import { SquareCheck } from "./parts/checks";
import { Label } from "./parts/Label";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { loadSource, readSource, shoppingSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";
import type { HexColor } from "react-native-android-widget";

type EinkaufData = { lists: ShoppingList[]; offline: boolean; updatedAt: number | null };

const LINK = "einkauf";

function createLink(marketId?: string) {
  return appLink(marketId ? `einkauf?create=1&market=${marketId}` : "einkauf?create=1");
}

function Dot({ color }: { color: string }) {
  return <FlexWidget style={{ backgroundColor: color as HexColor, borderRadius: 5, height: 10, width: 10 }} />;
}

function ItemCheck({ colors, height, item }: { colors: WidgetColors; height: number; item: ShoppingItem }) {
  return (
    <SquareCheck
      action={CLICK_ACTIONS.tickShoppingItem}
      actionData={{ id: item.id }}
      borderColor={colors.strong}
      checked={item.checked}
      fillColor={colors.strong}
      height={height}
      label={`${item.name} abhaken`}
    />
  );
}

/** One item row of the 4x4 layout: marked items sit on amber with a star, ticked ones are filled and faint. */
function ItemRow({ colors, item }: { colors: WidgetColors; item: ShoppingItem }) {
  const marked = item.marked && !item.checked;
  return (
    <Row style={{ backgroundColor: marked ? colors.amber : undefined, borderRadius: 8, height: ITEM_ROW, paddingRight: marked ? 6 : 0 }}>
      <ItemCheck colors={colors} height={ITEM_ROW} item={item} />
      <Grow>
        <Label color={item.checked ? colors.faint : colors.ink} lineHeight={20} size={15} text={item.name} />
      </Grow>
      {marked ? <Icon color={colors.amberT} icon="star" size={16} /> : item.quantity && !item.checked ? <Label color={colors.muted} lineHeight={18} size={13} text={item.quantity} /> : null}
    </Row>
  );
}

function MarketHeading({ block, colors, first }: { block: MarketBlock; colors: WidgetColors; first: boolean }) {
  return (
    <Column style={{ width: "match_parent" }}>
      {first ? null : (
        <Column style={{ width: "match_parent" }}>
          <Gap height={8} />
          <Divider color={colors.line} />
        </Column>
      )}
      <Row style={{ height: MARKET_ROW }}>
        <Dot color={block.color} />
        <Gap width={8} />
        <Label color={colors.ink} lineHeight={20} size={14} text={block.list.name} weight={600} />
        <Gap width={8} />
        <Label color={colors.muted} lineHeight={16} size={12} text={String(block.open)} />
      </Row>
    </Column>
  );
}

function AllMarkets({ colors, data, height }: { colors: WidgetColors; data: EinkaufData; height: number }) {
  const blocks = fitMarkets(data.lists, height - 28 - 44 - 8);
  return (
    <WidgetShell background={colors.surface} label="Einkauf" link={LINK} paddingHorizontal={16} paddingVertical={14}>
      <Row style={{ height: 44 }}>
        <Grow>
          <Label color={colors.ink} lineHeight={22} size={17} text="Einkauf" weight={600} />
          {data.offline ? <StatusLine color={colors.muted} updatedAt={data.updatedAt} /> : <Label color={colors.muted} lineHeight={16} size={12} text={totalsLine(shoppingTotals(data.lists))} />}
        </Grow>
        <RoundButton background={colors.accSoft} color={colors.accT} icon="plus" label="Eintrag hinzufügen" uri={createLink()} />
      </Row>
      <Gap height={8} />
      {blocks.map((block, index) => (
        <Column key={block.list.id} style={{ width: "match_parent" }}>
          <MarketHeading block={block} colors={colors} first={index === 0} />
          {block.items.map((item) => (
            <ItemRow colors={colors} item={item} key={item.id} />
          ))}
          {block.hidden > 0 ? <Label color={colors.muted} lineHeight={16} size={12} text={`${block.hidden} ${block.hidden === 1 ? "weiterer" : "weitere"} in ${block.list.name}`} /> : null}
        </Column>
      ))}
    </WidgetShell>
  );
}

function CompactItem({ colors, item, size }: { colors: WidgetColors; item: ShoppingItem; size: { check: number; text: number } }) {
  const text = item.quantity ? `${item.name} ${item.quantity}` : item.name;
  return (
    <Row style={{ height: size.check }}>
      <ItemCheck colors={colors} height={size.check} item={item} />
      <Grow>
        <Label color={colors.ink} lineHeight={20} size={size.text} text={text} />
      </Grow>
    </Row>
  );
}

const CELL_HEIGHT = 30;
const CELL_GAP = 4;

function OneMarketGrid({ colors, data, height }: { colors: WidgetColors; data: EinkaufData; height: number }) {
  const focus = focusMarket(data.lists);
  const rows = fitRows(height - 24 - 44 - 6, CELL_HEIGHT + CELL_GAP);
  const other = focus ? otherMarketsLine(data.lists, focus.list) : null;
  const items = focus ? openItems(focus.list, rows * 2 - (other ? 1 : 0)) : [];
  const cells = [...items.map((item) => ({ item, key: item.id })), ...(other ? [{ item: null, key: "other" }] : [])];
  const pairs = Array.from({ length: Math.ceil(cells.length / 2) }, (_, index) => cells.slice(index * 2, index * 2 + 2));

  return (
    <WidgetShell background={colors.surface} label="Einkauf" link={LINK} paddingHorizontal={16} paddingVertical={12}>
      <Row style={{ height: 44 }}>
        {focus ? <Dot color={focus.color} /> : null}
        <Gap width={8} />
        <Label color={colors.ink} lineHeight={22} size={16} text={focus ? focus.list.name : "Einkauf"} weight={600} />
        <Gap width={8} />
        <Grow>{data.offline ? <StatusLine color={colors.muted} updatedAt={data.updatedAt} /> : <Label color={colors.muted} lineHeight={18} size={13} text={focus ? `${focus.open} offen` : "Nichts offen"} />}</Grow>
        <RoundButton background={colors.accSoft} color={colors.accT} icon="plus" label="Eintrag hinzufügen" uri={createLink(focus?.list.id)} />
      </Row>
      <Gap height={6} />
      {pairs.map((pair) => (
        <Row key={pair[0].key} style={{ height: CELL_HEIGHT, marginBottom: CELL_GAP }}>
          {pair.map((cell, index) => (
            <Grow key={cell.key} style={{ marginLeft: index ? 16 : 0 }}>
              {cell.item ? <CompactItem colors={colors} item={cell.item} size={{ check: CELL_HEIGHT, text: 14 }} /> : <Label color={colors.muted} lineHeight={18} size={13} text={other ?? ""} />}
            </Grow>
          ))}
          {pair.length === 1 ? <Grow /> : null}
        </Row>
      ))}
    </WidgetShell>
  );
}

function QuickAdd({ colors, data }: { colors: WidgetColors; data: EinkaufData }) {
  const focus = focusMarket(data.lists);
  const totals = shoppingTotals(data.lists);
  return (
    <WidgetShell background={colors.surface} label="Einkauf" link={LINK} paddingHorizontal={12} style={{ justifyContent: "center" }}>
      <Row>
        <Row clickAction="OPEN_URI" clickActionData={{ uri: createLink(focus?.list.id) }} label="Eintrag hinzufügen" style={{ backgroundColor: colors.sunken, borderRadius: 24, flex: 1, height: 48, paddingLeft: 16, paddingRight: 6, width: "wrap_content" }}>
          <Grow>
            <Label color={colors.muted} lineHeight={20} size={15} text="Eintrag hinzufügen" />
          </Grow>
          {focus ? (
            <Row style={{ backgroundColor: colors.surface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, width: "wrap_content" }}>
              <Dot color={focus.color} />
              <Gap width={6} />
              <Label color={colors.ink} lineHeight={16} size={12} text={focus.list.name} weight={600} />
            </Row>
          ) : null}
        </Row>
        <Gap width={10} />
        <Column style={{ width: 56 }}>
          <Label align="right" color={colors.ink} lineHeight={22} size={18} text={String(totals.open)} weight={700} />
          <Label align="right" color={colors.muted} lineHeight={16} size={12} text="offen" />
        </Column>
      </Row>
    </WidgetShell>
  );
}

/** The 2x1 layout: the market and its count on top, below the open items themselves, cut off after two lines. */
function ItemsLine({ colors, data }: { colors: WidgetColors; data: EinkaufData }) {
  const focus = focusMarket(data.lists);
  const names = focus ? openItemNames(focus.list) : "";
  return (
    <WidgetShell background={colors.surface} label="Einkauf" link={LINK} paddingHorizontal={16} style={{ justifyContent: "center" }}>
      <Row style={{ height: 18 }}>
        {focus ? <Dot color={focus.color} /> : <Icon color={colors.muted} icon="basket" size={14} />}
        <Gap width={6} />
        <Grow>
          <Label color={colors.ink} lineHeight={18} size={13} text={focus ? focus.list.name : "Einkauf"} weight={600} />
        </Grow>
        {data.offline ? <StatusLine color={colors.muted} updatedAt={data.updatedAt} /> : focus?.open ? <Label color={colors.muted} lineHeight={18} size={13} text={`${focus.open} offen`} /> : null}
      </Row>
      <Gap height={4} />
      <Label color={names ? colors.ink : colors.muted} lineHeight={20} lines={2} size={15} text={names || "Nichts zu kaufen"} weight={names ? 500 : 400} />
    </WidgetShell>
  );
}

function OneMarketSquare({ colors, data, height }: { colors: WidgetColors; data: EinkaufData; height: number }) {
  const focus = focusMarket(data.lists);
  const count = fitRows(height - 24 - 26 - 4, 36);
  const items = focus ? openItems(focus.list, count) : [];
  return (
    <WidgetShell background={colors.surface} label="Einkauf" link={LINK} paddingHorizontal={14} paddingVertical={12}>
      <Row style={{ height: 26 }}>
        {focus ? <Dot color={focus.color} /> : null}
        <Gap width={8} />
        <Grow>
          <Label color={colors.ink} lineHeight={20} size={15} text={focus ? focus.list.name : "Einkauf"} weight={600} />
        </Grow>
        {data.offline ? <StatusLine color={colors.muted} updatedAt={data.updatedAt} /> : <Label color={colors.muted} lineHeight={18} size={13} text={focus ? String(focus.open) : ""} />}
      </Row>
      {items.map((item) => (
        <Column key={item.id} style={{ width: "match_parent" }}>
          <Gap height={4} />
          <CompactItem colors={colors} item={{ ...item, quantity: null }} size={{ check: 32, text: 14 }} />
        </Column>
      ))}
      {items.length === 0 ? <Label color={colors.muted} lineHeight={18} size={13} text="Nichts zu kaufen" /> : null}
    </WidgetShell>
  );
}

/** The Einkauf widget: all markets, one market, a quick add bar and the open items of one market. */
export const EinkaufWidget = defineWidget<EinkaufData>({
  fetch: async ({ session }) => {
    const result = await loadSource(shoppingSource(session.userId));
    return { lists: result.data ?? [], offline: result.offline, updatedAt: result.updatedAt };
  },
  link: LINK,
  queryRoots: ["shopping-lists"],
  read: ({ session }) => {
    const result = readSource(shoppingSource(session.userId));
    return result.data ? { lists: result.data, offline: false, updatedAt: result.updatedAt } : null;
  },
  title: "Einkauf",
  view: (data, { colors }, { height, width }) => {
    const size = widgetSize(width, height);
    if (size === "4x4") return <AllMarkets colors={colors} data={data} height={height} />;
    if (size === "4x2") return <OneMarketGrid colors={colors} data={data} height={height} />;
    if (size === "4x1") return <QuickAdd colors={colors} data={data} />;
    if (size === "2x2") return <OneMarketSquare colors={colors} data={data} height={height} />;
    return <ItemsLine colors={colors} data={data} />;
  }
});
