import { CLICK_ACTIONS } from "./clickActions";
import { fitRows, widgetSize } from "./layout";
import { appLink } from "./links";
import { buildNotesView, NoteCard, NoteCheck, NotesWidgetView } from "./models/notes";
import { Column, Divider, Gap, Grow, Icon, Pill, Row, RoundButton } from "./parts/blocks";
import { SquareCheck } from "./parts/checks";
import { Label } from "./parts/Label";
import { pillColors } from "./parts/tones";
import { StatusLine, WidgetShell } from "./parts/WidgetShell";
import { loadSource, notesSource, readSource } from "./sources";
import { WidgetColors } from "./theme";
import { defineWidget } from "./types";

type NotizenData = { offline: boolean; updatedAt: number | null; view: NotesWidgetView };

const LINK = "notizen";
const CREATE_LINK = "notizen/neu";

function TagPills({ card, colors, max }: { card: NoteCard; colors: WidgetColors; max: number }) {
  return (
    <Row style={{ width: "wrap_content" }}>
      {card.tags.slice(0, max).map((tag, index) => {
        const { background, color } = pillColors(colors, tag.tone);
        return (
          <Row key={tag.name} style={{ marginLeft: index ? 6 : 0, width: "wrap_content" }}>
            <Pill background={background} color={color} text={tag.name} />
          </Row>
        );
      })}
    </Row>
  );
}

function CheckLine({ check, colors, height, noteId, size }: { check: NoteCheck; colors: WidgetColors; height: number; noteId: string; size: number }) {
  return (
    <Row style={{ height }}>
      <SquareCheck action={CLICK_ACTIONS.tickNoteItem} actionData={{ id: noteId, line: check.lineIndex }} borderColor={colors.strong} checked={check.checked} fillColor={colors.strong} height={height} label={`${check.text} abhaken`} />
      <Grow>
        <Label color={check.checked ? colors.faint : colors.ink} lineHeight={22} size={size} text={check.text} />
      </Grow>
    </Row>
  );
}

function Empty({ colors }: { colors: WidgetColors }) {
  return (
    <WidgetShell background={colors.surface} label="Notizen" link={LINK} padding={16} style={{ justifyContent: "center" }}>
      <Row>
        <Icon color={colors.muted} icon="pin" size={24} />
        <Gap width={12} />
        <Grow>
          <Label color={colors.ink} lineHeight={20} size={15} text="Keine angehefteten Notizen" weight={600} />
          <Label color={colors.muted} lineHeight={18} size={13} text="In der App anheften" />
        </Grow>
      </Row>
    </WidgetShell>
  );
}

const CHECK_ROW = 34;

/** Height the 4x4 needs besides the checklist: padding, header, title with tags, gaps and the footer. */
const LARGE_OVERHEAD = 176;

type LargeProps = { colors: WidgetColors; data: NotizenData; focus: NonNullable<NotesWidgetView["focus"]>; height: number; total: number };

function Large({ colors, data, focus, height, total }: LargeProps) {
  const { card, position } = focus;
  const room = height - LARGE_OVERHEAD;
  const count = fitRows(room, CHECK_ROW);
  const checks = card.checks.slice(0, count);
  const hidden = card.checks.length - checks.length;
  return (
    <WidgetShell background={colors.surface} label="Notizen" link={LINK} paddingHorizontal={18} paddingVertical={16}>
      <Row style={{ height: 44 }}>
        <Icon color={colors.muted} icon="pin" size={16} />
        <Gap width={8} />
        <Grow>
          {data.offline ? <StatusLine color={colors.muted} updatedAt={data.updatedAt} /> : <Label color={colors.muted} lineHeight={18} size={13} text={`Angeheftet, ${position} von ${total}`} weight={600} />}
        </Grow>
        <RoundButton background={colors.accSoft} color={colors.accT} icon="plus" label="Notiz anlegen" uri={appLink(CREATE_LINK)} />
      </Row>
      <Gap height={10} />
      <Label color={colors.ink} lineHeight={26} size={20} text={card.title} weight={700} />
      {card.tags.length ? (
        <Column style={{ width: "match_parent" }}>
          <Gap height={6} />
          <TagPills card={card} colors={colors} max={3} />
        </Column>
      ) : null}
      <Gap height={10} />
      {card.checks.length ? (
        <Column style={{ width: "match_parent" }}>
          {checks.map((check) => (
            <CheckLine check={check} colors={colors} height={CHECK_ROW} key={check.lineIndex} noteId={card.id} size={16} />
          ))}
          {hidden > 0 ? <Label color={colors.muted} lineHeight={18} size={13} text={`und ${hidden} weitere`} /> : null}
        </Column>
      ) : (
        <Label color={colors.soft} lineHeight={22} lines={Math.max(1, fitRows(room, 22))} size={15} text={card.preview} />
      )}
      <Grow />
      <Label color={colors.muted} lineHeight={16} size={12} text={card.footer} />
    </WidgetShell>
  );
}

