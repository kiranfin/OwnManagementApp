import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { formatLiters, GLASS_ML } from "../../utils/nutrition";
import { CountUpText } from "../ui/CountUpText";
import { ChevronRight, Droplet, Plus } from "../ui/icons";
import { IconTile } from "../ui/ListGroup";
import { Text } from "../ui/Text";
import { WaterSegments } from "./WaterSegments";

const BOTTLE_ML = 500;

type WaterCardProps = { goalMl: number; ml: number; onAdd: (ml: number) => void; onOpen: () => void };

function AddButton({ label, onPress }: { label: string; onPress: () => void }) {
  const tokens = useTokens();

  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" className="h-11 flex-1 flex-row items-center justify-center gap-2 rounded-sm bg-tag-blue active:opacity-70" onPress={onPress}>
      <Plus color={tokens.tagBlueText} size={18} />
      <Text className="text-tag-blue-text" variant="labelS">
        {label}
      </Text>
    </Pressable>
  );
}

/** Water of the day: header (opens Water), ten segments and two quick buttons. Board "Tagebuch". */
export function WaterCard({ goalMl, ml, onAdd, onOpen }: WaterCardProps) {
  const tokens = useTokens();

  return (
    <View accessibilityLabel="Wasser" className="gap-3 rounded-md border border-line bg-surface px-4 pb-4 pt-3.5">
      <Pressable accessibilityRole="button" className="flex-row items-center gap-3 active:opacity-70" onPress={onOpen}>
        <IconTile icon={Droplet} size={36} tone="blue" />
        <View className="flex-1">
          <Text variant="h6">Wasser</Text>
          <CountUpText format={(shown) => `${formatLiters(shown)} von ${formatLiters(goalMl)}`} tone="muted" value={ml} variant="bodyS" />
        </View>
        <ChevronRight color={tokens.inkMuted} size={20} />
      </Pressable>
      <WaterSegments goalMl={goalMl} ml={ml} />
      <View className="flex-row gap-2">
        <AddButton label={`Glas ${GLASS_ML} ml`} onPress={() => onAdd(GLASS_ML)} />
        <AddButton label={`Flasche ${BOTTLE_ML} ml`} onPress={() => onAdd(BOTTLE_ML)} />
      </View>
    </View>
  );
}
