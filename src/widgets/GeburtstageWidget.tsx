import { fitRows, widgetSize } from "./layout";
import { BirthdayRow, BirthdayView, buildBirthdayView, thenLine } from "./models/birthdays";
import { Column, Divider, Gap, Grow, Icon, Inset, Pill, Row } from "./parts/blocks";
import { Label } from "./parts/Label";
import { pillColors } from "./parts/tones";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { birthdaysSource, loadSource, readSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";

type GeburtstageData = { offline: boolean; updatedAt: number | null; view: BirthdayView | null };

const LINK = "geburtstage";
/** A birthday within this many days gets the red pill, the others the gray one. */
const SOON_DAYS = 7;

const rowTone = (row: BirthdayRow) => (row.days <= SOON_DAYS ? "red" : "plain");

function RowPill({ colors, row }: { colors: WidgetColors; row: BirthdayRow }) {
  const { background, color } = pillColors(colors, rowTone(row));
  return <Pill background={background} color={color} text={row.label} />;
}

function Empty({ colors, height }: { colors: WidgetColors; height?: number }) {
  return (
    <WidgetShell background={colors.red} label="Geburtstage" link={LINK} padding={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.redT} icon="cake" size={height && height < 130 ? 24 : 28} />
        <Gap width={12} />
        <Label color={colors.redT} lineHeight={20} size={15} text="Keine Geburtstage" weight={600} />
      </Row>
    </WidgetShell>
  );
}

function Heading({ colors, data, size }: { colors: WidgetColors; data: GeburtstageData; size: "large" | "medium" }) {
  const large = size === "large";
  return (
    <Row style={{ height: large ? 24 : 22, paddingLeft: large ? 2 : 4 }}>
      <Icon color={colors.redT} icon="cake" size={large ? 20 : 18} />
      <Gap width={8} />
      <Grow>
        <Label color={colors.redT} lineHeight={22} size={large ? 17 : 15} text="Geburtstage" weight={600} />
      </Grow>
      {data.offline ? <StatusLine color={colors.redT} updatedAt={data.updatedAt} /> : null}
    </Row>
  );
}

const ROW_HEIGHT = 52;

function LongRow({ colors, row }: { colors: WidgetColors; row: BirthdayRow }) {
  return (
    <Row style={{ height: ROW_HEIGHT }}>
      <Grow>
        <Label color={colors.ink} lineHeight={20} size={15} text={row.name} weight={600} />
        <Label color={colors.muted} lineHeight={16} size={12} text={row.dateLine} />
      </Grow>
      <RowPill colors={colors} row={row} />
    </Row>
  );
}

function Large({ colors, data, height, view }: { colors: WidgetColors; data: GeburtstageData; height: number; view: BirthdayView }) {
  const count = fitRows(height - 32 - 24 - 12 - 62 - 12 - 4, ROW_HEIGHT + 1);
  const rows = view.later.slice(0, count);
  return (
    <WidgetShell background={colors.red} label="Geburtstage" link={LINK} padding={16}>
      <Heading colors={colors} data={data} size="large" />
      <Gap height={12} />
      <Column style={{ paddingHorizontal: 2, paddingVertical: 4 }}>
        <Label color={colors.redT} lineHeight={18} size={14} text={view.headlineLabel} weight={600} />
        <Label color={colors.redT} lineHeight={36} lines={1} size={30} text={view.headline} weight={700} />
      </Column>
      <Gap height={12} />
      <Inset background={colors.surface} style={{ flex: 1, paddingHorizontal: 14, paddingVertical: 2 }}>
        {rows.map((row, index) => (
          <Column key={row.id} style={{ width: "match_parent" }}>
            <LongRow colors={colors} row={row} />
            {index < rows.length - 1 ? <Divider color={colors.line} /> : null}
          </Column>
        ))}
      </Inset>
    </WidgetShell>
  );
}

function NextThree({ colors, data, view }: { colors: WidgetColors; data: GeburtstageData; view: BirthdayView }) {
  const rows = [...view.next, ...view.later].slice(0, 3);
  return (
    <WidgetShell background={colors.red} label="Geburtstage" link={LINK} padding={14}>
      <Heading colors={colors} data={data} size="medium" />
      <Gap height={8} />
      <Inset background={colors.surface} radius={14} style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 2 }}>
        {rows.map((row, index) => (
          <Column key={row.id} style={{ width: "match_parent" }}>
            <Row style={{ height: 44 }}>
              <Grow>
                <Label color={colors.ink} lineHeight={20} size={15} text={row.age ? `${row.name} ${row.age}` : row.name} weight={600} />
              </Grow>
              <RowPill colors={colors} row={row} />
            </Row>
            {index < rows.length - 1 ? <Divider color={colors.line} /> : null}
          </Column>
        ))}
      </Inset>
    </WidgetShell>
  );
}

