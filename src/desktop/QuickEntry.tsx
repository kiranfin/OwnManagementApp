import { Figtree_400Regular } from "@expo-google-fonts/figtree/400Regular";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useFonts } from "expo-font";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { laneShortName } from "../components/todos/lanes";
import { Input, InputRef } from "../components/ui/Input";
import { Text } from "../components/ui/Text";
import { useThemeStore } from "../store/theme.store";
import { useTokens } from "../theme/useTokens";
import { describeQuickDate, parseQuickTodo } from "../utils/parseQuickTodo";
import { DesktopStyles } from "./DesktopStyles";
import { sendQuickTodo } from "./sendQuickTodo";

function report(error: unknown) {
  console.warn("Schnelleingabe: Fensteraktion fehlgeschlagen", error);
}

function hide() {
  getCurrentWindow().hide().catch(report);
}

/** Esc closes the window. Capture phase, since the web text inputs stop their key events from bubbling. */
function useEscape() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);
}

/** The window stays loaded while hidden: each time it shows again the input takes the focus and the theme is read anew. */
function useFocusOnShow(input: React.RefObject<InputRef | null>) {
  useEffect(() => {
    const listening = getCurrentWindow().onFocusChanged(({ payload: focused }) => {
      if (!focused) return;
      input.current?.focus();
      Promise.resolve(useThemeStore.persist.rehydrate()).catch(report);
    });
    return () => {
      listening.then((stop) => stop()).catch(report);
    };
  }, [input]);
}

/** What the typed line will become, so a recognized day or lane is visible before saving. */
function preview(text: string) {
  const { date, lane, time } = parseQuickTodo(text);
  return [date ? describeQuickDate(date, time) : null, lane ? laneShortName(lane) : null].filter(Boolean).join(", ");
}

/** The content of the small window of Ctrl Shift Space: one line, Enter saves a todo. */
export function QuickEntry() {
  const tokens = useTokens();
  const input = useRef<InputRef>(null);
  const [fontsLoaded, fontError] = useFonts({ Figtree_400Regular, Figtree_600SemiBold });
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEscape();
  useFocusOnShow(input);

  const save = async () => {
    if (!text.trim() || saving) return;
    setSaving(true);
    setError(null);
    const failure = await sendQuickTodo(text).catch((reason: unknown) => {
      report(reason);
      return "Das Todo konnte nicht gesendet werden.";
    });
    setSaving(false);
    setError(failure);
    if (!failure) {
      setText("");
      hide();
    }
  };

  if (!fontsLoaded && !fontError) return null;

  return (
    <View className="flex-1 gap-2 border border-line bg-paper px-4 py-3">
      <DesktopStyles />
      <div data-tauri-drag-region style={{ userSelect: "none" }}>
        <View style={{ pointerEvents: "none" }}>
          <Text variant="labelS">Neues Todo</Text>
        </View>
      </div>
      <Input
        accessibilityLabel="Neues Todo"
        autoFocus
        blurOnSubmit={false}
        className="h-11 rounded-xs border border-line bg-surface px-3 text-ink"
        onChangeText={setText}
        onSubmitEditing={() => void save()}
        placeholder="Was steht an? (morgen 14 Uhr, #side)"
        placeholderTextColor={tokens.inkMuted}
        ref={input}
        value={text}
      />
      <Text numberOfLines={1} tone={error ? "danger" : "muted"} variant="caption">
        {error ?? (saving ? "Speichert ..." : preview(text) || "Enter speichert, Esc schließt")}
      </Text>
    </View>
  );
}
