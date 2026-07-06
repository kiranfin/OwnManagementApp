import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Layers,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
  Tv,
  X
} from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, View, ViewStyle } from "react-native";
import { CreateWatchEpisodeInput, CreateWatchItemInput, CreateWatchSeasonInput, watchlistApi } from "../../api/watchlist.api";
import { Screen } from "../../components/layout/Screen";
import { BottomSheet, BottomSheetScrollView } from "../../components/ui/BottomSheet";
import { StateView } from "../../components/ui/StateView";
import { useAuthStore } from "../../store/auth.store";
import { useThemeColors } from "../../store/theme.store";
import { MediaType, WatchEpisode, WatchItem, WatchSeason, WatchStatus } from "../../types";

type WatchFilter = "UPCOMING" | "ALL";
type MediaSubFilter = "ALL" | MediaType;

type WatchItemForm = {
  mediaType: MediaType;
  notes: string;
  platform: string;
  rating: string;
  releaseDate: string;
  status: WatchStatus;
  title: string;
};

type SeasonForm = {
  releaseDate: string;
  seasonNumber: string;
  title: string;
};

type EpisodeForm = {
  episodeNumber: string;
  releaseDate: string;
  title: string;
};

type DetailTab = "GENERAL" | "SEASONS";

const emptyItemForm: WatchItemForm = {
  mediaType: "ANIME",
  notes: "",
  platform: "",
  rating: "",
  releaseDate: "",
  status: "PLANNED",
  title: ""
};

const emptySeasonForm: SeasonForm = {
  releaseDate: "",
  seasonNumber: "",
  title: ""
};

const emptyEpisodeForm: EpisodeForm = {
  episodeNumber: "",
  releaseDate: "",
  title: ""
};

const filterTabs: { Icon: typeof Tv; key: WatchFilter; label: string }[] = [
  { Icon: Calendar, key: "UPCOMING", label: "Upcoming" },
  { Icon: Tv, key: "ALL", label: "All" }
];

const mediaOptions: { label: string; value: MediaType }[] = [
  { label: "Anime", value: "ANIME" },
  { label: "Film", value: "MOVIE" },
  { label: "Serie", value: "SERIES" }
];

const mediaSections: { label: string; value: MediaType }[] = [
  { label: "Anime", value: "ANIME" },
  { label: "Film", value: "MOVIE" },
  { label: "Serie", value: "SERIES" }
];

const mediaSubTabs: { label: string; value: MediaSubFilter }[] = [
  { label: "Alle", value: "ALL" },
  ...mediaSections
];

const statusOptions: { label: string; value: WatchStatus }[] = [
  { label: "Geplant", value: "PLANNED" },
  { label: "Aktiv", value: "WATCHING" },
  { label: "Fertig", value: "COMPLETED" },
  { label: "Pause", value: "PAUSED" },
  { label: "Abbruch", value: "DROPPED" }
];

const mediaLabels: Record<MediaType, string> = {
  ANIME: "Anime",
  MOVIE: "Film",
  SERIES: "Serie"
};

const statusLabels: Record<WatchStatus, string> = {
  COMPLETED: "Fertig",
  DROPPED: "Abbruch",
  PAUSED: "Pause",
  PLANNED: "Geplant",
  WATCHING: "Aktiv"
};

type BadgeColors = {
  background: string;
  text: string;
};

function badgeTint(color: string) {
  return `${color}2E`;
}

const mediaBadgeColors: Record<MediaType, BadgeColors> = {
  ANIME: { background: badgeTint("#E11D48"), text: "#E11D48" },
  MOVIE: { background: badgeTint("#16A34A"), text: "#16A34A" },
  SERIES: { background: badgeTint("#F97316"), text: "#F97316" }
};

const statusBadgeColors: Record<WatchStatus, BadgeColors> = {
  COMPLETED: { background: badgeTint("#15803D"), text: "#15803D" },
  DROPPED: { background: badgeTint("#B91C1C"), text: "#B91C1C" },
  PAUSED: { background: badgeTint("#EAB308"), text: "#EAB308" },
  PLANNED: { background: badgeTint("#BE185D"), text: "#BE185D" },
  WATCHING: { background: badgeTint("#2563EB"), text: "#2563EB" }
};

const ratingColors = ["#DC2626", "#EA580C", "#F97316", "#F59E0B", "#D97706", "#84CC16", "#65A30D", "#16A34A", "#15803D", "#047857"];

function ratingBadgeColors(rating: number | null): BadgeColors {
  if (!rating) return { background: badgeTint("#6E7485"), text: "#6E7485" };

  const color = ratingColors[Math.max(1, Math.min(10, rating)) - 1];
  return {
    background: badgeTint(color),
    text: color
  };
}

function formFromItem(item: WatchItem): WatchItemForm {
  return {
    mediaType: item.mediaType,
    notes: item.notes ?? "",
    platform: item.platform ?? "",
    rating: item.rating ? `${item.rating}` : "",
    releaseDate: toDateInput(item.releaseDate),
    status: item.status,
    title: item.title
  };
}

function toItemInput(form: WatchItemForm): CreateWatchItemInput {
  return {
    mediaType: form.mediaType,
    notes: form.notes.trim() || undefined,
    platform: form.platform.trim() || undefined,
    rating: toNumber(form.rating),
    releaseDate: toApiDate(form.releaseDate),
    status: form.status,
    title: form.title.trim()
  };
}

function toDateInput(value: string | null) {
  return value ? value.slice(0, 10) : "";
}

function toApiDate(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.includes("T")) return trimmed;

  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function toNumber(value: string) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function startOfDay(value: Date | string) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function isUpcoming(item: WatchItem) {
  if (!item.releaseDate) return false;
  return startOfDay(item.releaseDate).getTime() > startOfDay(new Date()).getTime();
}

function formatDate(value: string | null) {
  if (!value) return "Ohne Release Date";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);

  return date.toLocaleDateString("de-DE", { day: "2-digit", month: "long", year: "numeric" });
}

function toIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateInput(value: string) {
  if (!value) return new Date();
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return new Date();
  return new Date(year, month - 1, day);
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function buildCalendarDays(month: Date) {
  const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const start = new Date(firstOfMonth);
  start.setDate(firstOfMonth.getDate() - startOffset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);

    return {
      date,
      inMonth: date.getMonth() === month.getMonth(),
      iso: toIsoDate(date)
    };
  });
}

function getProgress(item: WatchItem) {
  const episodes = item.seasons.flatMap((season) => season.episodes);
  return {
    total: episodes.length,
    watched: episodes.filter((episode) => episode.watched).length
  };
}

function sortItems(items: WatchItem[]) {
  return [...items].sort((a, b) => {
    if (a.releaseDate && b.releaseDate) return new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime();
    if (a.releaseDate) return -1;
    if (b.releaseDate) return 1;
    return a.title.localeCompare(b.title);
  });
}

export function WatchlistScreen() {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const [activeFilter, setActiveFilter] = useState<WatchFilter>("UPCOMING");
  const [activeMediaFilter, setActiveMediaFilter] = useState<MediaSubFilter>("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<WatchItemForm>(emptyItemForm);
  const [selectedItem, setSelectedItem] = useState<WatchItem | null>(null);
  const [editingItem, setEditingItem] = useState<WatchItem | null>(null);
  const [editForm, setEditForm] = useState<WatchItemForm>(emptyItemForm);
  const [seasonForms, setSeasonForms] = useState<Record<string, SeasonForm>>({});
  const [episodeForms, setEpisodeForms] = useState<Record<string, EpisodeForm>>({});

  const items = useQuery({
    enabled: Boolean(token && userId),
    queryFn: () => watchlistApi.list(token),
    queryKey: ["watchlist", userId]
  });

  useEffect(() => {
    if (!selectedItem || !items.data) return;
    setSelectedItem(items.data.find((item) => item.id === selectedItem.id) ?? null);
  }, [items.data, selectedItem?.id]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["watchlist"] });

  const createMutation = useMutation({
    mutationFn: () => watchlistApi.create(token, toItemInput(createForm)),
    onError: (error) => Alert.alert("Eintrag konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      setCreateForm(emptyItemForm);
      setCreateOpen(false);
      invalidate();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ form, item }: { form: WatchItemForm; item: WatchItem }) => watchlistApi.update(token, item.id, toItemInput(form)),
    onError: (error) => Alert.alert("Eintrag konnte nicht gespeichert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (updatedItem) => {
      setEditingItem(null);
      setSelectedItem(updatedItem);
      invalidate();
    }
  });

  const removeMutation = useMutation({
    mutationFn: (item: WatchItem) => watchlistApi.remove(token, item.id),
    onError: (error) => Alert.alert("Eintrag konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: () => {
      setSelectedItem(null);
      invalidate();
    }
  });

  const createSeasonMutation = useMutation({
    mutationFn: ({ input, itemId }: { input: CreateWatchSeasonInput; itemId: string }) => watchlistApi.createSeason(token, itemId, input),
    onError: (error) => Alert.alert("Staffel konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (_season, variables) => {
      setSeasonForms((current) => ({ ...current, [variables.itemId]: emptySeasonForm }));
      invalidate();
    }
  });

  const removeSeasonMutation = useMutation({
    mutationFn: (season: WatchSeason) => watchlistApi.removeSeason(token, season.id),
    onError: (error) => Alert.alert("Staffel konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: invalidate
  });

  const createEpisodeMutation = useMutation({
    mutationFn: ({ input, seasonId }: { input: CreateWatchEpisodeInput; seasonId: string }) =>
      watchlistApi.createEpisode(token, seasonId, input),
    onError: (error) => Alert.alert("Episode konnte nicht erstellt werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: (_episode, variables) => {
      setEpisodeForms((current) => ({ ...current, [variables.seasonId]: emptyEpisodeForm }));
      invalidate();
    }
  });

  const updateEpisodeMutation = useMutation({
    mutationFn: ({ episode, watched }: { episode: WatchEpisode; watched: boolean }) => watchlistApi.updateEpisode(token, episode.id, { watched }),
    onError: (error) => Alert.alert("Episode konnte nicht aktualisiert werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: invalidate
  });

  const removeEpisodeMutation = useMutation({
    mutationFn: (episode: WatchEpisode) => watchlistApi.removeEpisode(token, episode.id),
    onError: (error) => Alert.alert("Episode konnte nicht gelöscht werden", error instanceof Error ? error.message : "Fehler"),
    onSuccess: invalidate
  });

  const filteredItems = useMemo(() => {
    const data = items.data ?? [];
    const filtered =
      activeFilter === "UPCOMING"
        ? data.filter(isUpcoming)
        : activeMediaFilter === "ALL"
          ? data
          : data.filter((item) => item.mediaType === activeMediaFilter);
    return sortItems(filtered);
  }, [activeFilter, activeMediaFilter, items.data]);

  const sectionedItems = useMemo(
    () =>
      mediaSections.map((section) => ({
        ...section,
        items: filteredItems.filter((item) => item.mediaType === section.value)
      })),
    [filteredItems]
  );

  const tabCounts = useMemo(() => {
    const data = items.data ?? [];
    return {
      ALL: data.length,
      UPCOMING: data.filter(isUpcoming).length
    };
  }, [items.data]);

  const mediaTabCounts = useMemo(() => {
    const data = items.data ?? [];
    return {
      ALL: data.length,
      ANIME: data.filter((item) => item.mediaType === "ANIME").length,
      MOVIE: data.filter((item) => item.mediaType === "MOVIE").length,
      SERIES: data.filter((item) => item.mediaType === "SERIES").length
    };
  }, [items.data]);

  const addSeason = (item: WatchItem) => {
    const form = seasonForms[item.id] ?? emptySeasonForm;
    const seasonNumber = toNumber(form.seasonNumber);
    if (!seasonNumber) return;

    createSeasonMutation.mutate({
      input: {
        releaseDate: toApiDate(form.releaseDate),
        seasonNumber,
        title: form.title.trim() || undefined
      },
      itemId: item.id
    });
  };

  const addEpisode = (season: WatchSeason) => {
    const form = episodeForms[season.id] ?? emptyEpisodeForm;
    const episodeNumber = toNumber(form.episodeNumber);
    if (!episodeNumber) return;

    createEpisodeMutation.mutate({
      input: {
        episodeNumber,
        releaseDate: toApiDate(form.releaseDate),
        title: form.title.trim() || undefined
      },
      seasonId: season.id
    });
  };

  if (items.isLoading) return <StateView title="Watchlist wird geladen" type="loading" />;
  if (items.isError) return <StateView message={items.error.message} title="Watchlist konnte nicht geladen werden" type="error" />;

  return (
    <>
      <Screen scroll={false}>
        <View style={styles.root}>
          <View style={styles.header}>
            <View style={[styles.titleIcon, { backgroundColor: colors.primary }]}>
              <Tv color="#FFFFFF" size={18} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>Watchlist</Text>
          </View>

          <View style={styles.filterGrid}>
            {filterTabs.map((tab) => {
              const active = activeFilter === tab.key;
              const Icon = tab.Icon;

              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveFilter(tab.key)}
                  style={[
                    styles.filterTab,
                    {
                      backgroundColor: active ? colors.card : "transparent",
                      borderColor: active ? colors.border : "transparent"
                    }
                  ]}
                >
                  <Icon color={active ? colors.primary : colors.muted} size={15} />
                  <Text numberOfLines={1} style={[styles.filterLabel, { color: active ? colors.text : colors.muted }]}>
                    {tab.label}
                  </Text>
                  <Text style={[styles.filterCount, { color: active ? colors.primary : colors.muted }]}>{tabCounts[tab.key]}</Text>
                </Pressable>
              );
            })}
          </View>

          {activeFilter === "ALL" ? (
            <View style={styles.subFilterRow}>
              {mediaSubTabs.map((tab) => {
                const active = activeMediaFilter === tab.value;

                return (
                  <Pressable
                    key={tab.value}
                    onPress={() => setActiveMediaFilter(tab.value)}
                    style={[
                      styles.subFilterTab,
                      {
                        backgroundColor: active ? colors.card : "transparent",
                        borderColor: active ? colors.border : "transparent"
                      }
                    ]}
                  >
                    <Text style={[styles.subFilterText, { color: active ? colors.text : colors.muted }]}>{tab.label}</Text>
                    <Text style={[styles.subFilterCount, { color: active ? colors.primary : colors.muted }]}>{mediaTabCounts[tab.value]}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false} style={styles.list}>
            {filteredItems.length ? (
              activeFilter === "ALL" && activeMediaFilter === "ALL" ? (
                sectionedItems.map((section) =>
                  section.items.length ? (
                    <View key={section.value} style={styles.mediaSection}>
                      <View style={styles.mediaSectionHeader}>
                        <Text style={[styles.mediaSectionTitle, { color: colors.text }]}>{section.label}</Text>
                        <Text style={[styles.mediaSectionCount, { color: colors.muted }]}>{section.items.length}</Text>
                      </View>
                      {section.items.map((item) => (
                        <WatchListRow key={item.id} item={item} onPress={() => setSelectedItem(item)} />
                      ))}
                    </View>
                  ) : null
                )
              ) : (
                filteredItems.map((item) => <WatchListRow key={item.id} item={item} onPress={() => setSelectedItem(item)} />)
              )
            ) : (
              <View style={styles.emptyState}>
                <View style={[styles.emptyIcon, { backgroundColor: colors.accentSoft }]}>
                  <Tv color={colors.primary} size={30} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>Keine Einträge</Text>
                <Text style={[styles.emptyText, { color: colors.muted }]}>Tippe auf + und füge einen Titel hinzu.</Text>
              </View>
            )}
            <View style={styles.bottomSpacer} />
          </ScrollView>

          <Pressable onPress={() => setCreateOpen(true)} style={[styles.fab, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
            <Plus color="#FFFFFF" size={24} />
          </Pressable>
        </View>
      </Screen>

      <WatchItemFormSheet
        form={createForm}
        loading={createMutation.isPending}
        onChange={setCreateForm}
        onClose={() => setCreateOpen(false)}
        onSubmit={() => createMutation.mutate()}
        submitLabel="Eintrag anlegen"
        title="Neuer Eintrag"
        visible={createOpen}
      />

      <WatchItemFormSheet
        form={editForm}
        loading={updateMutation.isPending}
        onChange={setEditForm}
        onClose={() => setEditingItem(null)}
        onSubmit={() => {
          if (editingItem) updateMutation.mutate({ form: editForm, item: editingItem });
        }}
        submitLabel="Änderungen speichern"
        title="Eintrag bearbeiten"
        visible={Boolean(editingItem)}
      />

      <WatchDetailSheet
        episodeForms={episodeForms}
        item={selectedItem}
        loading={removeMutation.isPending || createSeasonMutation.isPending || createEpisodeMutation.isPending}
        onAddEpisode={addEpisode}
        onAddSeason={addSeason}
        onClose={() => setSelectedItem(null)}
        onDelete={(item) => removeMutation.mutate(item)}
        onDeleteEpisode={(episode) => removeEpisodeMutation.mutate(episode)}
        onDeleteSeason={(season) => removeSeasonMutation.mutate(season)}
        onEdit={(item) => {
          setEditForm(formFromItem(item));
          setEditingItem(item);
        }}
        onEpisodeFormChange={(seasonId, patch) =>
          setEpisodeForms((current) => ({ ...current, [seasonId]: { ...(current[seasonId] ?? emptyEpisodeForm), ...patch } }))
        }
        onSeasonFormChange={(itemId, patch) =>
          setSeasonForms((current) => ({ ...current, [itemId]: { ...(current[itemId] ?? emptySeasonForm), ...patch } }))
        }
        onToggleEpisode={(episode) => updateEpisodeMutation.mutate({ episode, watched: !episode.watched })}
        seasonForms={seasonForms}
      />
    </>
  );
}

function WatchListRow({ item, onPress }: { item: WatchItem; onPress: () => void }) {
  const colors = useThemeColors();
  const mediaColors = mediaBadgeColors[item.mediaType];
  const ratingColorsForItem = ratingBadgeColors(item.rating);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.listRow,
        {
          backgroundColor: pressed ? colors.input : colors.card,
          borderColor: colors.border
        }
      ]}
    >
      <View style={styles.rowBody}>
        <Text numberOfLines={1} style={[styles.rowTitle, { color: colors.text }]}>
          {item.title}
        </Text>
        {item.releaseDate ? (
          <View style={styles.rowMeta}>
            <Calendar color={colors.primary} size={13} />
            <Text numberOfLines={1} style={[styles.rowDate, { color: colors.textSoft }]}>
              {formatDate(item.releaseDate)}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.badgeColumn}>
        <View style={[styles.badge, { backgroundColor: mediaColors.background }]}>
          <Text style={[styles.badgeText, { color: mediaColors.text }]}>{mediaLabels[item.mediaType]}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: ratingColorsForItem.background }]}>
          {item.rating ? <Star color={ratingColorsForItem.text} fill={ratingColorsForItem.text} size={12} /> : null}
          <Text style={[styles.badgeText, { color: ratingColorsForItem.text }]}>{item.rating ? `${item.rating}/10` : "Rating -"}</Text>
        </View>
      </View>
      <ChevronRight color={colors.muted} opacity={0.4} size={16} />
    </Pressable>
  );
}

function WatchItemFormSheet({
  form,
  loading,
  onChange,
  onClose,
  onSubmit,
  submitLabel,
  title,
  visible
}: {
  form: WatchItemForm;
  loading: boolean;
  onChange: (form: WatchItemForm) => void;
  onClose: () => void;
  onSubmit: () => void;
  submitLabel: string;
  title: string;
  visible: boolean;
}) {
  const colors = useThemeColors();
  const canSubmit = form.title.trim().length > 0;

  return (
    <BottomSheet onClose={onClose} visible={visible}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        <SheetHeader kicker="Watchlist" title={title} onClose={onClose} />

        <InputGroup label="Titel">
          <TextInput
            autoFocus
            onChangeText={(value) => onChange({ ...form, title: value })}
            placeholder="z.B. Dune: Part Three"
            placeholderTextColor={colors.muted}
            style={[styles.textInput, { backgroundColor: colors.input, color: colors.text }]}
            value={form.title}
          />
        </InputGroup>

        <InputGroup label="Typ">
          <OptionRow
            getColors={(value) => mediaBadgeColors[value]}
            options={mediaOptions}
            value={form.mediaType}
            onChange={(mediaType) => onChange({ ...form, mediaType })}
          />
        </InputGroup>

        <InputGroup label="Status">
          <OptionRow
            getColors={(value) => statusBadgeColors[value]}
            options={statusOptions}
            value={form.status}
            onChange={(status) => onChange({ ...form, status })}
          />
        </InputGroup>

        <View style={styles.fieldRow}>
          <InputGroup label="Release Date" style={styles.rowField}>
            <CalendarDateField onChange={(value) => onChange({ ...form, releaseDate: value })} value={form.releaseDate} />
          </InputGroup>
          <InputGroup label="Rating" style={styles.smallField}>
            <TextInput
              keyboardType="number-pad"
              maxLength={2}
              onChangeText={(value) => onChange({ ...form, rating: value.replace(/\D/g, "") })}
              placeholder="1-10"
              placeholderTextColor={colors.muted}
              style={[styles.textInput, styles.centerInput, { backgroundColor: colors.input, color: colors.text }]}
              value={form.rating}
            />
          </InputGroup>
        </View>

        <InputGroup label="Plattform">
          <TextInput
            onChangeText={(value) => onChange({ ...form, platform: value })}
            placeholder="Netflix, Crunchyroll, Kino..."
            placeholderTextColor={colors.muted}
            style={[styles.textInput, { backgroundColor: colors.input, color: colors.text }]}
            value={form.platform}
          />
        </InputGroup>

        <InputGroup label="Notizen">
          <TextInput
            multiline
            onChangeText={(value) => onChange({ ...form, notes: value })}
            placeholder="Kurze Notiz..."
            placeholderTextColor={colors.muted}
            style={[styles.textArea, { backgroundColor: colors.input, color: colors.text }]}
            textAlignVertical="top"
            value={form.notes}
          />
        </InputGroup>

        <Pressable
          disabled={!canSubmit || loading}
          onPress={onSubmit}
          style={({ pressed }) => [
            styles.submitButton,
            {
              backgroundColor: colors.primary,
              opacity: !canSubmit || loading ? 0.45 : pressed ? 0.78 : 1
            }
          ]}
        >
          <Save color="#FFFFFF" size={18} />
          <Text style={styles.submitText}>{loading ? "Wird gespeichert..." : submitLabel}</Text>
        </Pressable>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function WatchDetailSheet({
  episodeForms,
  item,
  loading,
  onAddEpisode,
  onAddSeason,
  onClose,
  onDelete,
  onDeleteEpisode,
  onDeleteSeason,
  onEdit,
  onEpisodeFormChange,
  onSeasonFormChange,
  onToggleEpisode,
  seasonForms
}: {
  episodeForms: Record<string, EpisodeForm>;
  item: WatchItem | null;
  loading: boolean;
  onAddEpisode: (season: WatchSeason) => void;
  onAddSeason: (item: WatchItem) => void;
  onClose: () => void;
  onDelete: (item: WatchItem) => void;
  onDeleteEpisode: (episode: WatchEpisode) => void;
  onDeleteSeason: (season: WatchSeason) => void;
  onEdit: (item: WatchItem) => void;
  onEpisodeFormChange: (seasonId: string, patch: Partial<EpisodeForm>) => void;
  onSeasonFormChange: (itemId: string, patch: Partial<SeasonForm>) => void;
  onToggleEpisode: (episode: WatchEpisode) => void;
  seasonForms: Record<string, SeasonForm>;
}) {
  const colors = useThemeColors();
  const [seasonFormOpen, setSeasonFormOpen] = useState(false);
  const [activeDetailTab, setActiveDetailTab] = useState<DetailTab>("GENERAL");

  useEffect(() => {
    setActiveDetailTab("GENERAL");
    setSeasonFormOpen(false);
  }, [item?.id, item?.mediaType]);

  if (!item) return null;

  const progress = getProgress(item);
  const seasonForm = seasonForms[item.id] ?? emptySeasonForm;
  const showEpisodes = item.mediaType !== "MOVIE";

  return (
    <BottomSheet onClose={onClose} visible={Boolean(item)}>
      <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
        <View style={styles.detailHeader}>
          <View style={styles.detailTitleBlock}>
            <Text style={[styles.detailKicker, { color: colors.muted }]}>{mediaLabels[item.mediaType]}</Text>
            <Text style={[styles.detailTitle, { color: colors.text }]}>{item.title}</Text>
          </View>
          <View style={styles.detailActions}>
            <Pressable onPress={() => onEdit(item)} style={[styles.iconButton, { backgroundColor: colors.input }]}>
              <Pencil color={colors.textSoft} size={15} />
            </Pressable>
            <Pressable disabled={loading} onPress={() => onDelete(item)} style={[styles.iconButton, { backgroundColor: colors.dangerSoft }]}>
              <Trash2 color={colors.danger} size={15} />
            </Pressable>
            <Pressable onPress={onClose} style={[styles.iconButton, { backgroundColor: colors.input }]}>
              <X color={colors.muted} size={15} />
            </Pressable>
          </View>
        </View>

        {showEpisodes ? (
          <View style={[styles.detailTabRow, { backgroundColor: colors.input }]}>
            <Pressable
              onPress={() => setActiveDetailTab("GENERAL")}
              style={[
                styles.detailTab,
                activeDetailTab === "GENERAL" && { backgroundColor: colors.card }
              ]}
            >
              <Text style={[styles.detailTabText, { color: activeDetailTab === "GENERAL" ? colors.text : colors.muted }]}>Allgemein</Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveDetailTab("SEASONS")}
              style={[
                styles.detailTab,
                activeDetailTab === "SEASONS" && { backgroundColor: colors.card }
              ]}
            >
              <Text style={[styles.detailTabText, { color: activeDetailTab === "SEASONS" ? colors.text : colors.muted }]}>Staffeln</Text>
            </Pressable>
          </View>
        ) : null}

        {activeDetailTab === "GENERAL" ? (
          <>
            <View style={styles.detailList}>
              <DetailListRow badgeColors={statusBadgeColors[item.status]} label="Status" value={statusLabels[item.status]} />
              <DetailListRow label="Typ" value={mediaLabels[item.mediaType]} />
              <DetailListRow label="Release Date" value={formatDate(item.releaseDate)} />
              <DetailListRow label="Rating" value={item.rating ? `${item.rating}/10` : "-"} />
              <DetailListRow label="Plattform" value={item.platform || "-"} />
              {showEpisodes ? <DetailListRow label="Folgen" value={`${progress.watched}/${progress.total}`} /> : null}
            </View>

            {item.notes ? (
              <View style={styles.detailCopy}>
                <Text style={[styles.detailNotes, { color: colors.textSoft }]}>{item.notes}</Text>
              </View>
            ) : null}
          </>
        ) : null}

        {showEpisodes && activeDetailTab === "SEASONS" ? (
          <>
            {item.seasons.length ? (
              item.seasons.map((season) => (
                <SeasonBlock
                  key={season.id}
                  episodeForm={episodeForms[season.id] ?? emptyEpisodeForm}
                  loading={loading}
                  onAddEpisode={() => onAddEpisode(season)}
                  onDeleteEpisode={onDeleteEpisode}
                  onDeleteSeason={() => onDeleteSeason(season)}
                  onEpisodeFormChange={(patch) => onEpisodeFormChange(season.id, patch)}
                  onToggleEpisode={onToggleEpisode}
                  season={season}
                />
              ))
            ) : (
              <Text style={[styles.emptySheetText, { color: colors.muted }]}>Noch keine Staffeln angelegt.</Text>
            )}

            {seasonFormOpen ? (
              <View style={[styles.optionalForm, { backgroundColor: colors.input }]}>
                <View style={styles.fieldRow}>
                  <TextInput
                    keyboardType="number-pad"
                    onChangeText={(value) => onSeasonFormChange(item.id, { seasonNumber: value.replace(/\D/g, "") })}
                    placeholder="S"
                    placeholderTextColor={colors.muted}
                    style={[styles.textInput, styles.seasonNumberInput, { backgroundColor: colors.card, color: colors.text }]}
                    value={seasonForm.seasonNumber}
                  />
                  <TextInput
                    onChangeText={(value) => onSeasonFormChange(item.id, { title: value })}
                    placeholder="Staffel Titel"
                    placeholderTextColor={colors.muted}
                    style={[styles.textInput, styles.rowField, { backgroundColor: colors.card, color: colors.text }]}
                    value={seasonForm.title}
                  />
                </View>
                <View style={styles.fieldRow}>
                  <CalendarDateField
                    containerStyle={[styles.rowField, { backgroundColor: colors.card }]}
                    onChange={(value) => onSeasonFormChange(item.id, { releaseDate: value })}
                    placeholder="Release wählen"
                    value={seasonForm.releaseDate}
                  />
                  <Pressable
                    disabled={!toNumber(seasonForm.seasonNumber) || loading}
                    onPress={() => {
                      onAddSeason(item);
                      setSeasonFormOpen(false);
                    }}
                    style={[styles.inlineAddButton, { backgroundColor: colors.primary, opacity: !toNumber(seasonForm.seasonNumber) ? 0.45 : 1 }]}
                  >
                    <Plus color="#FFFFFF" size={18} />
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable onPress={() => setSeasonFormOpen(true)} style={[styles.optionalAddButton, { backgroundColor: colors.input }]}>
                <Plus color={colors.primary} size={16} />
                <Text style={[styles.optionalAddText, { color: colors.primary }]}>Staffel hinzufügen</Text>
              </Pressable>
            )}
          </>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

function SeasonBlock({
  episodeForm,
  loading,
  onAddEpisode,
  onDeleteEpisode,
  onDeleteSeason,
  onEpisodeFormChange,
  onToggleEpisode,
  season
}: {
  episodeForm: EpisodeForm;
  loading: boolean;
  onAddEpisode: () => void;
  onDeleteEpisode: (episode: WatchEpisode) => void;
  onDeleteSeason: () => void;
  onEpisodeFormChange: (patch: Partial<EpisodeForm>) => void;
  onToggleEpisode: (episode: WatchEpisode) => void;
  season: WatchSeason;
}) {
  const colors = useThemeColors();
  const watched = season.episodes.filter((episode) => episode.watched).length;
  const [episodeFormOpen, setEpisodeFormOpen] = useState(false);

  return (
    <View style={[styles.seasonBlock, { borderColor: colors.border }]}>
      <View style={styles.seasonHeader}>
        <View style={styles.rowBody}>
          <Text style={[styles.seasonTitle, { color: colors.text }]}>
            S{season.seasonNumber}{season.title ? ` - ${season.title}` : ""}
          </Text>
          <Text style={[styles.seasonMeta, { color: colors.muted }]}>
            {watched}/{season.episodes.length} Episoden{season.releaseDate ? ` - ${formatDate(season.releaseDate)}` : ""}
          </Text>
        </View>
        <Pressable disabled={loading} onPress={onDeleteSeason} style={[styles.smallIconButton, { backgroundColor: colors.dangerSoft }]}>
          <Trash2 color={colors.danger} size={14} />
        </Pressable>
      </View>

      {season.episodes.map((episode) => (
        <EpisodeRow
          key={episode.id}
          episode={episode}
          onDelete={() => onDeleteEpisode(episode)}
          onToggle={() => onToggleEpisode(episode)}
        />
      ))}

      {episodeFormOpen ? (
        <View style={[styles.optionalForm, { backgroundColor: colors.input }]}>
          <View style={styles.fieldRow}>
            <TextInput
              keyboardType="number-pad"
              onChangeText={(value) => onEpisodeFormChange({ episodeNumber: value.replace(/\D/g, "") })}
              placeholder="E"
              placeholderTextColor={colors.muted}
              style={[styles.textInput, styles.seasonNumberInput, { backgroundColor: colors.card, color: colors.text }]}
              value={episodeForm.episodeNumber}
            />
            <TextInput
              onChangeText={(value) => onEpisodeFormChange({ title: value })}
              placeholder="Episode Titel"
              placeholderTextColor={colors.muted}
              style={[styles.textInput, styles.rowField, { backgroundColor: colors.card, color: colors.text }]}
              value={episodeForm.title}
            />
          </View>
          <View style={styles.fieldRow}>
            <CalendarDateField
              containerStyle={[styles.rowField, { backgroundColor: colors.card }]}
              onChange={(value) => onEpisodeFormChange({ releaseDate: value })}
              placeholder="Release wählen"
              value={episodeForm.releaseDate}
            />
            <Pressable
              disabled={!toNumber(episodeForm.episodeNumber) || loading}
              onPress={() => {
                onAddEpisode();
                setEpisodeFormOpen(false);
              }}
              style={[styles.inlineAddButton, { backgroundColor: colors.primary, opacity: !toNumber(episodeForm.episodeNumber) ? 0.45 : 1 }]}
            >
              <Plus color="#FFFFFF" size={18} />
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable onPress={() => setEpisodeFormOpen(true)} style={[styles.optionalAddButton, { backgroundColor: colors.input }]}>
          <Plus color={colors.primary} size={16} />
          <Text style={[styles.optionalAddText, { color: colors.primary }]}>Episode hinzufügen</Text>
        </Pressable>
      )}
    </View>
  );
}

function EpisodeRow({ episode, onDelete, onToggle }: { episode: WatchEpisode; onDelete: () => void; onToggle: () => void }) {
  const colors = useThemeColors();
  const StatusIcon = episode.watched ? CheckCircle2 : Circle;

  return (
    <View style={styles.episodeRow}>
      <Pressable hitSlop={8} onPress={onToggle}>
        <StatusIcon color={episode.watched ? colors.success : colors.muted} size={18} />
      </Pressable>
      <View style={styles.rowBody}>
        <Text numberOfLines={1} style={[styles.episodeTitle, { color: episode.watched ? colors.muted : colors.text }, episode.watched && styles.watchedText]}>
          E{episode.episodeNumber} - {episode.title}
        </Text>
        {episode.releaseDate ? <Text style={[styles.seasonMeta, { color: colors.muted }]}>{formatDate(episode.releaseDate)}</Text> : null}
      </View>
      <Pressable onPress={onDelete} style={[styles.smallIconButton, { backgroundColor: colors.dangerSoft }]}>
        <Trash2 color={colors.danger} size={14} />
      </Pressable>
    </View>
  );
}

function SheetHeader({ kicker, onClose, title }: { kicker: string; onClose: () => void; title: string }) {
  const colors = useThemeColors();

  return (
    <View style={styles.sheetHeader}>
      <View>
        <Text style={[styles.sheetKicker, { color: colors.muted }]}>{kicker}</Text>
        <Text style={[styles.sheetTitle, { color: colors.text }]}>{title}</Text>
      </View>
      <Pressable onPress={onClose} style={[styles.iconButton, { backgroundColor: colors.input }]}>
        <X color={colors.muted} size={15} />
      </Pressable>
    </View>
  );
}

function InputGroup({ children, label, style }: { children: React.ReactNode; label: string; style?: StyleProp<ViewStyle> }) {
  const colors = useThemeColors();

  return (
    <View style={[styles.inputGroup, style]}>
      <Text style={[styles.inputLabel, { color: colors.textSoft }]}>{label}</Text>
      {children}
    </View>
  );
}

function CalendarDateField({
  containerStyle,
  onChange,
  placeholder = "Datum wählen",
  value
}: {
  containerStyle?: StyleProp<ViewStyle>;
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
}) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[styles.calendarField, { backgroundColor: colors.input }, containerStyle]}
      >
        <Calendar color={value ? colors.primary : colors.muted} size={16} />
        <Text numberOfLines={1} style={[styles.calendarFieldText, { color: value ? colors.text : colors.muted }]}>
          {value ? formatDate(value) : placeholder}
        </Text>
        {value ? (
          <Pressable
            hitSlop={8}
            onPress={(event) => {
              event.stopPropagation();
              onChange("");
            }}
          >
            <X color={colors.muted} size={14} />
          </Pressable>
        ) : null}
      </Pressable>
      <DatePickerModal onChange={onChange} onClose={() => setOpen(false)} value={value} visible={open} />
    </>
  );
}

function DatePickerModal({
  onChange,
  onClose,
  value,
  visible
}: {
  onChange: (value: string) => void;
  onClose: () => void;
  value: string;
  visible: boolean;
}) {
  const colors = useThemeColors();
  const [visibleMonth, setVisibleMonth] = useState(() => parseDateInput(value));
  const todayIso = toIsoDate(new Date());
  const days = useMemo(() => buildCalendarDays(visibleMonth), [visibleMonth]);

  useEffect(() => {
    if (visible) setVisibleMonth(parseDateInput(value));
  }, [value, visible]);

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.calendarModalRoot}>
        <Pressable onPress={onClose} style={styles.calendarBackdrop} />
        <View style={[styles.calendarCard, { backgroundColor: colors.card }]}>
          <View style={styles.calendarHeader}>
            <Pressable onPress={() => setVisibleMonth((current) => addMonths(current, -1))} style={[styles.calendarNav, { backgroundColor: colors.input }]}>
              <ChevronLeft color={colors.text} size={17} />
            </Pressable>
            <Text style={[styles.calendarTitle, { color: colors.text }]}>
              {visibleMonth.toLocaleDateString("de-DE", { month: "long", year: "numeric" })}
            </Text>
            <Pressable onPress={() => setVisibleMonth((current) => addMonths(current, 1))} style={[styles.calendarNav, { backgroundColor: colors.input }]}>
              <ChevronRight color={colors.text} size={17} />
            </Pressable>
          </View>

          <View style={styles.weekdayGrid}>
            {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((day) => (
              <Text key={day} style={[styles.weekdayText, { color: colors.muted }]}>
                {day}
              </Text>
            ))}
          </View>

          <View style={styles.calendarGrid}>
            {days.map((day) => {
              const selected = value === day.iso;
              const today = todayIso === day.iso;

              return (
                <Pressable
                  key={day.iso}
                  onPress={() => {
                    onChange(day.iso);
                    onClose();
                  }}
                  style={[
                    styles.calendarDay,
                    {
                      backgroundColor: selected ? colors.primary : today ? colors.accentSoft : "transparent",
                      opacity: day.inMonth ? 1 : 0.35
                    }
                  ]}
                >
                  <Text style={[styles.calendarDayText, { color: selected ? "#FFFFFF" : today ? colors.primary : colors.text }]}>
                    {day.date.getDate()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.calendarFooter, { borderColor: colors.border }]}>
            <Pressable
              onPress={() => {
                onChange("");
                onClose();
              }}
              style={[styles.calendarFooterButton, { backgroundColor: colors.input }]}
            >
              <Text style={[styles.calendarFooterText, { color: colors.muted }]}>Leeren</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onChange(todayIso);
                onClose();
              }}
              style={[styles.calendarFooterButton, { backgroundColor: colors.accentSoft }]}
            >
              <Text style={[styles.calendarFooterText, { color: colors.primary }]}>Heute</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function OptionRow<T extends string>({
  getColors,
  onChange,
  options,
  value
}: {
  getColors?: (value: T) => BadgeColors;
  onChange: (value: T) => void;
  options: { label: string; value: T }[];
  value: T;
}) {
  const colors = useThemeColors();

  return (
    <View style={styles.optionRow}>
      {options.map((option) => {
        const active = option.value === value;
        const optionColors = getColors?.(option.value);
        const activeTextColor = optionColors?.text ?? colors.primary;
        const activeBackgroundColor = optionColors?.background ?? colors.accentSoft;

        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[
              styles.optionButton,
              {
                backgroundColor: active ? activeBackgroundColor : colors.input,
                borderColor: active ? activeTextColor : colors.border
              }
            ]}
          >
            {active ? <Check color={activeTextColor} size={13} /> : null}
            <Text style={[styles.optionText, { color: active ? activeTextColor : colors.text }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function DetailListRow({ badgeColors, label, value }: { badgeColors?: BadgeColors; label: string; value: string }) {
  const colors = useThemeColors();

  return (
    <View style={styles.detailListRow}>
      <Text style={[styles.detailListLabel, { color: colors.muted }]}>{label}</Text>
      {badgeColors ? (
        <View style={[styles.statusBadge, { backgroundColor: badgeColors.background }]}>
          <Text style={[styles.statusBadgeText, { color: badgeColors.text }]}>{value}</Text>
        </View>
      ) : (
        <Text numberOfLines={1} style={[styles.detailListValue, { color: colors.text }]}>
          {value}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    borderRadius: 999,
    flexDirection: "row",
    gap: 4,
    justifyContent: "center",
    minWidth: 62,
    paddingHorizontal: 8,
    paddingVertical: 5
  },
  badgeColumn: {
    alignItems: "flex-end",
    gap: 6
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "900"
  },
  bottomSpacer: {
    height: 108
  },
  centerInput: {
    textAlign: "center"
  },
  calendarBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.36)"
  },
  calendarCard: {
    borderRadius: 24,
    elevation: 10,
    padding: 16,
    shadowColor: "#000000",
    shadowOffset: { height: 12, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    width: "88%"
  },
  calendarDay: {
    alignItems: "center",
    borderRadius: 12,
    height: 40,
    justifyContent: "center",
    width: "14.285%"
  },
  calendarDayText: {
    fontSize: 14,
    fontWeight: "900"
  },
  calendarField: {
    alignItems: "center",
    borderRadius: 16,
    flexDirection: "row",
    gap: 9,
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  calendarFieldText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "800"
  },
  calendarFooter: {
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    paddingTop: 12
  },
  calendarFooterButton: {
    alignItems: "center",
    borderRadius: 14,
    flex: 1,
    height: 42,
    justifyContent: "center"
  },
  calendarFooterText: {
    fontSize: 13,
    fontWeight: "900"
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 4
  },
  calendarHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14
  },
  calendarModalRoot: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center"
  },
  calendarNav: {
    alignItems: "center",
    borderRadius: 13,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  calendarTitle: {
    fontSize: 17,
    fontWeight: "900",
    textTransform: "capitalize"
  },
  compactForm: {
    gap: 8
  },
  detailActions: {
    flexDirection: "row",
    gap: 8
  },
  detailCopy: {
    gap: 6
  },
  detailHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between"
  },
  detailKicker: {
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  detailList: {
    gap: 10
  },
  detailListLabel: {
    fontSize: 13,
    fontWeight: "800"
  },
  detailListRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    minHeight: 28
  },
  detailListValue: {
    fontSize: 14,
    fontWeight: "900",
    flexShrink: 1
  },
  detailNotes: {
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20
  },
  detailTab: {
    alignItems: "center",
    borderRadius: 13,
    flex: 1,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 12
  },
  detailTabRow: {
    borderRadius: 16,
    flexDirection: "row",
    gap: 4,
    padding: 4
  },
  detailTabText: {
    fontSize: 13,
    fontWeight: "900"
  },
  detailTitle: {
    fontSize: 24,
    fontWeight: "900",
    lineHeight: 30
  },
  detailTitleBlock: {
    flex: 1,
    gap: 2
  },
  divider: {
    height: 1
  },
  emptyIcon: {
    alignItems: "center",
    borderRadius: 24,
    height: 64,
    justifyContent: "center",
    marginBottom: 2,
    width: 64
  },
  emptySheetText: {
    fontSize: 14,
    fontWeight: "800"
  },
  emptyState: {
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 56
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center"
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "900"
  },
  episodeRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 36
  },
  episodeTitle: {
    fontSize: 14,
    fontWeight: "800"
  },
  fab: {
    alignItems: "center",
    borderRadius: 18,
    bottom: -14,
    elevation: 8,
    height: 56,
    justifyContent: "center",
    position: "absolute",
    right: 16,
    shadowOffset: { height: 10, width: 0 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    width: 56
  },
  fieldRow: {
    flexDirection: "row",
    gap: 10
  },
  filterCount: {
    fontSize: 11,
    fontWeight: "900"
  },
  filterGrid: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 10
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: "900"
  },
  filterTab: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 8
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    paddingBottom: 12,
    paddingTop: 8
  },
  iconButton: {
    alignItems: "center",
    borderRadius: 14,
    height: 34,
    justifyContent: "center",
    width: 34
  },
  inlineAddButton: {
    alignItems: "center",
    borderRadius: 16,
    height: 50,
    justifyContent: "center",
    width: 50
  },
  inputGroup: {
    gap: 8
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "900"
  },
  list: {
    flex: 1
  },
  listContent: {
    paddingTop: 12
  },
  listRow: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
    minHeight: 74,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  mediaSection: {
    marginBottom: 12
  },
  mediaSectionCount: {
    fontSize: 12,
    fontWeight: "900"
  },
  mediaSectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 8,
    paddingHorizontal: 2
  },
  mediaSectionTitle: {
    fontSize: 15,
    fontWeight: "900"
  },
  optionButton: {
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  optionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  optionText: {
    fontSize: 13,
    fontWeight: "900"
  },
  optionalAddButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: 999,
    flexDirection: "row",
    gap: 7,
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  optionalAddText: {
    fontSize: 13,
    fontWeight: "900"
  },
  optionalForm: {
    borderRadius: 18,
    gap: 10,
    padding: 10
  },
  root: {
    flex: 1
  },
  rowBody: {
    flex: 1,
    minWidth: 0
  },
  rowDate: {
    flex: 1,
    fontSize: 12,
    fontWeight: "800"
  },
  rowField: {
    flex: 1,
    minWidth: 0
  },
  rowMeta: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    marginTop: 5
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "900",
    includeFontPadding: false,
    lineHeight: 20
  },
  seasonBlock: {
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    padding: 12
  },
  seasonHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  seasonMeta: {
    fontSize: 12,
    fontWeight: "800",
    marginTop: 2
  },
  seasonNumberInput: {
    textAlign: "center",
    width: 58
  },
  seasonTitle: {
    fontSize: 15,
    fontWeight: "900"
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "900"
  },
  sheetContent: {
    gap: 16,
    paddingBottom: 24,
    paddingHorizontal: 20
  },
  sheetHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  sheetKicker: {
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  sheetTitle: {
    fontSize: 24,
    fontWeight: "900",
    lineHeight: 31
  },
  smallField: {
    width: 88
  },
  smallIconButton: {
    alignItems: "center",
    borderRadius: 12,
    height: 32,
    justifyContent: "center",
    width: 32
  },
  submitButton: {
    alignItems: "center",
    borderRadius: 17,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 52
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900"
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "900"
  },
  subFilterCount: {
    fontSize: 11,
    fontWeight: "900"
  },
  subFilterRow: {
    flexDirection: "row",
    gap: 6,
    paddingBottom: 10
  },
  subFilterTab: {
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  subFilterText: {
    fontSize: 12,
    fontWeight: "900"
  },
  textArea: {
    borderRadius: 16,
    fontSize: 15,
    fontWeight: "800",
    minHeight: 92,
    padding: 14
  },
  textInput: {
    borderRadius: 16,
    fontSize: 15,
    fontWeight: "800",
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  title: {
    fontSize: 30,
    fontWeight: "900"
  },
  titleIcon: {
    alignItems: "center",
    borderRadius: 12,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  watchedText: {
    textDecorationLine: "line-through"
  },
  weekdayGrid: {
    flexDirection: "row",
    marginBottom: 8
  },
  weekdayText: {
    fontSize: 11,
    fontWeight: "900",
    textAlign: "center",
    width: "14.285%"
  }
});
