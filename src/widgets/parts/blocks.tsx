import { FlexWidget, HexColor, SvgWidget } from "react-native-android-widget";
import type { FlexWidgetStyle } from "react-native-android-widget";
import { iconSvg, WidgetIcon } from "../icons";
import { Label } from "./Label";
import { cleanStyle } from "./style";

type BlockProps = {
  children?: React.ReactNode;
  clickAction?: string;
  clickActionData?: Record<string, unknown>;
  label?: string;
  style?: FlexWidgetStyle;
};

/** A horizontal group, children centered on the cross axis like `flex items-center`. */
export function Row({ children, style, ...click }: BlockProps) {
  return (
    <FlexWidget style={cleanStyle({ alignItems: "center", flexDirection: "row", width: "match_parent", ...style })} accessibilityLabel={click.label} clickAction={click.clickAction} clickActionData={click.clickActionData}>
      {children}
    </FlexWidget>
  );
}

/** A vertical group. */
export function Column({ children, style, ...click }: BlockProps) {
  return (
    <FlexWidget style={cleanStyle({ flexDirection: "column", ...style })} accessibilityLabel={click.label} clickAction={click.clickAction} clickActionData={click.clickActionData}>
      {children}
    </FlexWidget>
  );
}

/** Takes the space that is left in its row or column, like `flex: 1`. */
export function Grow({ children, style }: { children?: React.ReactNode; style?: FlexWidgetStyle }) {
  return <FlexWidget style={cleanStyle({ flex: 1, ...style })}>{children}</FlexWidget>;
}

/** Empty space of a fixed size. */
export function Gap({ height, width }: { height?: number; width?: number }) {
  return <FlexWidget style={{ height: height ?? 1, width: width ?? 1 }} />;
}

/** One pixel line across the parent, between rows. */
export function Divider({ color }: { color: HexColor }) {
  return <FlexWidget style={{ backgroundColor: color, height: 1, width: "match_parent" }} />;
}

/** A tinted rounded box, the cards inside a widget. */
export function Inset({ background, children, radius = 16, style }: { background: HexColor; children?: React.ReactNode; radius?: number; style?: FlexWidgetStyle }) {
  return <FlexWidget style={cleanStyle({ backgroundColor: background, borderRadius: radius, width: "match_parent", ...style })}>{children}</FlexWidget>;
}

/** A line or tag chip: full radius, 12sp semibold, as the `pill` of the canvas. */
export function Pill({ background, color, size = 12, text }: { background: HexColor; color: HexColor; size?: number; text: string }) {
  return (
    <FlexWidget style={{ backgroundColor: background, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Label color={color} lineHeight={size + 4} size={size} text={text} weight={600} />
    </FlexWidget>
  );
}

/** A lucide icon in one color. */
export function Icon({ color, icon, size, strokeWidth }: { color: HexColor; icon: WidgetIcon; size: number; strokeWidth?: number }) {
  return <SvgWidget svg={iconSvg(icon, color, size, strokeWidth)} style={{ height: size, width: size }} />;
}

/** The round 44dp button of the canvas (plus, refresh) with its icon. */
export function RoundButton({ action, background, color, icon, label, uri }: { action?: string; background: HexColor; color: HexColor; icon: WidgetIcon; label: string; uri?: string }) {
  return (
    <FlexWidget
      accessibilityLabel={label}
      clickAction={uri ? "OPEN_URI" : action}
      clickActionData={uri ? { uri } : undefined}
      style={{ alignItems: "center", backgroundColor: background, borderRadius: 22, height: 44, justifyContent: "center", width: 44 }}
    >
      <Icon color={color} icon={icon} size={20} />
    </FlexWidget>
  );
}
