import { Pressable, View } from "react-native";
import { useCanteenLocations } from "../../hooks/useCanteen";
import { useCanteenSettingsStore } from "../../store/canteen.store";
import { useTokens } from "../../theme/useTokens";
import { CanteenPriceGroup } from "../../types";
import { PRICE_GROUP_LABELS } from "../../utils/canteen";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Check } from "../ui/icons";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";
import { SectionTitle } from "../ui/Typography";
import { LoadingIndicator } from "../ui/LoadingIndicator";

const PRICE_GROUPS: CanteenPriceGroup[] = ["students", "employees", "guests"];

/** Pick the Mensa and the price group. Both are remembered and also used by the card on Heute. */
export function CanteenLocationSheet({ onClose, visible }: { onClose: () => void; visible: boolean }) {
  const tokens = useTokens();
  const locations = useCanteenLocations();
  const locationId = useCanteenSettingsStore((state) => state.locationId);
  const priceGroup = useCanteenSettingsStore((state) => state.priceGroup);
  const setLocationId = useCanteenSettingsStore((state) => state.setLocationId);
  const setPriceGroup = useCanteenSettingsStore((state) => state.setPriceGroup);

  return (
    <BottomSheet onClose={onClose} title="Mensa und Preise" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 32, paddingHorizontal: 20 }}>
        <Text tone="muted" variant="bodyS">
          Wird gemerkt, auch für die Karte auf Heute.
        </Text>

        <View className="gap-2">
          <SectionTitle>Preisgruppe</SectionTitle>
          <Segmented
            onChange={setPriceGroup}
            options={PRICE_GROUPS.map((group) => ({ label: PRICE_GROUP_LABELS[group], value: group }))}
            value={priceGroup}
          />
        </View>

        <View className="gap-2">
          <SectionTitle>Mensa</SectionTitle>
          {locations.isLoading ? (
            <View className="items-center py-5"><LoadingIndicator /></View>
          ) : locations.isError ? (
            <Text tone="danger" variant="bodyS">
              {locations.error.message}
            </Text>
          ) : (
            <View accessibilityRole="radiogroup" className="overflow-hidden rounded-md border border-line bg-surface px-3.5">
              {(locations.data ?? []).map((location, index) => {
                const active = location.id === locationId;
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    className={`min-h-12 flex-row items-center gap-3 active:opacity-70 ${index > 0 ? "border-t border-line" : ""}`}
                    key={location.id}
                    onPress={() => {
                      setLocationId(location.id);
                      onClose();
                    }}
                  >
                    <Text className="flex-1" variant={active ? "h6" : "body"}>
                      {location.name}
                    </Text>
                    <View className={`size-[22px] items-center justify-center rounded-full ${active ? "bg-accent" : "border-2 border-line-strong"}`}>
                      {active ? <Check color={tokens.onAccent} size={13} strokeWidth={3} /> : null}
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
