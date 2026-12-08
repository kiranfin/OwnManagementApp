import { FlexWidget } from "react-native-android-widget";
import { CLICK_ACTIONS } from "./clickActions";
import { fitRows, widgetSize } from "./layout";
import { buildWatchlistWidgetView, ContinueRow, UpcomingRow, WatchlistWidgetView } from "./models/watchlist";
import { Column, Divider, Gap, Grow, Icon, Inset, Pill, Row } from "./parts/blocks";
import { Label } from "./parts/Label";
import { Photo } from "./parts/Photo";
import { pillColors } from "./parts/tones";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { loadSource, readSource, watchlistSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";

type WatchlistData = { offline: boolean; updatedAt: number | null; view: WatchlistWidgetView };

const LINK = "watchlist";
const COVER_RATIO = 64 / 44;
/** Width divided by height of a series poster, the format covers come in. */
const POSTER_RATIO = 2 / 3;

function WatchedButton({ colors, onCard, row }: { colors: WidgetColors; onCard?: boolean; row: ContinueRow }) {
  return (
    <FlexWidget
      accessibilityLabel={`${row.title} ${row.episodeLabel} gesehen`}
      clickAction={CLICK_ACTIONS.tickEpisode}
      clickActionData={{ id: row.episodeId }}
      style={{ alignItems: "center", backgroundColor: onCard ? colors.surface : colors.plum, borderRadius: 22, height: 44, justifyContent: "center", width: 44 }}
    >
      <Icon color={colors.plumT} icon="check" size={20} />
    </FlexWidget>
  );
}

function Progress({ background, colors, ratio }: { background: WidgetColors["sunken"]; colors: WidgetColors; ratio: number }) {
  const done = Math.round(ratio * 100);
  return (
    <Row style={{ backgroundColor: background, borderRadius: 2, height: 4 }}>
      {done > 0 ? <FlexWidget style={{ backgroundColor: colors.plumT, borderRadius: 2, flex: done, height: 4 }} /> : null}
      {done < 100 ? <FlexWidget style={{ flex: 100 - done, height: 4 }} /> : null}
    </Row>
  );
}

function Empty({ colors }: { colors: WidgetColors }) {
  return (
    <WidgetShell background={colors.plum} label="Watchlist" link={LINK} padding={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.plumT} icon="tv" size={26} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.plumT} lineHeight={20} size={15} text="Nichts zu schauen" weight={600} />
          <Label color={colors.plumT} lineHeight={18} size={13} text="Serien in der Watchlist starten" weight={500} />
        </Grow>
      </Row>
    </WidgetShell>
  );
}

function NewPill({ colors }: { colors: WidgetColors }) {
  const { background, color } = pillColors(colors, "accent");
  return <Pill background={background} color={color} text="Neu heute" />;
}

const ROW_HEIGHT = 78;

function ContinueLine({ colors, row }: { colors: WidgetColors; row: ContinueRow }) {
  return (
    <Row style={{ height: ROW_HEIGHT }}>
      <Photo ratio={POSTER_RATIO} colors={colors} height={64} icon="tv" radius={8} url={row.coverUrl} width={44} />
      <Gap width={12} />
      <Grow>
        <Row style={{ width: "wrap_content" }}>
          <Label color={colors.ink} lineHeight={20} size={15} text={row.title} weight={600} />
          {row.isNew ? (
            <Row style={{ marginLeft: 6, width: "wrap_content" }}>
              <NewPill colors={colors} />
            </Row>
          ) : null}
        </Row>
        <Label color={colors.muted} lineHeight={18} size={13} text={row.progressText ? `${row.episodeLabel}, ${row.progressText}` : row.episodeLabel} />
        <Gap height={6} />
        <Progress background={colors.sunken} colors={colors} ratio={row.ratio} />
      </Grow>
      <WatchedButton colors={colors} row={row} />
    </Row>
  );
}

function UpcomingLine({ colors, row }: { colors: WidgetColors; row: UpcomingRow }) {
  const { background, color } = pillColors(colors, row.when === "Morgen" || row.when === "Heute" ? "plum" : "plain");
  return (
    <Row style={{ height: 40 }}>
      <Grow>
        <Label color={colors.ink} lineHeight={20} size={14} text={row.label} weight={600} />
      </Grow>
      <Pill background={background} color={color} text={row.when} />
    </Row>
  );
}

