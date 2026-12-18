import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { CheckKind } from "../../types";
import { isServiceKind, KIND_TILES, kindMeta } from "../../utils/checkKinds";
import { Text } from "../ui/Text";

type CheckKindTilesProps = {
  kind: CheckKind;
  onChange: (kind: CheckKind) => void;
};

/** The four types of a backend as a 2x2 grid. "Dienst" stands for systemd and Docker, the form picks one below. */
export function CheckKindTiles({ kind, onChange }: CheckKindTilesProps) {
  const tokens = useTokens();

  return (
    <View className="flex-row flex-wrap gap-2">
      {KIND_TILES.map((tile) => {
        const meta = kindMeta(tile);
        const selected = tile === kind || (isServiceKind(tile) && isServiceKind(kind));
        const Icon = meta.icon;

        return (
          <Pressable
            accessibilityLabel={`Typ ${meta.label}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            className={`min-h-16 w-[48.5%] flex-row items-center gap-3 rounded-md border px-3 py-2.5 active:opacity-70 ${selected ? "border-focus bg-accent-soft" : "border-line bg-surface"}`}
            key={tile}
            onPress={() => onChange(tile === "systemd" && isServiceKind(kind) ? kind : tile)}
          >
            <Icon color={selected ? tokens.accentText : tokens.inkSoft} size={20} />
            <View className="min-w-0 flex-1">
              <Text tone={selected ? "accent" : "ink"} variant="labelS">
                {meta.label}
              </Text>
              <Text numberOfLines={1} tone="muted" variant="caption">
                {meta.hint}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
