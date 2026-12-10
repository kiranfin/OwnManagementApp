import { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { tv } from "tailwind-variants";
import { Tokens } from "../../theme/palette";
import { useTokens } from "../../theme/useTokens";
import { IconComponent } from "../ui/icons";
import { Text } from "../ui/Text";

/** Fill of a Heute widget. Every module has its own tag color, the server tile is dark. */
type TodayWidgetTone = "amber" | "blue" | "green" | "ink" | "plum" | "red" | "stone" | "surface" | "teal";

/**
 * "full" spans the row. "half" tiles sit two in a row inside `TodayWidgetGrid`; a half tile without
 * a neighbour (the other one has no data) grows to the full width on its own.
 */
type TodayWidgetSize = "full" | "half";

const widget = tv({
  base: "gap-2.5 rounded-lg px-4 py-4",
  variants: {
    tone: {
      amber: "bg-tag-amber",
      blue: "bg-tag-blue",
      green: "bg-tag-green",
      ink: "bg-ink",
      plum: "bg-tag-plum",
      red: "bg-tag-red",
      stone: "bg-tag-stone",
      surface: "border border-line bg-surface",
      teal: "bg-tag-teal"
    },
    size: {
      full: "w-full",
      half: "min-h-[150px] grow basis-[40%] justify-between"
    }
  }
});

/** Text class in the widget's own color, for titles, meta lines and big values. */
export const todayWidgetText: Record<TodayWidgetTone, string> = {
  amber: "text-tag-amber-text",
  blue: "text-tag-blue-text",
  green: "text-tag-green-text",
  ink: "text-paper",
  plum: "text-tag-plum-text",
  red: "text-tag-red-text",
  stone: "text-tag-stone-text",
  surface: "text-ink-muted",
  teal: "text-tag-teal-text"
};

/** The same colors as plain values, for icons. */
function todayWidgetColor(tone: TodayWidgetTone, tokens: Tokens) {
  const map: Record<TodayWidgetTone, string> = {
    amber: tokens.tagAmberText,
    blue: tokens.tagBlueText,
    green: tokens.tagGreenText,
    ink: tokens.paper,
    plum: tokens.tagPlumText,
    red: tokens.tagRedText,
    stone: tokens.tagStoneText,
    surface: tokens.inkMuted,
    teal: tokens.tagTealText
  };
  return map[tone];
}

type TodayWidgetProps = {
  accessibilityLabel?: string;
  children: ReactNode;
  className?: string;
  /** Makes the whole widget a button that opens its module. Widgets with their own buttons inside leave it out. */
  onPress?: () => void;
  size?: TodayWidgetSize;
  tone: TodayWidgetTone;
};

/** One colored widget on Heute: radius 24, no border (except on surface), padding 16. */
export function TodayWidget({ accessibilityLabel, children, className, onPress, size = "full", tone }: TodayWidgetProps) {
  const classes = widget({ className, size, tone });

  if (onPress) {
    return (
      <Pressable accessibilityLabel={accessibilityLabel} accessibilityRole="button" className={`${classes} active:opacity-80`} onPress={onPress}>
        {children}
      </Pressable>
    );
  }

  return <View className={classes}>{children}</View>;
}

type TodayWidgetHeaderProps = {
  icon?: IconComponent;
  /** Optional content on the right, e.g. an "Alle" link or an opening time. */
  right?: ReactNode;
  title: string;
  tone: TodayWidgetTone;
};

/** Small title line of a widget: icon and label in the widget's color. */
export function TodayWidgetHeader({ icon: Icon, right, title, tone }: TodayWidgetHeaderProps) {
  const tokens = useTokens();

  return (
    <View className="min-h-6 flex-row items-center gap-1.5">
      {Icon ? <Icon color={todayWidgetColor(tone, tokens)} size={16} /> : null}
      <Text className={`min-w-0 flex-1 ${todayWidgetText[tone]}`} numberOfLines={1} variant="labelS">
        {title}
      </Text>
      {right}
    </View>
  );
}

/** "Alle" link on the right of a widget header. Keeps a 44px touch target without growing the header. */
export function TodayWidgetLink({ label, onPress, tone }: { label: string; onPress: () => void; tone: TodayWidgetTone }) {
  return (
    <Pressable accessibilityRole="link" className="-my-2.5 min-h-11 justify-center pl-3 active:opacity-70" onPress={onPress}>
      <Text className={todayWidgetText[tone]} variant="labelS">
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Lays widgets out in rows: full widgets take a row, half widgets pair up. Widgets that render nothing
 * leave no gap, so the layout follows whatever has data today.
 */
export function TodayWidgetGrid({ children }: { children: ReactNode }) {
  return <View className="flex-row flex-wrap gap-4">{children}</View>;
}