/** Splits the height of the 4x4 between the rows to continue and the upcoming ones, each keeps at least one. */
function largeCounts(view: WatchlistWidgetView, height: number) {
  const available = height - 32 - 20 - 8 - 4;
  let upcoming = Math.min(view.upcomingRows.length, 3);
  const upcomingHeight = (count: number) => (count ? 12 + 20 + 8 + 4 + count * 40 : 0);
  let continueCount = fitRows(available - upcomingHeight(upcoming), ROW_HEIGHT);
  if (continueCount < Math.min(1, view.continueRows.length) && upcoming > 0) {
    upcoming = 0;
    continueCount = fitRows(available, ROW_HEIGHT);
  }
  return { continueCount: Math.min(continueCount, view.continueRows.length), upcoming };
}

function Large({ colors, data, height }: { colors: WidgetColors; data: WatchlistData; height: number }) {
  const { continueCount, upcoming } = largeCounts(data.view, height);
  const rows = data.view.continueRows.slice(0, continueCount);
  const later = data.view.upcomingRows.slice(0, upcoming);
  return (
    <WidgetShell background={colors.plum} label="Watchlist" link={LINK} padding={16}>
      <Row style={{ height: 20, paddingLeft: 2 }}>
        <Grow>
          <Label color={colors.plumT} lineHeight={20} size={15} text="Weiter schauen" weight={600} />
        </Grow>
        {data.offline ? <StatusLine color={colors.plumT} updatedAt={data.updatedAt} /> : null}
      </Row>
      <Gap height={8} />
      {rows.length ? (
        <Inset background={colors.surface} style={{ paddingHorizontal: 12, paddingVertical: 2 }}>
          {rows.map((row, index) => (
            <Column key={row.id} style={{ width: "match_parent" }}>
              <ContinueLine colors={colors} row={row} />
              {index < rows.length - 1 ? <Divider color={colors.line} /> : null}
            </Column>
          ))}
        </Inset>
      ) : (
        <Label color={colors.plumT} lineHeight={20} size={14} text="Keine Folge zum Weiterschauen" />
      )}
      {later.length ? (
        <Column style={{ width: "match_parent" }}>
          <Gap height={12} />
          <Label color={colors.plumT} lineHeight={20} size={15} text="Demnächst" weight={600} />
          <Gap height={8} />
          <Inset background={colors.surface} style={{ paddingHorizontal: 12, paddingVertical: 2 }}>
            {later.map((row, index) => (
              <Column key={row.id} style={{ width: "match_parent" }}>
                <UpcomingLine colors={colors} row={row} />
                {index < later.length - 1 ? <Divider color={colors.line} /> : null}
              </Column>
            ))}
          </Inset>
        </Column>
      ) : null}
    </WidgetShell>
  );
}

function CoverColumn({ colors, height, row, width }: { colors: WidgetColors; height: number; row: ContinueRow; width: number }) {
  return (
    <Row style={{ alignItems: "flex-start", flex: 1, height, width: "wrap_content" }}>
      <Photo ratio={POSTER_RATIO} background={colors.surface} colors={colors} height={height} icon="tv" radius={12} url={row.coverUrl} width={width} />
      <Gap width={10} />
      <Grow style={{ height }}>
        {row.isNew ? <Pill background={colors.surface} color={colors.plumT} text="Neu heute" /> : null}
        <Gap height={row.isNew ? 6 : 26} />
        <Label color={colors.plumT} lineHeight={20} size={15} text={row.title} weight={700} />
        <Label color={colors.plumT} lineHeight={18} size={13} text={row.episodeLabel} weight={500} />
        <Grow />
        <Progress background={colors.surface} colors={colors} ratio={row.ratio} />
      </Grow>
    </Row>
  );
}

function TwoCovers({ colors, height, view }: { colors: WidgetColors; height: number; view: WatchlistWidgetView }) {
  const rows = view.continueRows.slice(0, 2);
  return (
    <WidgetShell background={colors.plum} label="Watchlist" link={LINK} padding={14}>
      <Row style={{ alignItems: "flex-start" }}>
        {rows.map((row, index) => (
          <Row key={row.id} style={{ flex: 1, marginLeft: index ? 12 : 0, width: "wrap_content" }}>
            <CoverColumn colors={colors} height={height - 28} row={row} width={76} />
          </Row>
        ))}
      </Row>
    </WidgetShell>
  );
}

