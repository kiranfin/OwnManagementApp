import { Dispatch, SetStateAction, useEffect, useState } from "react";
import { View } from "react-native";
import { WatchLookupResult, watchlistApi } from "../../api/watchlist.api";
import { useWatchBadges } from "../../hooks/useWatchBadges";
import { useAuthStore } from "../../store/auth.store";
import { useTokens } from "../../theme/useTokens";
import { MediaType } from "../../types";
import { mediaOptions, statusOptions, toDateInput } from "../../utils/watchlist";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Field } from "../ui/Field";
import { digitsOnly } from "../ui/Input";
import { Database } from "../ui/icons";
import { Text } from "../ui/Text";
import { CoverField, DateField, GenreField } from "./WatchFormFields";
import { WatchLookupList } from "./WatchLookupList";
import { formFromLookup, WatchItemForm } from "./watchForm";
import { LoadingIndicator } from "../ui/LoadingIndicator";

type WatchItemFormSheetProps = {
  form: WatchItemForm;
  genreSuggestions: Record<MediaType, string[]>;
  loading: boolean;
  /** Shows the online search for movies, series and anime under the title. */
  lookup?: boolean;
  onChange: Dispatch<SetStateAction<WatchItemForm>>;
  onClose: () => void;
  onSubmit: () => void;
  submitLabel: string;
  title: string;
  visible: boolean;
};

/** Create and edit sheet of an entry (the online search only when creating). */
export function WatchItemFormSheet({ form, genreSuggestions, loading, lookup = false, onChange, onClose, onSubmit, submitLabel, title, visible }: WatchItemFormSheetProps) {
  const badges = useWatchBadges();
  const tokens = useTokens();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  /** Title of the picked search result. The results stay hidden until the title is changed again. */
  const [pickedTitle, setPickedTitle] = useState<string | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    if (visible) setPickedTitle(null);
  }, [visible]);

  const pickResult = async (result: WatchLookupResult) => {
    setPickedTitle(result.title);
    onChange((current) => formFromLookup(current, result));
    if (!result.needsDetails) return;

    setDetailsLoading(true);
    try {
      const details = await watchlistApi.lookupDetails(token, result.id);
      // Only fill in what is still empty, the user may have typed something in the meantime.
      onChange((current) =>
        current.title !== result.title
          ? current
          : { ...current, genres: current.genres.length ? current.genres : details.genres, releaseDate: current.releaseDate || toDateInput(details.releaseDate) }
      );
    } catch {
      // Genres and date are optional, the entry can be saved without them.
    } finally {
      setDetailsLoading(false);
    }
  };

  const showLookup = lookup && form.title.trim() !== pickedTitle;

  return (
    <BottomSheet onClose={onClose} title={title} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 24, paddingHorizontal: 20 }}>
        <View className="gap-2">
          <Field autoFocus label="Titel" onChangeText={(value) => onChange({ ...form, title: value })} placeholder="z.B. Dune: Part Three" value={form.title} />
          {showLookup ? <WatchLookupList onPick={pickResult} query={form.title} /> : null}
          {lookup && form.externalId && !showLookup ? (
            <View className="flex-row items-center gap-2">
              <Database color={tokens.inkMuted} size={14} />
              <Text className="flex-1" tone="muted" variant="bodyS">
                Mit der Datenbank verknüpft, neue Folgen kommen von selbst.
              </Text>
            </View>
          ) : null}
          {detailsLoading ? (
            <View className="flex-row items-center gap-2">
              <LoadingIndicator size="inline" />
              <Text tone="muted" variant="bodyS">
                Genres und Erscheinungsdatum werden geladen
              </Text>
            </View>
          ) : null}
        </View>

        <View className="gap-2">
          <Text tone="soft" variant="labelS">
            Typ
          </Text>
          <ChipRow>
            {mediaOptions.map((option) => (
              <Chip active={form.mediaType === option.value} dotColor={badges.media[option.value].text} key={option.value} label={option.label} onPress={() => onChange({ ...form, mediaType: option.value })} />
            ))}
          </ChipRow>
        </View>

        <View className="gap-2">
          <Text tone="soft" variant="labelS">
            Status
          </Text>
          <ChipRow>
            {statusOptions.map((option) => (
              <Chip active={form.status === option.value} key={option.value} label={option.label} onPress={() => onChange({ ...form, status: option.value })} />
            ))}
          </ChipRow>
        </View>

        <View className="flex-row items-start gap-3">
          <View className="flex-1">
            <DateField label="Erscheinungsdatum" onChange={(releaseDate) => onChange({ ...form, releaseDate })} value={form.releaseDate} />
          </View>
          <View className="w-24">
            <Field format={digitsOnly} keyboardType="number-pad" label="Rating" maxLength={2} onChangeText={(rating) => onChange({ ...form, rating })} placeholder="1 bis 10" value={form.rating} />
          </View>
        </View>

        <GenreField genres={form.genres} onChange={(genres) => onChange({ ...form, genres })} suggestions={genreSuggestions[form.mediaType]} />
        <CoverField form={form} onChange={onChange} />
        <Field label="Plattform" onChangeText={(platform) => onChange({ ...form, platform })} placeholder="Netflix, Crunchyroll, Kino" value={form.platform} />
        <Field label="Notizen" multiline onChangeText={(notes) => onChange({ ...form, notes })} placeholder="Kurze Notiz" value={form.notes} />

        <Button block disabled={!form.title.trim()} loading={loading} onPress={onSubmit}>
          {submitLabel}
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
