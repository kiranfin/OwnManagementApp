import { type ReactNode, useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { ChevronDown, ChevronUp } from "../ui/icons";
import { Text } from "../ui/Text";
import { HouseholdIcon, householdEmojiIconOptions, householdIconGroups, householdIconLabel, normalizeHouseholdIcon } from "./HouseholdIcon";

type RoutineIconPickerProps = {
  /** Currently stored icon: a lucide key or an emoji. */
  icon: string;
  onChange: (icon: string) => void;
};

function IconTile({ active, label, onPress, children }: { active: boolean; children: ReactNode; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      className={`size-11 items-center justify-center rounded-sm ${active ? "border-2 border-accent bg-accent-soft" : "bg-surface-sunken"}`}
      onPress={onPress}
    >
      {children}
    </Pressable>
  );
}

/**
 * Symbol field of the routine sheet. Collapsed it shows only the chosen icon, a tap on it
 * unfolds every icon in sections, so the long list does not push the rest of the form away.
 */
export function RoutineIconPicker({ icon, onChange }: RoutineIconPickerProps) {
  const tokens = useTokens();
  const [open, setOpen] = useState(false);
  const selected = normalizeHouseholdIcon(icon);
  const Chevron = open ? ChevronUp : ChevronDown;

  const select = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <View className="gap-2">
      <Text tone="soft" variant="labelS">
        Symbol
      </Text>
      <Pressable
        accessibilityLabel={`Symbol ${householdIconLabel(selected)}, ${open ? "Auswahl schließen" : "Auswahl öffnen"}`}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        className="h-14 flex-row items-center gap-3 rounded-sm bg-surface-sunken px-3 active:opacity-70"
        onPress={() => setOpen((value) => !value)}
      >
        <View className="size-10 items-center justify-center rounded-sm border-2 border-accent bg-accent-soft">
          <HouseholdIcon color={tokens.accentText} icon={selected} size={20} />
        </View>
        <Text className="flex-1" numberOfLines={1} variant="body">
          {householdIconLabel(selected)}
        </Text>
        <Text tone="muted" variant="bodyS">
          {open ? "Schließen" : "Ändern"}
        </Text>
        <Chevron color={tokens.inkMuted} size={18} />
      </Pressable>

      {open ? (
        <View className="gap-4 pt-1">
          {householdIconGroups.map((group) => (
            <View className="gap-2" key={group.label}>
              <Text tone="muted" variant="caption">
                {group.label}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {group.options.map((option) => {
                  const active = selected === option.key;
                  return (
                    <IconTile active={active} key={option.key} label={option.label} onPress={() => select(option.key)}>
                      <HouseholdIcon color={active ? tokens.accentText : tokens.inkSoft} icon={option.key} size={20} />
                    </IconTile>
                  );
                })}
              </View>
            </View>
          ))}
          <View className="gap-2">
            <Text tone="muted" variant="caption">
              Emojis
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {householdEmojiIconOptions.map((emoji) => (
                <IconTile active={selected === emoji} key={emoji} label={`Emoji ${emoji}`} onPress={() => select(emoji)}>
                  <Text variant="bodyL">{emoji}</Text>
                </IconTile>
              ))}
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}
