import { FlexWidget } from "react-native-android-widget";
import { CLICK_ACTIONS } from "./clickActions";
import { fitRows, widgetSize } from "./layout";
import { barLine, buildHouseholdView, dueCountLine, HouseholdRow, HouseholdView, okLine } from "./models/household";
import { Column, Divider, Gap, Grow, Icon, Inset, Pill, Row } from "./parts/blocks";
import { RoundCheck } from "./parts/checks";
import { Label } from "./parts/Label";
import { pillColors } from "./parts/tones";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { householdSource, loadSource, readSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";
import type { HexColor } from "react-native-android-widget";

type HaushaltData = { offline: boolean; updatedAt: number | null; view: HouseholdView };

const LINK = "haushalt";

const dueColor = (colors: WidgetColors, row: HouseholdRow): HexColor => (row.tone === "red" ? colors.bad : row.tone === "amber" ? colors.warn : colors.muted);

function Check({ colors, height, row }: { colors: WidgetColors; height: number; row: HouseholdRow }) {
  return <RoundCheck action={CLICK_ACTIONS.tickHousehold} actionData={{ id: row.id }} borderColor={colors.strong} height={height} label={`${row.title} erledigen`} />;
}

function IconTile({ colors, icon, size }: { colors: WidgetColors; icon: HouseholdRow["icon"]; size: number }) {
  return (
    <FlexWidget style={{ alignItems: "center", backgroundColor: colors.green, borderRadius: size * 0.31, height: size, justifyContent: "center", width: size }}>
      <Icon color={colors.greenT} icon={icon} size={size * 0.56} />
    </FlexWidget>
  );
}

/** Green fill for what is ok, the rest of the bar stays the card color. */
function ProgressBar({ colors, view }: { colors: WidgetColors; view: HouseholdView }) {
  return (
    <Row style={{ backgroundColor: colors.surface, borderRadius: 3, height: 6 }}>
      {view.ok > 0 ? <FlexWidget style={{ backgroundColor: colors.greenT, borderRadius: 3, flex: view.ok, height: 6 }} /> : null}
      {view.dueCount > 0 ? <FlexWidget style={{ flex: view.dueCount, height: 6 }} /> : null}
    </Row>
  );
}

function Status({ colors, data, line }: { colors: WidgetColors; data: HaushaltData; line: string }) {
  return data.offline ? <StatusLine color={colors.greenT} updatedAt={data.updatedAt} /> : <Label color={colors.greenT} lineHeight={18} size={14} text={line} weight={600} />;
}

const ROW_HEIGHT = 56;
const ROW_SLOT = ROW_HEIGHT + 1;

function ListRowLarge({ colors, row }: { colors: WidgetColors; row: HouseholdRow }) {
  const pill = pillColors(colors, row.tone === "red" ? "red" : row.tone === "amber" ? "amber" : "plain");
  return (
    <Row style={{ height: ROW_HEIGHT }}>
      <IconTile colors={colors} icon={row.icon} size={32} />
      <Gap width={10} />
      <Grow>
        <Label color={colors.ink} lineHeight={20} size={15} text={row.title} weight={500} />
        <Label color={colors.muted} lineHeight={16} size={12} text={row.recurrence} />
      </Grow>
      <Pill background={pill.background} color={pill.color} text={row.label} />
      <Check colors={colors} height={ROW_HEIGHT} row={row} />
    </Row>
  );
}

function Large({ colors, data, height }: { colors: WidgetColors; data: HaushaltData; height: number }) {
  const count = fitRows(height - 32 - 24 - 10 - 6 - 10 - 8, ROW_SLOT);
  const rows = data.view.rows.slice(0, count);
  return (
    <WidgetShell background={colors.green} label="Haushalt" link={LINK} padding={16}>
      <Row style={{ height: 24, paddingHorizontal: 2 }}>
        <Icon color={colors.greenT} icon="home" size={20} />
        <Gap width={8} />
        <Grow>
          <Label color={colors.greenT} lineHeight={22} size={17} text="Haushalt" weight={600} />
        </Grow>
        <Status colors={colors} data={data} line={okLine(data.view)} />
      </Row>
      <Gap height={10} />
      <ProgressBar colors={colors} view={data.view} />
      <Gap height={10} />
      <Inset background={colors.surface} style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 4 }}>
        {rows.map((row, index) => (
          <Column key={row.id} style={{ width: "match_parent" }}>
            <ListRowLarge colors={colors} row={row} />
            {index < rows.length - 1 ? <Divider color={colors.line} /> : null}
          </Column>
        ))}
        {rows.length === 0 ? <Label color={colors.muted} lineHeight={20} size={14} text="Noch keine Routinen" /> : null}
      </Inset>
    </WidgetShell>
  );
}

