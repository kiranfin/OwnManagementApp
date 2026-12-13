import { useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { WatchLookupResult } from "../../api/watchlist.api";
import { useTokens } from "../../theme/useTokens";
import { WatchItem } from "../../types";
import { mediaLabels } from "../../utils/watchlist";
import { Field } from "../ui/Field";
import { IconButton } from "../ui/IconButton";
import { ArrowLeft } from "../ui/icons";
import { Text } from "../ui/Text";
import { WatchLookupList } from "./WatchLookupList";

type WatchLinkPanelProps = {
  item: WatchItem;
  linking: boolean;
  onBack: () => void;
  onLink: (externalId: string) => void;
};

/** Confirmation text, with a warning when the picked result is another kind of media than the entry. */
function confirmMessage(item: WatchItem, result: WatchLookupResult) {
  const base = "Folgen und Termine werden danach von selbst aktualisiert.";
  if (result.mediaType === item.mediaType) return base;

  return `Der Treffer ist als ${mediaLabels[result.mediaType]} eingetragen, dein Eintrag als ${mediaLabels[item.mediaType]}. ${base}`;
}

/**
 * Links an entry without database id (older entries, typed by hand) to a search result, shown in place of the detail
 * content. The search starts with the title of the entry.
 */
export function WatchLinkPanel({ item, linking, onBack, onLink }: WatchLinkPanelProps) {
  const tokens = useTokens();
  const [query, setQuery] = useState(item.title);

  const pick = (result: WatchLookupResult) =>
    Alert.alert(`Mit „${result.title}“ verknüpfen?`, confirmMessage(item, result), [
      { style: "cancel", text: "Abbrechen" },
      { onPress: () => onLink(result.id), text: "Verknüpfen" }
    ]);

  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-2">
        <IconButton accessibilityLabel="Zurück" icon={ArrowLeft} onPress={onBack} tone="sunken" />
        <Text className="flex-1" variant="h4">
          Mit Datenbank verknüpfen
        </Text>
        {linking ? <ActivityIndicator color={tokens.inkMuted} size="small" /> : null}
      </View>
      <Text tone="muted" variant="bodyS">
        Wähle den passenden Treffer. Gesehene Folgen und eigene Einträge bleiben erhalten.
      </Text>
      <Field label="Suche" onChangeText={setQuery} placeholder="Titel" returnKeyType="search" value={query} />
      <WatchLookupList onPick={pick} query={query} />
    </View>
  );
}