function NextBar({ colors, row }: { colors: WidgetColors; row: ContinueRow }) {
  return (
    <WidgetShell background={colors.plum} label="Watchlist" link={LINK} paddingHorizontal={12} style={{ justifyContent: "center" }}>
      <Row>
        <Photo ratio={POSTER_RATIO} background={colors.surface} colors={colors} height={68} icon="tv" radius={8} url={row.coverUrl} width={Math.round(68 / COVER_RATIO)} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.plumT} lineHeight={22} size={16} text={`${row.title}, ${row.episodeLabel}`} weight={600} />
          <Label color={colors.plumT} lineHeight={18} size={13} text={row.isNew ? "Neue Folge heute" : row.progressText} weight={500} />
        </Grow>
        <WatchedButton colors={colors} onCard row={row} />
      </Row>
    </WidgetShell>
  );
}

function NewToday({ colors, row }: { colors: WidgetColors; row: ContinueRow }) {
  return (
    <WidgetShell background={colors.plum} label="Watchlist" link={LINK} paddingHorizontal={14} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.plumT} icon="tv" size={24} />
        <Gap width={10} />
        <Grow>
          <Label color={colors.plumT} lineHeight={16} size={12} text={row.isNew ? "Neu heute" : "Weiter schauen"} weight={600} />
          <Label color={colors.plumT} lineHeight={20} size={15} text={`${row.title} ${row.episodeLabel}`} weight={700} />
        </Grow>
      </Row>
    </WidgetShell>
  );
}

function CoverSquare({ colors, height, row }: { colors: WidgetColors; height: number; row: ContinueRow }) {
  return (
    <WidgetShell background={colors.plum} label="Watchlist" link={LINK} padding={12}>
      <Row style={{ alignItems: "flex-start" }}>
        <Photo ratio={POSTER_RATIO} background={colors.surface} colors={colors} height={height - 24} icon="tv" radius={12} url={row.coverUrl} width={66} />
        <Gap width={10} />
        <Grow style={{ height: height - 24 }}>
          <Label color={colors.plumT} lineHeight={16} size={12} text={row.isNew ? "Neu heute" : "Weiter schauen"} weight={600} />
          <Label color={colors.plumT} lineHeight={20} lines={2} size={15} text={row.title} weight={700} />
          <Label color={colors.plumT} lineHeight={18} size={13} text={row.episodeLabel} weight={500} />
          <Grow />
          <Row style={{ width: "wrap_content" }}>
            <WatchedButton colors={colors} onCard row={row} />
          </Row>
        </Grow>
      </Row>
    </WidgetShell>
  );
}

/** The Watchlist widget: the series to continue with a tick for the next episode, and what comes next. */
export const WatchlistWidget = defineWidget<WatchlistData>({
  fetch: async ({ session }) => {
    const result = await loadSource(watchlistSource(session.userId));
    return { offline: result.offline, updatedAt: result.updatedAt, view: buildWatchlistWidgetView(result.data ?? []) };
  },
  link: LINK,
  queryRoots: ["watchlist"],
  read: ({ session }) => {
    const result = readSource(watchlistSource(session.userId));
    return result.data ? { offline: false, updatedAt: result.updatedAt, view: buildWatchlistWidgetView(result.data) } : null;
  },
  title: "Watchlist",
  view: (data, { colors }, { height, width }) => {
    const size = widgetSize(width, height);
    const [first] = data.view.continueRows;
    if (!first) return size === "4x4" ? <Large colors={colors} data={data} height={height} /> : <Empty colors={colors} />;
    if (size === "4x4") return <Large colors={colors} data={data} height={height} />;
    if (size === "4x2") return <TwoCovers colors={colors} height={height} view={data.view} />;
    if (size === "4x1") return <NextBar colors={colors} row={first} />;
    if (size === "2x2") return <CoverSquare colors={colors} height={height} row={first} />;
    return <NewToday colors={colors} row={first} />;
  }
});