function NextBar({ colors, view }: { colors: WidgetColors; view: BirthdayView }) {
  const following = view.later[0];
  const line = following ? `${view.next[0].date}, danach ${following.name}` : view.next[0].date;
  return (
    <WidgetShell background={colors.red} label="Geburtstage" link={LINK} paddingHorizontal={18} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.redT} icon="cake" size={26} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.redT} lineHeight={22} size={16} text={view.headline} weight={600} />
          <Label color={colors.redT} lineHeight={18} size={13} text={line} weight={500} />
        </Grow>
        <Pill background={colors.surface} color={colors.redT} size={13} text={view.next[0].label} />
      </Row>
    </WidgetShell>
  );
}

function NameAndDay({ colors, view }: { colors: WidgetColors; view: BirthdayView }) {
  const first = view.next[0];
  const names = view.next.map((row) => row.name).join(", ");
  const age = first.age.replace("wird ", "");
  return (
    <WidgetShell background={colors.red} label="Geburtstage" link={LINK} paddingHorizontal={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.redT} icon="cake" size={24} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.redT} lineHeight={22} size={17} text={names} weight={700} />
          <Label color={colors.redT} lineHeight={18} size={13} text={age && view.next.length === 1 ? `${first.label}, ${age}` : first.label} weight={500} />
        </Grow>
      </Row>
    </WidgetShell>
  );
}

function DaySquare({ colors, view }: { colors: WidgetColors; view: BirthdayView }) {
  const then = thenLine(view);
  return (
    <WidgetShell background={colors.red} label="Geburtstage" link={LINK} padding={16} style={{ justifyContent: "space-between" }}>
      <Icon color={colors.redT} icon="cake" size={28} />
      <Column>
        <Label color={colors.redT} lineHeight={18} size={13} text={view.headlineLabel} weight={600} />
        <Label color={colors.redT} lineHeight={28} lines={2} size={24} text={view.headline} weight={700} />
        {then ? <Label color={colors.redT} lineHeight={16} size={12} text={then} weight={600} /> : null}
      </Column>
    </WidgetShell>
  );
}

/** The Geburtstage widget: the next birthdays, the next one big, or a short line for the small sizes. */
export const GeburtstageWidget = defineWidget<GeburtstageData>({
  fetch: async ({ now, session }) => {
    const result = await loadSource(birthdaysSource(session.userId));
    return { offline: result.offline, updatedAt: result.updatedAt, view: buildBirthdayView(result.data ?? [], now) };
  },
  link: LINK,
  queryRoots: ["birthdays"],
  read: ({ now, session }) => {
    const result = readSource(birthdaysSource(session.userId));
    return result.data ? { offline: false, updatedAt: result.updatedAt, view: buildBirthdayView(result.data, now) } : null;
  },
  title: "Geburtstage",
  view: (data, { colors }, { height, width }) => {
    const size = widgetSize(width, height);
    const { view } = data;
    if (!view) return <Empty colors={colors} height={height} />;
    if (size === "4x4") return <Large colors={colors} data={data} height={height} view={view} />;
    if (size === "4x2") return <NextThree colors={colors} data={data} view={view} />;
    if (size === "4x1") return <NextBar colors={colors} view={view} />;
    if (size === "2x2") return <DaySquare colors={colors} view={view} />;
    return <NameAndDay colors={colors} view={view} />;
  }
});
