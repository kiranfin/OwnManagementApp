import * as DocumentPicker from "expo-document-picker";
import { useState } from "react";
import { View } from "react-native";
import { WatchlistImportFile } from "../../api/watchlist.api";
import { useWatchBadges } from "../../hooks/useWatchBadges";
import { MediaType } from "../../types";
import { mediaOptions } from "../../utils/watchlist";
import { BottomSheet, BottomSheetScrollView } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip, ChipRow } from "../ui/Chip";
import { Text } from "../ui/Text";

type WatchImportSheetProps = {
  loading: boolean;
  onClose: () => void;
  onImport: (file: WatchlistImportFile, mediaType: MediaType) => void;
  visible: boolean;
};

/** Import of a Notion export (ZIP or CSV) or a JSON file; every imported entry gets the chosen type. */
export function WatchImportSheet({ loading, onClose, onImport, visible }: WatchImportSheetProps) {
  const badges = useWatchBadges();
  const [mediaType, setMediaType] = useState<MediaType>("ANIME");

  const pickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false, type: "*/*" });
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    onImport({ file: asset.file, mimeType: asset.mimeType, name: asset.name, uri: asset.uri }, mediaType);
  };

  return (
    <BottomSheet onClose={onClose} title="Importieren" visible={visible}>
      <BottomSheetScrollView contentContainerStyle={{ gap: 18, paddingBottom: 24, paddingHorizontal: 20 }}>
        <Text tone="muted" variant="bodyS">
          Wähle den Notion-Export (ZIP oder CSV) oder eine JSON-Datei. Titel, Status, Rating, Genres und Cover-Links werden übernommen, das Abschlussdatum landet in den Notizen. Was schon in der Liste ist, wird nicht doppelt angelegt, bekommt aber fehlende Genres und Cover.
        </Text>
        <View className="gap-2">
          <Text tone="soft" variant="labelS">
            Typ für alle importierten Einträge
          </Text>
          <ChipRow>
            {mediaOptions.map((option) => (
              <Chip active={mediaType === option.value} dotColor={badges.media[option.value].text} key={option.value} label={option.label} onPress={() => setMediaType(option.value)} />
            ))}
          </ChipRow>
        </View>
        <Button block loading={loading} onPress={pickFile}>
          Datei auswählen
        </Button>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
