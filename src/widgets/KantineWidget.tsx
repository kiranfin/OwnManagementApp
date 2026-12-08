import { fitRows, widgetSize } from "./layout";
import { buildCanteenView, CanteenWidgetView, MealView, shortMealName } from "./models/canteen";
import { Column, Divider, Gap, Grow, Icon, Inset, Pill, Row } from "./parts/blocks";
import { Label } from "./parts/Label";
import { Photo } from "./parts/Photo";
import { pillColors } from "./parts/tones";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { knownPhotoRatios, measurePhotoRatios, PhotoRatios } from "./photoRatios";
import { canteenSource, loadSource, readSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";

type KantineData = { offline: boolean; ratios: PhotoRatios; updatedAt: number | null; view: CanteenWidgetView | null };

/** Width divided by height Mensa photos usually have, until the real one is measured. */
const DEFAULT_PHOTO_RATIO = 4 / 3;

const ratioOf = (ratios: PhotoRatios, meal: MealView) => (meal.imageUrl ? ratios[meal.imageUrl] : undefined) ?? DEFAULT_PHOTO_RATIO;
const photoUrls = (view: CanteenWidgetView | null) => view?.meals.map((meal) => meal.imageUrl) ?? [];

const LINK = "kantine";

const withDiet = (meal: MealView) => (meal.diet ? `${meal.price}, ${meal.diet.label}` : meal.price);

function Empty({ colors }: { colors: WidgetColors }) {
  return (
    <WidgetShell background={colors.amber} label="Kantine" link={LINK} padding={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.amberT} icon="utensils" size={26} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.amberT} lineHeight={20} size={15} text="Kein Speiseplan" weight={600} />
          <Label color={colors.amberT} lineHeight={18} size={13} text="Für heute ist nichts veröffentlicht" weight={500} />
        </Grow>
      </Row>
    </WidgetShell>
  );
}

function Heading({ colors, data, view }: { colors: WidgetColors; data: KantineData; view: CanteenWidgetView }) {
  return (
    <Row style={{ height: 40, paddingLeft: 2 }}>
      <Grow>
        <Label color={colors.amberT} lineHeight={22} size={17} text={view.place} weight={600} />
        {data.offline ? <StatusLine color={colors.amberT} updatedAt={data.updatedAt} /> : <Label color={colors.amberT} lineHeight={16} size={12} text={view.dateLabel} weight={500} />}
      </Grow>
      <Icon color={colors.amberT} icon="utensils" size={22} />
    </Row>
  );
}

const ROW_HEIGHT = 66;

function MealRow({ colors, meal, ratios }: { colors: WidgetColors; meal: MealView; ratios: PhotoRatios }) {
  const pill = meal.diet ? pillColors(colors, meal.diet.tone === "green" ? "green" : "plain") : null;
  return (
    <Row style={{ height: ROW_HEIGHT }}>
      <Photo icon="utensils" colors={colors} height={52} radius={12} ratio={ratioOf(ratios, meal)} url={meal.imageUrl} width={52} />
      <Gap width={12} />
      <Grow>
        <Label color={colors.ink} lineHeight={20} size={15} text={meal.name} weight={600} />
        {meal.diet && pill ? (
          <Row style={{ marginTop: 4, width: "wrap_content" }}>
            <Pill background={pill.background} color={pill.color} text={meal.diet.label} />
          </Row>
        ) : null}
      </Grow>
      <Label color={colors.ink} lineHeight={20} size={15} text={meal.price} weight={700} />
    </Row>
  );
}

function Large({ colors, data, height, view }: { colors: WidgetColors; data: KantineData; height: number; view: CanteenWidgetView }) {
  const meals = view.meals.slice(0, fitRows(height - 32 - 40 - 10 - 8, ROW_HEIGHT + 1));
  return (
    <WidgetShell background={colors.amber} label="Kantine" link={LINK} padding={16}>
      <Heading colors={colors} data={data} view={view} />
      <Gap height={10} />
      <Inset background={colors.surface} style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 4 }}>
        {meals.map((meal, index) => (
          <Column key={meal.id} style={{ width: "match_parent" }}>
            <MealRow colors={colors} meal={meal} ratios={data.ratios} />
            {index < meals.length - 1 ? <Divider color={colors.line} /> : null}
          </Column>
        ))}
      </Inset>
    </WidgetShell>
  );
}

/** Smallest photo of a meal card, for a short widget. */
const MIN_CARD_PHOTO = 60;
/** Name and price under the photo: padding 8 + 20 + 18 + padding 8. */
const CARD_TEXT = 54;
const TWO_CARDS_PADDING = 14;
const TWO_CARDS_HEADING = 20 + 8;

function MealCard({ colors, meal, photoHeight, ratio, width }: { colors: WidgetColors; meal: MealView; photoHeight: number; ratio: number; width: number }) {
  return (
    <Inset background={colors.surface} radius={14} style={{ flexDirection: "column", overflow: "hidden", width }}>
      <Photo icon="utensils" colors={colors} height={photoHeight} radius={0} ratio={ratio} url={meal.imageUrl} width={width} />
      <Column style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
        <Label color={colors.ink} lineHeight={20} size={14} text={meal.name} weight={600} />
        <Label color={colors.muted} lineHeight={18} size={13} text={withDiet(meal)} weight={600} />
      </Column>
    </Inset>
  );
}