function Card({ colors, row }: { colors: WidgetColors; row: HouseholdRow }) {
  const pill = pillColors(colors, row.tone === "red" ? "red" : row.tone === "amber" ? "amber" : "plain");
  return (
    <Inset background={colors.surface} style={{ flex: 1, flexDirection: "column", height: "match_parent", padding: 10, width: "wrap_content" }} radius={14}>
      <Row style={{ justifyContent: "space-between" }}>
        <IconTile colors={colors} icon={row.icon} size={28} />
        <Check colors={colors} height={44} row={row} />
      </Row>
      <Label color={colors.ink} lineHeight={20} size={14} text={row.title} weight={600} />
      <Label color={colors.muted} lineHeight={16} size={12} text={row.recurrence} />
      <Grow />
      <Row style={{ width: "wrap_content" }}>
        <Pill background={pill.background} color={pill.color} text={row.label} />
      </Row>
    </Inset>
  );
}

function ThreeCards({ colors, data }: { colors: WidgetColors; data: HaushaltData }) {
  const rows = data.view.rows.slice(0, 3);
  return (
    <WidgetShell background={colors.green} label="Haushalt" link={LINK} padding={14}>
      <Row style={{ height: 22, paddingHorizontal: 2 }}>
        <Grow>
          <Label color={colors.greenT} lineHeight={20} size={15} text="Haushalt" weight={600} />
        </Grow>
        <Status colors={colors} data={data} line={okLine(data.view)} />
      </Row>
      <Gap height={10} />
      <Row style={{ alignItems: "flex-start", flex: 1 }}>
        {rows.map((row, index) => (
          <Row key={row.id} style={{ alignItems: "flex-start", flex: 1, height: "match_parent", marginLeft: index ? 8 : 0, width: "wrap_content" }}>
            <Card colors={colors} row={row} />
          </Row>
        ))}
      </Row>
    </WidgetShell>
  );
}

/** Round "erledigt" button on the green card, ticks the routine without opening the app. */
function DoneButton({ colors, row, size }: { colors: WidgetColors; row: HouseholdRow; size: number }) {
  return (
    <FlexWidget accessibilityLabel={`${row.title} erledigen`} clickAction={CLICK_ACTIONS.tickHousehold} clickActionData={{ id: row.id }} style={{ alignItems: "center", backgroundColor: colors.surface, borderRadius: size / 2, height: size, justifyContent: "center", width: size }}>
      <Icon color={colors.greenT} icon="check" size={size * 0.45} />
    </FlexWidget>
  );
}

function NextBar({ colors, data }: { colors: WidgetColors; data: HaushaltData }) {
  const [first] = data.view.rows;
  return (
    <WidgetShell background={colors.green} label="Haushalt" link={LINK} paddingLeft={18} paddingRight={12} style={{ justifyContent: "center" }}>
      <Row>
        <Grow>
          <Label color={colors.greenT} lineHeight={22} size={16} text={first ? first.title : "Noch keine Routinen"} weight={600} />
          <Label color={colors.greenT} lineHeight={18} size={13} text={first ? barLine(data.view) : "In der App anlegen"} weight={500} />
        </Grow>
        {first?.due ? <DoneButton colors={colors} row={first} size={44} /> : null}
      </Row>
    </WidgetShell>
  );
}

