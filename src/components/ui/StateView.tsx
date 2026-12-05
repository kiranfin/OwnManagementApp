import { ActivityIndicator, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { useTokens } from "../../theme/useTokens";
import { Button } from "./Button";
import { AlertCircle, LucideIcon } from "./icons";
import { Text } from "./Text";

type StateViewProps = {
  /** Label of the one action button (empty: create, error: retry). Needs `onAction`. */
  actionLabel?: string;
  /** Icon in the dot grid tile of the empty state. */
  icon?: LucideIcon;
  message?: string;
  onAction?: () => void;
  /** Without a title only the spinner is shown (app start). */
  title?: string;
  type?: "empty" | "error" | "loading";
};

const GRID_STEP = 12;
const GRID_SIZE = 8;

/**
 * Loading, error and empty state in one look.
 * Loading and error replace the whole screen, so they sit inside the safe area (camera cutout,
 * status bar) and are centered. Empty is shown inline inside a Screen: a dot grid tile with
 * icon, title, text and at most one action.
 */
export function StateView({ actionLabel, icon, message, onAction, title, type = "empty" }: StateViewProps) {
  const tokens = useTokens();
  const action = actionLabel && onAction ? <Button onPress={onAction} size="sm" variant="secondary">{actionLabel}</Button> : null;

  const content = (
    <View className="max-w-xs items-center gap-2 px-6">
      {type === "loading" ? (
        <View className="mb-1 size-16 items-center justify-center rounded-full bg-accent-soft">
          <ActivityIndicator color={tokens.accentText} size="large" />
        </View>
      ) : null}
      {type === "error" ? (
        <View className="mb-1 size-14 items-center justify-center rounded-full bg-danger-soft">
          <AlertCircle color={tokens.dangerText} size={28} />
        </View>
      ) : null}
      {type === "empty" ? <DotGridTile icon={icon} /> : null}
      {title ? (
        <Text className="text-center" variant="h5">
          {title}
        </Text>
      ) : null}
      {message ? (
        <Text className="text-center" tone="muted" variant="body">
          {message}
        </Text>
      ) : null}
      {action ? <View className="mt-1">{action}</View> : null}
    </View>
  );

  if (type === "empty") {
    return <View className="items-center px-6 py-8">{content}</View>;
  }

  return (
    <SafeAreaView accessibilityLiveRegion="polite" className="flex-1 items-center justify-center bg-paper">
      {content}
    </SafeAreaView>
  );
}

function DotGridTile({ icon: Icon }: { icon?: LucideIcon }) {
  const tokens = useTokens();
  const dots = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, index) => ({
    x: GRID_STEP / 2 + (index % GRID_SIZE) * GRID_STEP,
    y: GRID_STEP / 2 + Math.floor(index / GRID_SIZE) * GRID_STEP
  }));

  return (
    <View className="mb-2 size-24 items-center justify-center overflow-hidden rounded-md border border-line bg-surface">
      <Svg height={GRID_STEP * GRID_SIZE} style={{ position: "absolute" }} width={GRID_STEP * GRID_SIZE}>
        {dots.map((dot) => (
          <Circle cx={dot.x} cy={dot.y} fill={tokens.dot} key={`${dot.x}-${dot.y}`} r={1.3} />
        ))}
      </Svg>
      {Icon ? <Icon color={tokens.inkMuted} size={28} /> : null}
    </View>
  );
}
