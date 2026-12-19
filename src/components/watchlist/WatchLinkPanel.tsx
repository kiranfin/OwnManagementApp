import { useState } from "react";
import { View } from "react-native";
import { showAlert } from "../../store/alert.store";
import { WatchLookupResult, watchlistApi } from "../../api/watchlist.api";
import { useAuthStore } from "../../store/auth.store";
import { WatchItem } from "../../types";
import { mediaLabels } from "../../utils/watchlist";
import { Field } from "../ui/Field";
import { IconButton } from "../ui/IconButton";
import { ArrowLeft } from "../ui/icons";
import { Text } from "../ui/Text";
import { WatchLookupList } from "./WatchLookupList";
import { LoadingIndicator } from "../ui/LoadingIndicator";

type WatchLinkPanelProps = {
  item: WatchItem;
  linking: boolean;
  onBack: () => void;
  onLink: (result: WatchLookupResult) => void;
};

/** Confirmation text. A result of another kind of media switches the entry to that type, which the text says. */
export function linkConfirmMessage(item: Pick<WatchItem, "mediaType">, result: Pick<WatchLookupResult, "mediaType">) {
  const base = "Cover, Genres, Plattform und Datum werden mit den neuen Infos überschrieben, Folgen und Termine danach von selbst aktualisiert. Titel, Notizen und gesehene Folgen bleiben.";
  if (result.mediaType === item.mediaType) return base;

  return `Der Eintrag wird zu ${mediaLabels[result.mediaType]} (bisher ${mediaLabels[item.mediaType]}). ${base}`;
}

/**
 * Links an entry to a search result (older entries without database id, or a wrong match), shown in place of the detail
 * content. The search starts with the title of the entry and the pick works like adding a new entry, only that the old one
 * is overwritten with the result. A movie picked from IMDb gets its genres and date loaded first.
 */
export function WatchLinkPanel({ item, linking, onBack, onLink }: WatchLinkPanelProps) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const [query, setQuery] = useState(item.title);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const link = async (result: WatchLookupResult) => {
    let picked = result;
    if (result.needsDetails) {
      setLoadingDetails(true);
      try {
        const details = await watchlistApi.lookupDetails(token, result.id);
        picked = { ...result, genres: details.genres, releaseDate: details.releaseDate ?? result.releaseDate };
      } catch {
        // Genres and date are optional, the entry is linked without them and the backend tries again.
      } finally {
        setLoadingDetails(false);
      }
    }
    onLink(picked);
  };

  const pick = (result: WatchLookupResult) =>
    showAlert(`Mit „${result.title}“ verknüpfen?`, linkConfirmMessage(item, result), [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => void link(result), text: "Verknüpfen" }
    ]);

  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-2">
        <IconButton accessibilityLabel="Zurück" icon={ArrowLeft} onPress={onBack} tone="sunken" />
        <Text className="flex-1" variant="h4">
          Online suchen
        </Text>
        {linking || loadingDetails ? <LoadingIndicator size="inline" /> : null}
      </View>
      <Text tone="muted" variant="bodyS">
        Wähle den passenden Treffer. Er überschreibt Cover, Genres und Infos, Titel, Notizen und gesehene Folgen bleiben.
      </Text>
      <Field label="Suche" onChangeText={setQuery} placeholder="Titel" returnKeyType="search" value={query} />
      <WatchLookupList onPick={pick} query={query} />
    </View>
  );
}
