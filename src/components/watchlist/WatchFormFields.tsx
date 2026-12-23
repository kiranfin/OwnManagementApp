import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { useTokens } from "../../theme/useTokens";
import { isUploadedCover } from "../../utils/watchCover";
import { formatDate } from "../../utils/watchlist";
import { CalendarModal } from "../todos/CalendarModal";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Calendar, Plus, Trash2, Upload, X } from "../ui/icons";
import { Input } from "../ui/Input";
import { Text } from "../ui/Text";
import { CoverImage } from "./WatchCover";
import { WatchItemForm } from "./watchForm";

const COVER_WIDTH = 600;
const MAX_SUGGESTIONS = 12;

/** Date input that opens the month picker. Same look as `Field`. */
export function DateField({ label, onChange, placeholder = "Datum wählen", value }: { label: string; onChange: (value: string) => void; placeholder?: string; value: string }) {
  const tokens = useTokens();
  const [open, setOpen] = useState(false);

  return (
    <View className="gap-1.5">
      <Text tone="soft" variant="labelS">
        {label}
      </Text>
      <Pressable accessibilityLabel={label} accessibilityRole="button" className="h-12 flex-row items-center gap-2 rounded-sm bg-surface-sunken px-4" onPress={() => setOpen(true)}>
        <Calendar color={value ? tokens.accentText : tokens.inkMuted} size={18} />
        <Text className="flex-1" numberOfLines={1} tone={value ? "ink" : "muted"} variant="body">
          {value ? formatDate(value) : placeholder}
        </Text>
        {value ? (
          <Pressable accessibilityLabel={`${label} leeren`} accessibilityRole="button" className="-mr-3.5 size-11 items-center justify-center active:opacity-70" onPress={() => onChange("")}>
            <X color={tokens.inkMuted} size={16} />
          </Pressable>
        ) : null}
      </Pressable>
      <CalendarModal onClose={() => setOpen(false)} onSelect={onChange} value={value} visible={open} />
    </View>
  );
}

/** Cover from a link or from the photo library (shrunk first, phone photos are several MB). */
export function CoverField({ form, onChange }: { form: WatchItemForm; onChange: (form: WatchItemForm) => void }) {
  const tokens = useTokens();
  const [busy, setBusy] = useState(false);
  const uploaded = isUploadedCover(form.coverUrl);
  const hasCover = Boolean(form.coverUpload || form.coverUrl.trim());
  const previewUri = form.coverUpload?.uri;
  const previewUrl = form.coverUrl.trim();

  const pickImage = async () => {
    setBusy(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [2, 3], mediaTypes: ["images"], quality: 1 });
      if (result.canceled || !result.assets[0]) return;

      const small = await ImageManipulator.manipulateAsync(result.assets[0].uri, [{ resize: { width: COVER_WIDTH } }], {
        compress: 0.8,
        format: ImageManipulator.SaveFormat.JPEG
      });
      onChange({ ...form, coverUpload: { mimeType: "image/jpeg", name: "cover.jpg", uri: small.uri }, coverUrl: "" });
    } catch (error) {
      showAlert("Bild konnte nicht geladen werden", error instanceof Error ? error.message : "Fehler");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="gap-2">
      <Text tone="soft" variant="labelS">
        Cover
      </Text>
      {previewUri || /^https?:\/\//i.test(previewUrl) || uploaded ? <CoverImage className="h-[104px] w-[72px] rounded-sm bg-surface-sunken" coverUrl={previewUrl} uri={previewUri} /> : null}
      <Input
        accessibilityLabel="Link zum Cover"
        autoCapitalize="none"
        autoCorrect={false}
        className="h-12 rounded-sm bg-surface-sunken px-4 text-base text-ink"
        keyboardType="url"
        onChangeText={(value) => onChange({ ...form, coverUpload: null, coverUrl: value })}
        placeholder={uploaded || form.coverUpload ? "Eigenes Bild gewählt, oder Link einfügen" : "Link zu einem Bild einfügen"}
        placeholderTextColor={tokens.inkMuted}
        value={uploaded ? "" : form.coverUrl}
      />
      <View className="flex-row gap-2">
        <Button disabled={busy} icon={Upload} loading={busy} onPress={pickImage} size="sm" variant="secondary">
          Bild hochladen
        </Button>
        {hasCover ? (
          <Button icon={Trash2} onPress={() => onChange({ ...form, coverUpload: null, coverUrl: "" })} size="sm" variant="danger-soft">
            Entfernen
          </Button>
        ) : null}
      </View>
    </View>
  );
}

/** Chosen genres (tap to remove) and a search over the known genres, new ones can be created on the spot. */
export function GenreField({ genres, onChange, suggestions }: { genres: string[]; onChange: (genres: string[]) => void; suggestions: string[] }) {
  const tokens = useTokens();
  const [draft, setDraft] = useState("");
  const typed = draft.trim();

  const has = (genre: string) => genres.some((entry) => entry.toLowerCase() === genre.toLowerCase());
  const add = (value: string) => {
    const genre = value.trim();
    if (genre && !has(genre)) onChange([...genres, genre]);
    setDraft("");
  };
  const open = suggestions.filter((genre) => !has(genre) && genre.toLowerCase().includes(typed.toLowerCase()));
  const isNew = typed && !has(typed) && !suggestions.some((genre) => genre.toLowerCase() === typed.toLowerCase());

  return (
    <View className="gap-2">
      <Text tone="soft" variant="labelS">
        Genres
      </Text>
      {genres.length ? (
        <ChipRow>
          {genres.map((genre) => (
            <Chip active icon={X} key={genre} label={genre} onPress={() => onChange(genres.filter((entry) => entry !== genre))} />
          ))}
        </ChipRow>
      ) : null}
      <Input
        accessibilityLabel="Genre suchen oder neu anlegen"
        autoCapitalize="words"
        className="h-12 rounded-sm bg-surface-sunken px-4 text-base text-ink"
        onChangeText={setDraft}
        onSubmitEditing={() => add(draft)}
        placeholder="Genre suchen oder neu anlegen"
        placeholderTextColor={tokens.inkMuted}
        returnKeyType="done"
        value={draft}
      />
      <ChipRow>
        {isNew ? <Chip icon={Plus} label={`"${typed}" anlegen`} onPress={() => add(draft)} /> : null}
        {open.slice(0, MAX_SUGGESTIONS).map((genre) => (
          <Chip key={genre} label={genre} onPress={() => add(genre)} />
        ))}
      </ChipRow>
    </View>
  );
}
