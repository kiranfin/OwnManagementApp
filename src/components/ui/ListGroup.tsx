import { Children, Fragment, isValidElement, ReactNode } from "react";
import { View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { ChevronRight, IconComponent } from "./icons";
import { PRESS_SCALE, PressableScale } from "./PressableScale";
import { TagTone } from "./Tag";
import { Text } from "./Text";

/** Grouped rows on a surface with a hairline edge and hairline dividers (radius 16). */
export function ListGroup({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children).filter(isValidElement);

  return (
    <View className="overflow-hidden rounded-md border border-line bg-surface">
      {rows.map((row, index) => (
        <Fragment key={row.key ?? index}>
          {index > 0 ? <View className="ml-4 h-px bg-line" /> : null}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

type TileProps = {
  icon: IconComponent;
  /** Module identity color. Neutral is the sunken default. */
  tone?: TagTone | "neutral" | "danger" | "night";
  size?: 32 | 36 | 40;
  round?: boolean;
};

/** Square icon tile (radius 12) in a tag color. Used in rows and module tiles. */
export function IconTile({ icon: Icon, round, size = 32, tone = "neutral" }: TileProps) {
  const tokens = useTokens();
  const colors = tileColors(tone, tokens);
  const box = size === 40 ? "size-10" : size === 36 ? "size-9" : "size-8";

  return (
    <View className={`${box} items-center justify-center ${round ? "rounded-full" : "rounded-sm"}`} style={{ backgroundColor: colors.background }}>
      <Icon color={colors.icon} size={size === 40 ? 22 : 18} />
    </View>
  );
}

function tileColors(tone: NonNullable<TileProps["tone"]>, tokens: ReturnType<typeof useTokens>) {
  const map = {
    accent: { background: tokens.accentSoft, icon: tokens.accentText },
    amber: { background: tokens.tagAmber, icon: tokens.tagAmberText },
    blue: { background: tokens.tagBlue, icon: tokens.tagBlueText },
    danger: { background: tokens.dangerSoft, icon: tokens.dangerText },
    green: { background: tokens.tagGreen, icon: tokens.tagGreenText },
    neutral: { background: tokens.surfaceSunken, icon: tokens.inkSoft },
    night: { background: tokens.tagNight, icon: tokens.tagNightText },
    plum: { background: tokens.tagPlum, icon: tokens.tagPlumText },
    red: { background: tokens.tagRed, icon: tokens.tagRedText },
    stone: { background: tokens.tagStone, icon: tokens.tagStoneText },
    teal: { background: tokens.tagTeal, icon: tokens.tagTealText }
  };
  return map[tone];
}

type ListRowProps = {
  /** Show a chevron on the right, for rows that open something. */
  chevron?: boolean;
  /** Danger text and tile, e.g. "Abmelden". */
  destructive?: boolean;
  /** Dims the row, e.g. while the whole feature is switched off. */
  dimmed?: boolean;
  icon?: IconComponent;
  iconTone?: TileProps["tone"];
  /** Free content in front of the title (an avatar). Replaces the icon tile. */
  leading?: ReactNode;
  onPress?: () => void;
  /** Free content on the right (Switch, swatches, pills). */
  right?: ReactNode;
  subtitle?: string;
  title: string;
  /** Muted value text on the right, before the chevron. */
  value?: string;
};

/** One row of a ListGroup: optional tile, title with subtitle, value, custom content and chevron. Min height 56. */
export function ListRow({ chevron, destructive, dimmed, icon, iconTone, leading, onPress, right, subtitle, title, value }: ListRowProps) {
  const tokens = useTokens();
  const content = (
    <>
      {leading ?? (icon ? <IconTile icon={icon} tone={destructive ? "danger" : iconTone} /> : null)}
      <View className="min-w-0 flex-1 gap-0.5">
        <Text numberOfLines={1} tone={destructive ? "danger" : "ink"} variant="body">
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={2} tone="muted" variant="bodyS">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text tone="muted" variant="body">
          {value}
        </Text>
      ) : null}
      {right}
      {chevron ? <ChevronRight color={tokens.inkFaint} size={20} /> : null}
    </>
  );
  const classes = `min-h-14 flex-row items-center gap-3 px-4 py-3 ${dimmed ? "opacity-40" : ""}`;

  if (onPress) {
    return (
      <PressableScale accessibilityRole="button" className={classes} onPress={onPress} pressedScale={PRESS_SCALE.row}>
        {content}
      </PressableScale>
    );
  }

  return <View className={classes}>{content}</View>;
}
