import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { memo, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { WatchLookupResult, watchlistApi } from "../../api/watchlist.api";
import { useAuthStore } from "../../store/auth.store";
import { useTokens } from "../../theme/useTokens";
import { mediaLabels } from "../../utils/watchlist";
import { Text } from "../ui/Text";
import { CoverImage, WatchCover } from "./WatchCover";

/** Waits until typing pauses, so not every key press asks the backend. */
const DEBOUNCE_MS = 450;
const MIN_LENGTH = 2;
/** Results shown before "Weitere anzeigen". */
const COLLAPSED_COUNT = 5;

function useDebouncedValue(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timeout);
  }, [delay, value]);

  return debounced;
}

/**
 * Movies, series and anime from public databases that match the typed title.
 * Picking one fills in the form (type, genres, cover, release date, platform).
 */
export function WatchLookupList({ onPick, query }: { onPick: (result: WatchLookupResult) => void; query: string }) {
  const tokens = useTokens();
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const term = useDebouncedValue(query.trim(), DEBOUNCE_MS);
  const [expanded, setExpanded] = useState(false);
  const enabled = term.length >= MIN_LENGTH && query.trim().length >= MIN_LENGTH;

  const results = useQuery({
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => watchlistApi.lookup(token, term),
    queryKey: ["watchlist", "lookup", term.toLowerCase()],
    retry: false,
    staleTime: 30 * 60 * 1000
  });

  useEffect(() => setExpanded(false), [term]);

  if (!enabled) return null;

  const list = results.data ?? [];
  const visible = expanded ? list : list.slice(0, COLLAPSED_COUNT);
  const hidden = list.length - visible.length;
  const waiting = results.isFetching || term !== query.trim();

  return (
    <View className="overflow-hidden rounded-md bg-surface-sunken">
      <View className="min-h-9 flex-row items-center justify-between px-3">
        <Text tone="muted" variant="caption">
          Online gefunden
        </Text>
        {waiting ? <ActivityIndicator color={tokens.inkMuted} size="small" /> : null}
      </View>

      {results.isError && !list.length ? (
        <Text className="px-3 pb-3" tone="muted" variant="bodyS">
          Die Suche ist gerade nicht erreichbar. Du kannst den Eintrag trotzdem selbst ausfüllen.
        </Text>
      ) : results.isSuccess && !list.length && !waiting ? (
        <Text className="px-3 pb-3" tone="muted" variant="bodyS">
          Nichts gefunden. Du kannst den Eintrag trotzdem selbst ausfüllen.
        </Text>
      ) : null}

      {visible.map((result) => (
        <LookupRow key={result.id} onPick={onPick} result={result} />
      ))}

      {hidden > 0 ? (
        <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center border-t border-line active:opacity-60" onPress={() => setExpanded(true)}>
          <Text tone="accent" variant="labelS">{`Weitere ${hidden} anzeigen`}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const LookupRow = memo(function LookupRow({ onPick, result }: { onPick: (result: WatchLookupResult) => void; result: WatchLookupResult }) {
  const meta = [result.year ? String(result.year) : null, result.genres.slice(0, 3).join(", ") || null, result.platform].filter(Boolean).join(" · ");

  return (
    <Pressable
      accessibilityLabel={`${result.title}, ${mediaLabels[result.mediaType]}${result.year ? `, ${result.year}` : ""} übernehmen`}
      accessibilityRole="button"
      className="min-h-[72px] flex-row items-center gap-3 border-t border-line px-3 py-2 active:opacity-60"
      onPress={() => onPick(result)}
    >
      <LookupCover result={result} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text numberOfLines={1} variant="body">
          {result.title}
        </Text>
        {result.originalTitle ? (
          <Text numberOfLines={1} tone="muted" variant="bodyS">
            {result.originalTitle}
          </Text>
        ) : null}
        <Text numberOfLines={1} tone="muted" variant="bodyS">
          {[mediaLabels[result.mediaType], meta].filter(Boolean).join(" · ")}
        </Text>
      </View>
    </Pressable>
  );
});

function LookupCover({ result }: { result: WatchLookupResult }) {
  const [failed, setFailed] = useState(false);

  if (!result.coverUrl || failed) return <WatchCover item={{ coverUrl: null, mediaType: result.mediaType }} size="thumb" />;

  return <CoverImage className="h-14 w-10 rounded-xs bg-surface" coverUrl={result.coverUrl} onError={() => setFailed(true)} uri={result.coverUrl} />;
}
