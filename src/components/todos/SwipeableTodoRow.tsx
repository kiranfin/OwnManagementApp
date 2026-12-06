import { ReactNode, useRef } from "react";
import { Animated, Pressable, StyleProp, View, ViewStyle } from "react-native";
import Swipeable from "react-native-gesture-handler/Swipeable";
import { useTokens } from "../../theme/useTokens";
import { ArrowRight, Check, RotateCcw, Trash2 } from "../ui/icons";
import { Text } from "../ui/Text";

const ACTION_WIDTH = 84;

type SwipeableTodoRowProps = {
  children: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  /** Read-only rows (device calendar entries) do not swipe at all. */
  disabled?: boolean;
  /** Swipe right. */
  onComplete: () => void;
  /** Swipe left: "Löschen". */
  onDelete?: () => void;
  /** Swipe left: "Morgen". */
  onTomorrow?: () => void;
  /** Done rows swipe right to reopen instead of complete. */
  reopen?: boolean;
};

/** Row wrapper: swipe right to complete, swipe left to reveal "Morgen" and "Löschen". */
export function SwipeableTodoRow({ children, containerStyle, disabled = false, onComplete, onDelete, onTomorrow, reopen = false }: SwipeableTodoRowProps) {
  const tokens = useTokens();
  const swipeable = useRef<Swipeable>(null);
  if (disabled) return <View style={containerStyle}>{children}</View>;

  const rightActions = [
    onTomorrow ? { fill: tokens.warning, content: tokens.onWarning, Icon: ArrowRight, key: "tomorrow", label: "Morgen", onPress: onTomorrow } : null,
    onDelete ? { fill: tokens.danger, content: tokens.onDanger, Icon: Trash2, key: "delete", label: "Löschen", onPress: onDelete } : null
  ].filter((action): action is NonNullable<typeof action> => action !== null);

  const LeftIcon = reopen ? RotateCcw : Check;
  const leftFill = reopen ? tokens.warning : tokens.success;
  const leftContent = reopen ? tokens.onWarning : tokens.onSuccess;

  return (
    <Swipeable
      containerStyle={containerStyle}
      friction={1.6}
      leftThreshold={72}
      onSwipeableLeftOpen={() => {
        swipeable.current?.close();
        onComplete();
      }}
      overshootRight={false}
      ref={swipeable}
      renderLeftActions={(_progress, dragX) => {
        const scale = dragX.interpolate({ extrapolate: "clamp", inputRange: [0, 72], outputRange: [0.6, 1] });
        return (
          <View className="flex-1 justify-center pl-5" style={{ backgroundColor: leftFill }}>
            <Animated.View className="flex-row items-center gap-1.5" style={{ transform: [{ scale }] }}>
              <LeftIcon color={leftContent} size={18} strokeWidth={2.6} />
              <Text style={{ color: leftContent }} variant="labelS">
                {reopen ? "Öffnen" : "Erledigt"}
              </Text>
            </Animated.View>
          </View>
        );
      }}
      renderRightActions={
        rightActions.length
          ? () => (
              <View className="flex-row" style={{ width: ACTION_WIDTH * rightActions.length }}>
                {rightActions.map(({ content, fill, Icon, key, label, onPress }) => (
                  <Pressable
                    accessibilityRole="button"
                    className="flex-1 items-center justify-center gap-1"
                    key={key}
                    onPress={() => {
                      swipeable.current?.close();
                      onPress();
                    }}
                    style={{ backgroundColor: fill }}
                  >
                    <Icon color={content} size={17} strokeWidth={2.2} />
                    <Text style={{ color: content }} variant="caption">
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )
          : undefined
      }
      rightThreshold={40}
    >
      {children}
    </Swipeable>
  );
}
