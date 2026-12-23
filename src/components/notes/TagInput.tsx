import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { parseTags, tagTone } from "../../utils/notes";
import { X } from "../ui/icons";
import { Input } from "../ui/Input";
import { Tag } from "../ui/Tag";
import { Text } from "../ui/Text";

type TagInputProps = {
  /** The text that is not a tag yet. It becomes one with a comma or the enter key. */
  draft: string;
  onChangeDraft: (draft: string) => void;
  onChangeTags: (tags: string[]) => void;
  tags: string[];
};

/** Tags as chips with an input behind them. Tap a chip to remove it, backspace on an empty input removes the last one. */
export function TagInput({ draft, onChangeDraft, onChangeTags, tags }: TagInputProps) {
  const tokens = useTokens();

  const commit = (text: string) => {
    onChangeTags(parseTags([...tags, text].join(",")));
    onChangeDraft("");
  };

  return (
    <View className="gap-1.5">
      <Text tone="soft" variant="labelS">
        Tags
      </Text>
      <View className="min-h-12 flex-row flex-wrap items-center gap-1.5 rounded-sm bg-surface-sunken px-3 py-1.5">
        {tags.map((tag) => (
          <Pressable accessibilityLabel={`Tag ${tag} entfernen`} accessibilityRole="button" className="flex-row items-center gap-1" hitSlop={6} key={tag} onPress={() => onChangeTags(tags.filter((entry) => entry !== tag))}>
            <Tag label={tag} tone={tagTone(tag)} />
            <X color={tokens.inkMuted} size={12} />
          </Pressable>
        ))}
        <Input
          accessibilityLabel="Tags, mit Komma trennen"
          autoCapitalize="none"
          autoCorrect={false}
          className="h-9 min-w-[120px] flex-1 py-0 text-base text-ink"
          // A separator with nothing before it makes no tag and is not kept.
          format={(text) => (/^\s*[,\n]+$/.test(text) ? "" : text)}
          onChangeText={(text) => (/[,\n]/.test(text) ? commit(text) : onChangeDraft(text))}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === "Backspace" && !draft && tags.length) onChangeTags(tags.slice(0, -1));
          }}
          onSubmitEditing={() => commit(draft)}
          placeholder={tags.length ? "" : "Tags mit Komma trennen"}
          placeholderTextColor={tokens.inkMuted}
          returnKeyType="done"
          submitBehavior="submit"
          textAlignVertical="center"
          value={draft}
        />
      </View>
    </View>
  );
}
