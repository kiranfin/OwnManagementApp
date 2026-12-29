import { View } from "react-native";
import { useThemeStore } from "../../store/theme.store";
import { Moon, Sun } from "../ui/icons";
import { ListGroup } from "../ui/ListGroup";
import { Segmented } from "../ui/Segmented";
import { Text } from "../ui/Text";
import { AccentPicker } from "./AccentPicker";

const modeOptions = [
  { icon: Sun, label: "Hell", value: "light" },
  { icon: Moon, label: "Dunkel", value: "dark" }
] as const;

/** Light or dark and the accent color. */
export function AppearanceGroup() {
  const accent = useThemeStore((state) => state.accent);
  const mode = useThemeStore((state) => state.mode);
  const setAccent = useThemeStore((state) => state.setAccent);
  const setMode = useThemeStore((state) => state.setMode);

  return (
    <ListGroup>
      <View className="min-h-14 flex-row items-center gap-3 px-4 py-2">
        <Text className="flex-1" variant="body">
          Modus
        </Text>
        <View className="w-[200px]">
          <Segmented onChange={setMode} options={[...modeOptions]} value={mode} />
        </View>
      </View>
      <AccentPicker mode={mode} onChange={setAccent} value={accent} />
    </ListGroup>
  );
}