/** 4x2: two meal cards whose photos take the height that is there, so a taller widget (5x2 on Samsung) has no gap at the bottom. */
function TwoCards({ colors, height, ratios, view, width }: { colors: WidgetColors; height: number; ratios: PhotoRatios; view: CanteenWidgetView; width: number }) {
  const cardWidth = Math.floor((width - TWO_CARDS_PADDING * 2 - 8) / 2);
  const photoHeight = Math.max(MIN_CARD_PHOTO, height - TWO_CARDS_PADDING * 2 - TWO_CARDS_HEADING - CARD_TEXT);
  const meals = view.meals.slice(0, 2);
  return (
    <WidgetShell background={colors.amber} label="Kantine" link={LINK} padding={TWO_CARDS_PADDING}>
      <Row style={{ height: 20, paddingHorizontal: 4 }}>
        <Grow>
          <Label color={colors.amberT} lineHeight={20} size={15} text={view.place} weight={600} />
        </Grow>
        <Label color={colors.amberT} lineHeight={18} size={13} text={view.dateLabel} weight={600} />
      </Row>
      <Gap height={8} />
      <Row style={{ alignItems: "flex-start" }}>
        {meals.map((meal, index) => (
          <Row key={meal.id} style={{ marginLeft: index ? 8 : 0, width: "wrap_content" }}>
            <MealCard colors={colors} meal={meal} photoHeight={photoHeight} ratio={ratioOf(ratios, meal)} width={cardWidth} />
          </Row>
        ))}
      </Row>
    </WidgetShell>
  );
}

function MainBar({ colors, ratios, view }: { colors: WidgetColors; ratios: PhotoRatios; view: CanteenWidgetView }) {
  const [meal] = view.meals;
  return (
    <WidgetShell background={colors.amber} label="Kantine" link={LINK} paddingLeft={14} paddingRight={18} style={{ justifyContent: "center" }}>
      <Row>
        <Photo icon="utensils" background={colors.surface} colors={colors} height={64} radius={14} ratio={ratioOf(ratios, meal)} url={meal.imageUrl} width={64} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.amberT} lineHeight={22} size={16} text={meal.name} weight={600} />
          <Label color={colors.amberT} lineHeight={18} size={13} text={meal.diet ? `${view.place}, ${meal.diet.label}` : view.place} weight={500} />
        </Grow>
        <Label color={colors.amberT} lineHeight={22} size={17} text={meal.price} weight={700} />
      </Row>
    </WidgetShell>
  );
}

function NameAndPrice({ colors, view }: { colors: WidgetColors; view: CanteenWidgetView }) {
  const [meal] = view.meals;
  return (
    <WidgetShell background={colors.amber} label="Kantine" link={LINK} paddingHorizontal={14} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.amberT} icon="utensils" size={24} />
        <Gap width={10} />
        <Grow>
          <Label color={colors.amberT} lineHeight={20} size={15} text={shortMealName(meal.name)} weight={700} />
          <Label color={colors.amberT} lineHeight={18} size={13} text={meal.price} weight={500} />
        </Grow>
      </Row>
    </WidgetShell>
  );
}

function PhotoSquare({ colors, height, ratios, view, width }: { colors: WidgetColors; height: number; ratios: PhotoRatios; view: CanteenWidgetView; width: number }) {
  const [meal] = view.meals;
  const text = 20 + 18 + 8 + 4;
  return (
    <WidgetShell background={colors.amber} label="Kantine" link={LINK} padding={10}>
      <Photo icon="utensils" background={colors.surface} colors={colors} height={height - 20 - text} radius={16} ratio={ratioOf(ratios, meal)} url={meal.imageUrl} width={width - 20} />
      <Gap height={8} />
      <Column style={{ paddingHorizontal: 6 }}>
        <Label color={colors.amberT} lineHeight={20} size={15} text={meal.name} weight={700} />
        <Label color={colors.amberT} lineHeight={18} size={13} text={withDiet(meal)} weight={500} />
      </Column>
    </WidgetShell>
  );
}

/** The Kantine widget: the dishes of the next Mensa day, with photos where there are some. */
export const KantineWidget = defineWidget<KantineData>({
  fetch: async ({ now }) => {
    const source = await canteenSource(now);
    const result = await loadSource(source);
    const view = buildCanteenView(result.data?.day ?? null, source.priceGroup, now);
    return { offline: result.offline, ratios: await measurePhotoRatios(photoUrls(view)), updatedAt: result.updatedAt, view };
  },
  link: LINK,
  queryRoots: ["canteen"],
  read: async ({ now }) => {
    const source = await canteenSource(now);
    const result = readSource(source);
    if (!result.data) return null;
    const view = buildCanteenView(result.data.day, source.priceGroup, now);
    return { offline: false, ratios: await knownPhotoRatios(photoUrls(view)), updatedAt: result.updatedAt, view };
  },
  title: "Kantine",
  view: (data, { colors }, { height, width }) => {
    const size = widgetSize(width, height);
    const { view } = data;
    if (!view) return <Empty colors={colors} />;
    if (size === "4x4") return <Large colors={colors} data={data} height={height} view={view} />;
    if (size === "4x2") return <TwoCards colors={colors} height={height} ratios={data.ratios} view={view} width={width} />;
    if (size === "4x1") return <MainBar colors={colors} ratios={data.ratios} view={view} />;
    if (size === "2x2") return <PhotoSquare colors={colors} height={height} ratios={data.ratios} view={view} width={width} />;
    return <NameAndPrice colors={colors} view={view} />;
  }
});