/** The 2x1 layout: how many are due on top, below the most urgent routine with its due label and a done button. */
function NextSmall({ colors, data }: { colors: WidgetColors; data: HaushaltData }) {
  const [first] = data.view.rows;
  return (
    <WidgetShell background={colors.green} label="Haushalt" link={LINK} paddingLeft={16} paddingRight={10} style={{ justifyContent: "center" }}>
      <Row style={{ height: 18 }}>
        <Icon color={colors.greenT} icon="home" size={14} />
        <Gap width={6} />
        {data.offline ? <StatusLine color={colors.greenT} updatedAt={data.updatedAt} /> : <Label color={colors.greenT} lineHeight={18} size={13} text={dueCountLine(data.view)} weight={600} />}
      </Row>
      <Gap height={4} />
      <Row>
        <Grow>
          <Label color={colors.greenT} lineHeight={20} size={15} text={first ? first.title : "Noch keine Routinen"} weight={700} />
          <Label color={colors.greenT} lineHeight={18} size={13} text={first ? first.label : "In der App anlegen"} weight={500} />
        </Grow>
        {first?.due ? <DoneButton colors={colors} row={first} size={40} /> : null}
      </Row>
    </WidgetShell>
  );
}

const SQUARE_ROW = 46;

function DueSquare({ colors, data, height }: { colors: WidgetColors; data: HaushaltData; height: number }) {
  const rows = data.view.rows.slice(0, fitRows(height - 24 - 20 - 8 - 4, SQUARE_ROW));
  return (
    <WidgetShell background={colors.green} label="Haushalt" link={LINK} padding={12}>
      <Row style={{ height: 20, paddingHorizontal: 4 }}>
        <Status colors={colors} data={data} line={okLine(data.view)} />
      </Row>
      <Gap height={8} />
      <Inset background={colors.surface} style={{ flex: 1, paddingHorizontal: 10, paddingVertical: 2 }} radius={14}>
        {rows.map((row) => (
          <Row key={row.id} style={{ height: SQUARE_ROW }}>
            <Grow>
              <Label color={colors.ink} lineHeight={20} size={14} text={row.title} weight={600} />
              <Label color={dueColor(colors, row)} lineHeight={16} size={12} text={row.label} />
            </Grow>
            <Check colors={colors} height={SQUARE_ROW} row={row} />
          </Row>
        ))}
      </Inset>
    </WidgetShell>
  );
}

/** The Haushalt widget: all routines, three cards, the next due one (as a bar and as a small tile) and the due ones. */
export const HaushaltWidget = defineWidget<HaushaltData>({
  fetch: async ({ session }) => {
    const result = await loadSource(householdSource(session.userId));
    return { offline: result.offline, updatedAt: result.updatedAt, view: buildHouseholdView(result.data ?? [], session.userId) };
  },
  link: LINK,
  queryRoots: ["household"],
  read: ({ session }) => {
    const result = readSource(householdSource(session.userId));
    return result.data ? { offline: false, updatedAt: result.updatedAt, view: buildHouseholdView(result.data, session.userId) } : null;
  },
  title: "Haushalt",
  view: (data, { colors }, { height, width }) => {
    const size = widgetSize(width, height);
    if (size === "4x4") return <Large colors={colors} data={data} height={height} />;
    if (size === "4x2") return <ThreeCards colors={colors} data={data} />;
    if (size === "4x1") return <NextBar colors={colors} data={data} />;
    if (size === "2x2") return <DueSquare colors={colors} data={data} height={height} />;
    return <NextSmall colors={colors} data={data} />;
  }
});
