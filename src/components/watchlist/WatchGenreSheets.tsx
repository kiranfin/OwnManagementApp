import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { useWatchBadges } from "../../hooks/useWatchBadges";
import { useTokens } from "../../theme/useTokens";
import { MediaType } from "../../types";
import { mediaLabels, mediaOptions } from "../../utils/watchlist";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Field } from "../ui/Field";
import { Plus, Trash2 } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { ListGroup } from "../ui/ListGroup";
import { Text } from "../ui/Text";

const sheetContent = { gap: 18, paddingBottom: 24, paddingHorizontal: 20 } as const;

type FilterSheetProps = {
  activeGenre: string | null;
  genreOptions: [string, number][];
  mediaLabel: string;
  onClose: () => void;
  onGenreChange: (genre: string | null) => void;
  onManageGenres: () => void;
  visible: boolean;
};

/** Pick one genre to filter the library by. */
export function GenreFilterSheet({ activeGenre, genreOptions, mediaLabel, onClose, onGenreChange, onManageGenres, visible }: FilterSheetProps) {
  return (
    <BottomSheet onClose={onClose} title="Genre filtern" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={sheetContent}>
        <View className="gap-2">
          <Text tone="soft" variant="labelS">{`Genres, ${mediaLabel}`}</Text>
          <ChipRow>
            <Chip active={!activeGenre} label="Alle Genres" onPress={() => onGenreChange(null)} />
            {genreOptions.map(([genre, count]) => (
              <Chip active={activeGenre === genre} count={count} key={genre} label={genre} onPress={() => onGenreChange(activeGenre === genre ? null : genre)} />
            ))}
            <Chip icon={Plus} label="Genre" onPress={onManageGenres} />
          </ChipRow>
        </View>
        <Button block onPress={onClose}>
          Fertig
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

type ManageSheetProps = {
  genresByType: Record<MediaType, string[]>;
  initialType: MediaType;
  loading: boolean;
  onAdd: (name: string, mediaType: MediaType) => void;
  onClose: () => void;
  onRemove: (name: string, mediaType: MediaType) => void;
  usage: Map<string, number>;
  visible: boolean;
};

/** Create and delete genres per type. Deleting also removes the genre from the entries that use it. */
export function GenreManageSheet({ genresByType, initialType, loading, onAdd, onClose, onRemove, usage, visible }: ManageSheetProps) {
  const badges = useWatchBadges();
  const tokens = useTokens();
  const [mediaType, setMediaType] = useState<MediaType>(initialType);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (visible) setMediaType(initialType);
  }, [initialType, visible]);

  const genres = genresByType[mediaType];
  const name = draft.trim();
  const exists = genres.some((genre) => genre.toLowerCase() === name.toLowerCase());

  const submit = () => {
    if (!name || exists) return;
    onAdd(name, mediaType);
    setDraft("");
  };

  const confirmRemove = (genre: string) => {
    const count = usage.get(`${mediaType}:${genre}`) ?? 0;
    showAlert(`${genre} löschen?`, count ? `Das Genre wird auch bei ${count} ${count === 1 ? "Eintrag" : "Einträgen"} entfernt.` : "Das Genre wird aus der Liste entfernt.", [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => onRemove(genre, mediaType), style: "destructive", text: "Löschen" }
    ]);
  };

  return (
    <BottomSheet onClose={onClose} title="Genres" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={sheetContent}>
        <ChipRow>
          {mediaOptions.map((option) => (
            <Chip active={mediaType === option.value} dotColor={badges.media[option.value].text} key={option.value} label={option.label} onPress={() => setMediaType(option.value)} />
          ))}
        </ChipRow>

        <View className="flex-row items-end gap-2">
          <View className="flex-1">
            <Field
              autoCapitalize="words"
              error={exists ? "Dieses Genre gibt es schon." : undefined}
              label="Neues Genre"
              onChangeText={setDraft}
              onSubmitEditing={submit}
              placeholder="z.B. Isekai"
              returnKeyType="done"
              value={draft}
            />
          </View>
          <IconButton accessibilityLabel="Genre hinzufügen" disabled={!name || exists} icon={Plus} onPress={submit} />
        </View>

        <View className="gap-2">
          <Text tone="soft" variant="labelS">{`${mediaLabels[mediaType]}-Genres, ${genres.length}`}</Text>
          {genres.length ? (
            <ListGroup>
              {genres.map((genre) => (
                <View className="min-h-12 flex-row items-center gap-3 px-4" key={genre}>
                  <Text className="flex-1" numberOfLines={1} variant="body">
                    {genre}
                  </Text>
                  <Text tabular tone="muted" variant="bodyS">
                    {usage.get(`${mediaType}:${genre}`) ?? 0}
                  </Text>
                  <Pressable accessibilityLabel={`${genre} löschen`} accessibilityRole="button" className="-mr-3 size-11 items-center justify-center active:opacity-70" disabled={loading} onPress={() => confirmRemove(genre)}>
                    <Trash2 color={tokens.dangerText} size={18} />
                  </Pressable>
                </View>
              ))}
            </ListGroup>
          ) : (
            <Text tone="muted" variant="bodyS">
              Noch keine Genres. Lege oben das erste an.
            </Text>
          )}
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
