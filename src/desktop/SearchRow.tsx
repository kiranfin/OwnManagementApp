import { Pressable } from "react-native";
import { toneInk } from "../components/ui/tagInk";
import { Text } from "../components/ui/Text";
import { useTokens } from "../theme/useTokens";
import type { SearchEntry } from "./searchEntries";

type SearchRowProps = {
  active: boolean;
  entry: SearchEntry;
  id: string;
  onHover: () => void;
  onSelect: () => void;
};

/** One result of the search. The marked one is what Enter opens. */
export function SearchRow({ active, entry, id, onHover, onSelect }: SearchRowProps) {
  const tokens = useTokens();
  const Icon = entry.icon;

  return (
    <Pressable aria-selected={active} className={`h-10 flex-row items-center gap-3 rounded-xs px-3 ${active ? "bg-surface-sunken" : ""}`} focusable={false} nativeID={id} onPointerMove={onHover} onPress={onSelect} role="button">
      <Icon color={entry.tone ? toneInk(tokens, entry.tone) : tokens.inkSoft} size={18} />
      <Text className="min-w-0 flex-1" numberOfLines={1} variant="bodyS">
        {entry.label}
      </Text>
      {entry.hint ? (
        <Text tone="muted" variant="caption">
          {entry.hint}
        </Text>
      ) : null}
    </Pressable>
  );
}