function QuickBar({ colors, view }: { colors: WidgetColors; view: NotesWidgetView }) {
  return (
    <WidgetShell background={colors.surface} label="Notizen" link={LINK} paddingHorizontal={12} style={{ justifyContent: "center" }}>
      <Row>
        <Row clickAction="OPEN_URI" clickActionData={{ uri: appLink(CREATE_LINK) }} label="Neue Notiz" style={{ backgroundColor: colors.sunken, borderRadius: 24, flex: 1, height: 48, paddingHorizontal: 16, width: "wrap_content" }}>
          <Label color={colors.muted} lineHeight={20} size={15} text="Neue Notiz" />
        </Row>
        <Gap width={10} />
        <Row clickAction="OPEN_URI" clickActionData={{ uri: appLink(LINK) }} label="Angeheftete Notizen öffnen" style={{ backgroundColor: colors.accSoft, borderRadius: 22, height: 44, paddingHorizontal: 14, width: "wrap_content" }}>
          <Icon color={colors.accT} icon="pin" size={18} />
          <Gap width={6} />
          <Label color={colors.accT} lineHeight={18} size={14} text={String(view.pinned.length)} weight={600} />
        </Row>
      </Row>
    </WidgetShell>
  );
}

function NoteColumn({ card, colors, lines }: { card: NoteCard; colors: WidgetColors; lines: number }) {
  return (
    <Column style={{ flex: 1, height: "match_parent", width: "wrap_content" }}>
      <Label color={colors.ink} lineHeight={20} size={15} text={card.title} weight={700} />
      <Gap height={4} />
      <Label color={colors.soft} lineHeight={18} lines={lines} size={13} text={card.preview} />
      <Grow />
      {card.tags.length ? <TagPills card={card} colors={colors} max={1} /> : null}
    </Column>
  );
}

/** The thin line between two notes side by side, with the space on both sides. */
function SideDivider({ colors }: { colors: WidgetColors }) {
  return (
    <Row style={{ alignItems: "flex-start", height: "match_parent", width: "wrap_content" }}>
      <Gap width={8} />
      <Column style={{ backgroundColor: colors.line, height: "match_parent", width: 1 }} />
      <Gap width={8} />
    </Row>
  );
}

function TwoNotes({ colors, view }: { colors: WidgetColors; view: NotesWidgetView }) {
  const cards = view.pinned.slice(0, 2);
  return (
    <WidgetShell background={colors.surface} label="Notizen" link={LINK} paddingHorizontal={16} paddingVertical={14}>
      <Row style={{ alignItems: "flex-start", flex: 1 }}>
        {cards.map((card, index) => (
          <Row key={card.id} style={{ alignItems: "flex-start", flex: 1, height: "match_parent", width: "wrap_content" }}>
            {index ? <SideDivider colors={colors} /> : null}
            <NoteColumn card={card} colors={colors} lines={5} />
          </Row>
        ))}
      </Row>
    </WidgetShell>
  );
}

function OneNote({ card, colors }: { card: NoteCard; colors: WidgetColors }) {
  return (
    <WidgetShell background={colors.surface} label="Notizen" link={LINK} paddingHorizontal={16} paddingVertical={12} style={{ justifyContent: "center" }}>
      <Label color={colors.ink} lineHeight={20} size={15} text={card.title} weight={700} />
      <Label color={colors.soft} lineHeight={18} lines={2} size={13} text={card.preview} />
    </WidgetShell>
  );
}

const SQUARE_CHECK = 32;

function ChecklistSquare({ card, colors, height }: { card: NoteCard; colors: WidgetColors; height: number }) {
  const count = fitRows(height - 28 - 24 - 20, SQUARE_CHECK);
  const checks = card.checks.slice(0, count);
  const hidden = card.checks.length - checks.length;
  return (
    <WidgetShell background={colors.surface} label="Notizen" link={LINK} padding={14}>
      <Label color={colors.ink} lineHeight={20} size={15} text={card.title} weight={700} />
      <Gap height={4} />
      {checks.map((check) => (
        <CheckLine check={check} colors={colors} height={SQUARE_CHECK} key={check.lineIndex} noteId={card.id} size={14} />
      ))}
      {hidden > 0 ? <Label color={colors.muted} lineHeight={16} size={12} text={`und ${hidden} weitere`} /> : null}
    </WidgetShell>
  );
}

/** The Notizen widget: pinned notes, one of them with a checklist you can tick. */
export const NotizenWidget = defineWidget<NotizenData>({
  fetch: async ({ now, session }) => {
    const result = await loadSource(notesSource(session.userId));
    return { offline: result.offline, updatedAt: result.updatedAt, view: buildNotesView(result.data ?? [], now) };
  },
  link: LINK,
  queryRoots: ["notes"],
  read: ({ now, session }) => {
    const result = readSource(notesSource(session.userId));
    return result.data ? { offline: false, updatedAt: result.updatedAt, view: buildNotesView(result.data, now) } : null;
  },
  title: "Notizen",
  view: (data, { colors }, { height, width }) => {
    const size = widgetSize(width, height);
    const { view } = data;
    if (size === "4x1") return <QuickBar colors={colors} view={view} />;
    if (!view.focus) return <Empty colors={colors} />;
    if (size === "4x4") return <Large colors={colors} data={data} focus={view.focus} height={height} total={view.pinned.length} />;
    if (size === "4x2") return <TwoNotes colors={colors} view={view} />;
    if (size === "2x2" && view.focus.card.checks.length) return <ChecklistSquare card={view.focus.card} colors={colors} height={height} />;
    return <OneNote card={view.focus.card} colors={colors} />;
  }
});
