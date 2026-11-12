import { ReactNode, useRef } from "react";
import { Animated, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import Swipeable from "react-native-gesture-handler/Swipeable";
import { ArrowRight, Check, RotateCcw, Trash2 } from "../ui/icons";

const DONE_COLOR = "#047857";
const TOMORROW_COLOR = "#C2410C";
const DELETE_COLOR = "#DC2626";
const ACTION_WIDTH = 84;

type SwipeableTodoRowProps = {
  children: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  /** Read-only rows (device calendar entries) do not swipe at all. */
  disabled?: boolean;
  /** Swipe right. */
  onComplete: () => void;
  /** Swipe left → "Löschen". */
  onDelete?: () => void;
  /** Swipe left → "Morgen". */
  onTomorrow?: () => void;
  /** Done rows swipe right to reopen instead of complete. */
  reopen?: boolean;
};

/** Row wrapper: swipe right to complete, swipe left to reveal "Morgen" and "Löschen". */
export function SwipeableTodoRow({ children, containerStyle, disabled = false, onComplete, onDelete, onTomorrow, reopen = false }: SwipeableTodoRowProps) {
  const swipeable = useRef<Swipeable>(null);
  if (disabled) return <View style={containerStyle}>{children}</View>;

  const rightActions = [
    onTomorrow ? { color: TOMORROW_COLOR, Icon: ArrowRight, key: "tomorrow", label: "Morgen", onPress: onTomorrow } : null,
    onDelete ? { color: DELETE_COLOR, Icon: Trash2, key: "delete", label: "Löschen", onPress: onDelete } : null
  ].filter((action): action is NonNullable<typeof action> => action !== null);

  const LeftIcon = reopen ? RotateCcw : Check;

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
          <View style={[styles.leftAction, { backgroundColor: reopen ? TOMORROW_COLOR : DONE_COLOR }]}>
            <Animated.View style={[styles.actionContent, { transform: [{ scale }] }]}>
              <LeftIcon color="#FFFFFF" size={18} strokeWidth={2.6} />
              <Text style={styles.actionText}>{reopen ? "Öffnen" : "Erledigt"}</Text>
            </Animated.View>
          </View>
        );
      }}
      renderRightActions={
        rightActions.length
          ? () => (
              <View style={[styles.rightActions, { width: ACTION_WIDTH * rightActions.length }]}>
                {rightActions.map(({ color, Icon, key, label, onPress }) => (
                  <Pressable
                    accessibilityRole="button"
                    key={key}
                    onPress={() => {
                      swipeable.current?.close();
                      onPress();
                    }}
                    style={[styles.rightAction, { backgroundColor: color }]}
                  >
                    <Icon color="#FFFFFF" size={17} strokeWidth={2.2} />
                    <Text style={styles.actionSmallText}>{label}</Text>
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

const styles = StyleSheet.create({
  actionContent: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6
  },
  actionSmallText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800"
  },
  actionText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800"
  },
  leftAction: {
    flex: 1,
    justifyContent: "center",
    paddingLeft: 20
  },
  rightAction: {
    alignItems: "center",
    flex: 1,
    gap: 3,
    justifyContent: "center"
  },
  rightActions: {
    flexDirection: "row"
  }
});
