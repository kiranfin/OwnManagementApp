import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useCanteenLocations } from "../../hooks/useCanteen";
import { useCanteenSettingsStore } from "../../store/canteen.store";
import { useThemeColors } from "../../store/theme.store";
import { radius, spacing, typography, overlay } from "../../theme/tokens";
import { CanteenPriceGroup } from "../../types";
import { PRICE_GROUP_LABELS } from "../../utils/canteen";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Check } from "../ui/icons";
import { SectionTitle } from "../ui/Typography";
import { fonts } from "../../theme/fonts";

const PRICE_GROUPS: CanteenPriceGroup[] = ["students", "employees", "guests"];

/** Pick the Mensa and the price group. Both are remembered and also used by the card on Heute. */
export function CanteenLocationSheet({ onClose, visible }: { onClose: () => void; visible: boolean }) {
  const colors = useThemeColors();
  const locations = useCanteenLocations();
  const locationId = useCanteenSettingsStore((state) => state.locationId);
  const priceGroup = useCanteenSettingsStore((state) => state.priceGroup);
  const setLocationId = useCanteenSettingsStore((state) => state.setLocationId);
  const setPriceGroup = useCanteenSettingsStore((state) => state.setPriceGroup);

  return (
    <BottomSheet onClose={onClose} title="Mensa und Preise" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.meta, { color: colors.muted }]}>Wird gemerkt, auch für die Karte auf Heute.</Text>

        <View style={styles.block}>
          <SectionTitle>Preisgruppe</SectionTitle>
          <View accessibilityRole="radiogroup" style={[styles.segment, { backgroundColor: colors.input }]}>
            {PRICE_GROUPS.map((group) => {
              const active = group === priceGroup;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  key={group}
                  onPress={() => setPriceGroup(group)}
                  style={[styles.segmentItem, active && [styles.segmentActive, { backgroundColor: colors.card }]]}
                >
                  <Text numberOfLines={1} style={[styles.segmentText, { color: active ? colors.text : colors.muted }]}>
                    {PRICE_GROUP_LABELS[group]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.block}>
          <SectionTitle>Mensa</SectionTitle>
          {locations.isLoading ? (
            <ActivityIndicator color={colors.accentText} style={styles.loader} />
          ) : locations.isError ? (
            <Text style={[styles.meta, { color: colors.dangerText }]}>{locations.error.message}</Text>
          ) : (
            <View accessibilityRole="radiogroup" style={[styles.list, { backgroundColor: colors.input }]}>
              {(locations.data ?? []).map((location, index) => {
                const active = location.id === locationId;
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    key={location.id}
                    onPress={() => {
                      setLocationId(location.id);
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.row,
                      index > 0 && { borderColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
                      pressed && styles.pressed
                    ]}
                  >
                    <Text style={[styles.rowText, { color: colors.text, fontFamily: active ? fonts.semibold : fonts.medium }]}>{location.name}</Text>
                    <View
                      style={[
                        styles.radio,
                        active ? { backgroundColor: colors.primary, borderWidth: 0 } : { borderColor: colors.muted }
                      ]}
                    >
                      {active ? <Check color={colors.onAccent} size={13} strokeWidth={3} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.sm
  },
  content: {
    gap: 18,
    paddingBottom: 32,
    paddingHorizontal: spacing.xl
  },
  list: {
    borderRadius: radius.md,
    paddingHorizontal: 14
  },
  loader: {
    paddingVertical: spacing.xl
  },
  meta: {
    ...typography.meta,
    marginTop: -spacing.sm
  },
  pressed: {
    opacity: 0.6
  },
  radio: {
    alignItems: "center",
    borderRadius: radius.full,
    borderWidth: 2,
    height: 22,
    justifyContent: "center",
    width: 22
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 48
  },
  rowText: {
    flex: 1,
    fontSize: 15
  },
  segment: {
    borderRadius: 14,
    flexDirection: "row",
    gap: 4,
    padding: 4
  },
  segmentActive: {
    shadowColor: overlay.shadow,
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 3
  },
  segmentItem: {
    alignItems: "center",
    borderRadius: 11,
    flex: 1,
    height: 40,
    justifyContent: "center"
  },
  segmentText: {
    fontSize: 13,
    fontFamily: fonts.semibold
  }
});
