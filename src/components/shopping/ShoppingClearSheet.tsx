import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography } from "../../theme/tokens";
import { ShoppingList } from "../../types";
import { BottomSheet } from "../ui/BottomSheet";
import { Trash2 } from "../ui/icons";
import { PrimaryButton } from "../ui/PrimaryButton";

type ShoppingClearSheetProps = {
  /** The market to clear, null closes the sheet. */
  list: ShoppingList | null;
  onClear: (list: ShoppingList, onlyChecked: boolean) => void;
  onClose: () => void;
};

/** Asks before a market is emptied. Offers to delete only the checked items as well. */
export function ShoppingClearSheet({ list, onClear, onClose }: ShoppingClearSheetProps) {
  const colors = useThemeColors();
  // Keeps the last market while the sheet slides out.
  const [shown, setShown] = useState<ShoppingList | null>(list);

  useEffect(() => {
    if (list) setShown(list);
  }, [list]);

  const total = shown?.items.length ?? 0;
  const done = shown?.items.filter((item) => item.checked).length ?? 0;

  return (
    <BottomSheet onClose={onClose} visible={Boolean(list)}>
      {shown ? (
        <View style={styles.content}>
          <View style={styles.head}>
            <View style={[styles.badge, { backgroundColor: colors.dangerSoft }]}>
              <Trash2 color={colors.dangerText} size={24} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>{`${shown.name} leeren?`}</Text>
            <Text style={[styles.text, { color: colors.textSoft }]}>
              {`Alle ${total} Einträge bei ${shown.name} werden gelöscht, auch die erledigten.`}
            </Text>
          </View>

          <View style={styles.actions}>
            <PrimaryButton onPress={() => onClear(shown, false)} variant="danger">
              {`Alles löschen (${total})`}
            </PrimaryButton>
            {done > 0 ? (
              <PrimaryButton onPress={() => onClear(shown, true)} variant="secondary">
                {`Nur erledigte löschen (${done})`}
              </PrimaryButton>
            ) : null}
            <Pressable accessibilityRole="button" onPress={onClose} style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
              <Text style={[styles.cancelText, { color: colors.textSoft }]}>Abbrechen</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: spacing.sm
  },
  badge: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 56,
    justifyContent: "center",
    marginBottom: spacing.xs,
    width: 56
  },
  cancel: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "600"
  },
  content: {
    gap: spacing.xl,
    paddingBottom: 28,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm
  },
  head: {
    alignItems: "center",
    gap: spacing.sm
  },
  pressed: {
    opacity: 0.6
  },
  text: {
    ...typography.body,
    lineHeight: 21,
    maxWidth: 300,
    textAlign: "center"
  },
  title: {
    ...typography.title,
    textAlign: "center"
  }
});
