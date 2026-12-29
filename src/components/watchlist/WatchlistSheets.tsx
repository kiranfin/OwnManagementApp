import { mediaLabels, toApiDate, toNumber } from "../../utils/watchlist";
import { WatchDetailSheet } from "./WatchDetailSheet";
import { GenreFilterSheet, GenreManageSheet } from "./WatchGenreSheets";
import { WatchImportSheet } from "./WatchImportSheet";
import { WatchItemFormSheet } from "./WatchItemFormSheet";
import { formFromItem } from "./watchForm";
import type { WatchlistScreenState } from "../../screens/more/useWatchlistScreen";

/** The sheets of the Watchlist, the same on the phone and in the Windows app, where the detail panel sits beside the grid. */
export function WatchlistSheets({ beside, screen }: { beside?: boolean; screen: WatchlistScreenState }) {
  const { actions, createForm, createOpen, editForm, editingItem, filterOpen, genresOpen, importOpen, media, selectedItem, setCreateForm, setCreateOpen, setEditForm, setEditingItem, setFilterOpen, setGenre, setGenresOpen, setImportOpen, setSelectedId, view } = screen;

  return (
    <>
      <GenreFilterSheet
        activeGenre={view.selectedGenre}
        genreOptions={view.genreOptions}
        mediaLabel={media === "ALL" ? "Alle Typen" : mediaLabels[media]}
        onClose={() => setFilterOpen(false)}
        onGenreChange={setGenre}
        onManageGenres={() => {
          setFilterOpen(false);
          setGenresOpen(true);
        }}
        visible={filterOpen}
      />

      <GenreManageSheet
        genresByType={view.genresByType}
        initialType={media === "ALL" ? "ANIME" : media}
        loading={actions.addGenre.isPending || actions.removeGenre.isPending}
        onAdd={(name, mediaType) => actions.addGenre.mutate({ mediaType, name })}
        onClose={() => setGenresOpen(false)}
        onRemove={(name, mediaType) => actions.removeGenre.mutate({ mediaType, name })}
        usage={view.genreUsage}
        visible={genresOpen}
      />

      <WatchImportSheet loading={actions.importFile.isPending} onClose={() => setImportOpen(false)} onImport={(file, mediaType) => actions.importFile.mutate({ file, mediaType })} visible={importOpen} />

      <WatchItemFormSheet
        form={createForm}
        genreSuggestions={view.genresByType}
        loading={actions.create.isPending}
        lookup
        onChange={setCreateForm}
        onClose={() => setCreateOpen(false)}
        onSubmit={() => actions.create.mutate(createForm)}
        submitLabel="Eintrag anlegen"
        title="Neuer Eintrag"
        visible={createOpen}
      />

      <WatchItemFormSheet
        form={editForm}
        genreSuggestions={view.genresByType}
        loading={actions.update.isPending}
        onChange={setEditForm}
        onClose={() => setEditingItem(null)}
        onSubmit={() => editingItem && actions.update.mutate({ form: editForm, item: editingItem })}
        submitLabel="Änderungen speichern"
        title="Eintrag bearbeiten"
        visible={Boolean(editingItem)}
      />

      <WatchDetailSheet
        beside={beside}
        busy={actions.addSeason.isPending || actions.addEpisode.isPending}
        item={selectedItem}
        linking={actions.link.isPending}
        onAddEpisode={(season, form) => {
          const episodeNumber = toNumber(form.episodeNumber);
          if (episodeNumber) actions.addEpisode.mutate({ input: { episodeNumber, releaseDate: toApiDate(form.releaseDate), title: form.title.trim() || undefined }, seasonId: season.id });
        }}
        onAddSeason={(item, form) => {
          const seasonNumber = toNumber(form.seasonNumber);
          if (seasonNumber) actions.addSeason.mutate({ input: { releaseDate: toApiDate(form.releaseDate), seasonNumber, title: form.title.trim() || undefined }, itemId: item.id });
        }}
        onChangeStatus={(item, status) => actions.setStatus.mutate({ item, status })}
        onClose={() => setSelectedId(null)}
        onDelete={actions.remove}
        onEdit={(item) => {
          setEditForm(formFromItem(item));
          setEditingItem(item);
        }}
        onLink={(item, result, onLinked) => actions.link.mutate({ item, result }, { onSuccess: onLinked })}
        onRemoveEpisode={(episode) => actions.removeEpisode.mutate(episode)}
        onRemoveSeason={(season) => actions.removeSeason.mutate(season)}
        onSetAutoSync={(item, autoSync) => actions.setAutoSync.mutate({ autoSync, item })}
        onSetWatched={(episode, watched) => actions.setWatched.mutate({ episode, watched })}
        onSyncNow={(item) => actions.syncNow.mutate(item)}
        syncing={actions.syncNow.isPending}
      />
    </>
  );
}
