import { FlexWidget, HexColor } from "react-native-android-widget";
import type { FlexWidgetStyle } from "react-native-android-widget";
import { appLink } from "../links";
import { WIDGET_RADIUS, WidgetColors } from "../theme";
import { Label } from "./Label";
import { Column } from "./blocks";
import { cleanStyle } from "./style";

type WidgetShellProps = {
  background: HexColor;
  children?: React.ReactNode;
  /** Name for screen readers, e.g. "Todos". */
  label: string;
  /** Path of the screen a tap on the widget opens, e.g. "todos". */
  link: string;
  padding?: number;
  paddingLeft?: number;
  paddingRight?: number;
  paddingHorizontal?: number;
  paddingVertical?: number;
  style?: FlexWidgetStyle;
};

/** The card every widget sits in: rounded, filled, and a tap anywhere opens the module. */
export function WidgetShell({ background, children, label, link, padding, paddingHorizontal, paddingLeft, paddingRight, paddingVertical, style }: WidgetShellProps) {
  return (
    <FlexWidget
      accessibilityLabel={label}
      clickAction="OPEN_URI"
      clickActionData={{ uri: appLink(link) }}
      style={cleanStyle({
        backgroundColor: background,
        borderRadius: WIDGET_RADIUS,
        flexDirection: "column",
        height: "match_parent",
        overflow: "hidden",
        padding,
        paddingHorizontal,
        paddingLeft,
        paddingRight,
        paddingVertical,
        width: "match_parent",
        ...style
      })}
    >
      {children}
    </FlexWidget>
  );
}

/** Shown while nobody is signed in: the widget never keeps data of an old session. A tap opens the app. */
export function SignedOutWidget({ colors }: { colors: WidgetColors }) {
  return (
    <WidgetShell background={colors.surface} label="Melde dich in der App an" link="heute" padding={16} style={{ justifyContent: "center" }}>
      <Column>
        <Label color={colors.ink} lineHeight={20} lines={2} size={15} text="Melde dich in der App an" weight={600} />
        <Label color={colors.muted} lineHeight={18} lines={2} size={13} text="Tippen öffnet OwnManagement" />
      </Column>
    </WidgetShell>
  );
}

/** Small line for data that could not be refreshed: "Stand 08:02". */
export function StatusLine({ color, updatedAt }: { color: HexColor; updatedAt: number | null }) {
  const time = updatedAt ? new Date(updatedAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : null;
  return <Label color={color} lineHeight={16} size={11} text={time ? `Stand ${time}` : "Keine Verbindung"} weight={500} />;
}

/**
 * Drawn the moment a widget is added, before any data is there. Without it the widget stays transparent until the
 * first request has finished.
 */
export function LoadingWidget({ colors, link, title }: { colors: WidgetColors; link: string; title: string }) {
  return (
    <WidgetShell background={colors.surface} label={title} link={link} padding={16} style={{ justifyContent: "center" }}>
      <Column>
        <Label color={colors.ink} lineHeight={20} size={15} text={title} weight={600} />
        <Label color={colors.muted} lineHeight={18} size={13} text="Wird geladen" />
      </Column>
    </WidgetShell>
  );
}
