import { useState } from "react";
import { Pressable, View } from "react-native";
import { useTokens } from "../../theme/useTokens";
import { WatchEpisode, WatchSeason } from "../../types";
import { formatDate, toNumber } from "../../utils/watchlist";
import { Button } from "../ui/Button";
import { Checkbox } from "../ui/Checkbox";
import { Field } from "../ui/Field";
import { digitsOnly } from "../ui/Input";
import { ChevronDown, Minus, Plus, RefreshCw, Trash2 } from "../ui/icons";
import { IconButton } from "../ui/IconButton";
import { ProgressBar } from "../ui/ProgressBar";
import { StatusPill } from "../ui/StatusPill";
import { Text } from "../ui/Text";
import { EpisodeForm, emptyEpisodeForm, emptySeasonForm, SeasonForm } from "./watchForm";
import { DateField } from "./WatchFormFields";

type SeasonCardProps = {
  busy: boolean;
  onAddEpisode: (season: WatchSeason, form: EpisodeForm) => void;
  onRemoveEpisode: (episode: WatchEpisode) => void;
  onRemoveSeason: (season: WatchSeason) => void;
  onSetWatched: (episode: WatchEpisode, watched: boolean) => void;
  season: WatchSeason;
};

function sortedEpisodes(season: WatchSeason) {
  return [...season.episodes].sort((a, b) => a.episodeNumber - b.episodeNumber);
}

/** One season: progress with a stepper (next or last episode), the episode list unfolds on tap. */
export function SeasonCard({ busy, onAddEpisode, onRemoveEpisode, onRemoveSeason, onSetWatched, season }: SeasonCardProps) {
  const tokens = useTokens();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<EpisodeForm>(emptyEpisodeForm);
  const episodes = sortedEpisodes(season);
  const watched = episodes.filter((episode) => episode.watched).length;
  const next = episodes.find((episode) => !episode.watched);
  const last = [...episodes].reverse().find((episode) => episode.watched);
  const done = episodes.length > 0 && watched === episodes.length;
  const title = `Staffel ${season.seasonNumber}${season.title ? `, ${season.title}` : ""}`;

  const submit = () => {
    onAddEpisode(season, form);
    setForm(emptyEpisodeForm);
    setAdding(false);
  };

  return (
    <View className="gap-3 rounded-md border border-line bg-surface p-3">
      <Pressable accessibilityLabel={`${title}, Folgen ${open ? "ausblenden" : "anzeigen"}`} accessibilityRole="button" className="flex-row items-center gap-3" onPress={() => setOpen((value) => !value)}>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text numberOfLines={1} variant="body">
            {title}
          </Text>
          <Text tabular tone="muted" variant="bodyS">
            {`${watched} von ${episodes.length} Folgen${season.releaseDate ? `, ${formatDate(season.releaseDate)}` : ""}`}
          </Text>
        </View>
        {done ? <StatusPill label="Fertig" tone="success" /> : null}
        <View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}>
          <ChevronDown color={tokens.inkMuted} size={20} />
        </View>
      </Pressable>

      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <ProgressBar value={episodes.length ? watched / episodes.length : 0} />
        </View>
        <IconButton accessibilityLabel="Eine Folge zurück" disabled={!last || busy} icon={Minus} onPress={() => last && onSetWatched(last, false)} tone="sunken" />
        <Text className="w-6 text-center" tabular variant="h6">
          {watched}
        </Text>
        <IconButton accessibilityLabel="Eine Folge weiter" disabled={!next || busy} icon={Plus} onPress={() => next && onSetWatched(next, true)} tone="sunken" />
      </View>

      {open ? (
        <View className="gap-1">
          {episodes.map((episode) => (
            <View className="min-h-11 flex-row items-center" key={episode.id}>
              <Checkbox accessibilityLabel={`Folge ${episode.episodeNumber}`} checked={episode.watched} onChange={(checked) => onSetWatched(episode, checked)} />
              <View className="min-w-0 flex-1">
                <Text className={episode.watched ? "line-through" : ""} numberOfLines={1} tone={episode.watched ? "muted" : "ink"} variant="body">
                  {`Folge ${episode.episodeNumber}${episode.title ? `, ${episode.title}` : ""}`}
                </Text>
                {episode.releaseDate ? (
                  <Text tone="muted" variant="caption">
                    {formatDate(episode.releaseDate)}
                  </Text>
                ) : null}
              </View>
              {episode.synced ? (
                // Synced episodes come back with the next sync, so they cannot be deleted, only marked as watched.
                <View accessibilityLabel="Automatisch aktualisiert" className="size-11 items-center justify-center">
                  <RefreshCw color={tokens.inkFaint} size={16} />
                </View>
              ) : (
                <IconButton accessibilityLabel={`Folge ${episode.episodeNumber} löschen`} icon={Trash2} onPress={() => onRemoveEpisode(episode)} size={18} tone="plain" />
              )}
            </View>
          ))}

          {adding ? (
            <View className="gap-3 pt-2">
              <Field format={digitsOnly} keyboardType="number-pad" label="Folgennummer" onChangeText={(episodeNumber) => setForm({ ...form, episodeNumber })} value={form.episodeNumber} />
              <Field label="Titel" onChangeText={(title) => setForm({ ...form, title })} value={form.title} />
              <DateField label="Erscheinungsdatum" onChange={(releaseDate) => setForm({ ...form, releaseDate })} value={form.releaseDate} />
              <Button block disabled={!toNumber(form.episodeNumber) || busy} onPress={submit} size="sm">
                Folge hinzufügen
              </Button>
            </View>
          ) : (
            <View className="flex-row justify-between pt-1">
              <Button icon={Plus} onPress={() => setAdding(true)} size="sm" variant="ghost">
                Folge
              </Button>
              <Button disabled={busy} icon={Trash2} onPress={() => onRemoveSeason(season)} size="sm" variant="danger-text">
                Staffel löschen
              </Button>
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

/** Form to add a season (number, optional title and date). */
export function AddSeasonForm({ busy, onSubmit }: { busy: boolean; onSubmit: (form: SeasonForm) => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<SeasonForm>(emptySeasonForm);

  if (!open) {
    return (
      <Button block icon={Plus} onPress={() => setOpen(true)} variant="outline">
        Staffel hinzufügen
      </Button>
    );
  }

  return (
    <View className="gap-3 rounded-md border border-line bg-surface p-3">
      <Field format={digitsOnly} keyboardType="number-pad" label="Staffelnummer" onChangeText={(seasonNumber) => setForm({ ...form, seasonNumber })} value={form.seasonNumber} />
      <Field label="Titel" onChangeText={(title) => setForm({ ...form, title })} placeholder="Optional" value={form.title} />
      <DateField label="Erscheinungsdatum" onChange={(releaseDate) => setForm({ ...form, releaseDate })} value={form.releaseDate} />
      <Button
        block
        disabled={!toNumber(form.seasonNumber) || busy}
        onPress={() => {
          onSubmit(form);
          setForm(emptySeasonForm);
          setOpen(false);
        }}
      >
        Staffel hinzufügen
      </Button>
    </View>
  );
}
