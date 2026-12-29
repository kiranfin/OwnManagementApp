import { ConnectionFormSheet } from "./ConnectionFormSheet";
import { PlaceFormSheet } from "./PlaceFormSheet";
import { ConnectionDetailSheet, PlaceDetailSheet } from "./TransitDetailSheets";
import { initialPlaceForm } from "./transitForms";
import type { TransitScreenState } from "../../screens/more/useTransitScreen";

/** The sheets of Bus und Bahn, the same on the phone and in the Windows app. */
export function TransitSheets({ screen }: { screen: TransitScreenState }) {
  const { actions, askRemoveConnection, askRemovePlace, connectionForm, connectionOpen, coords, detailPlace, editPlaceForm, editPlaceResults, editingConnection, editingPlace, destinationResults, openEditConnection, openEditPlace, originResults, placeForm, placeOpen, placeResults, selectedConnection, selectedConnectionPlace, selectedPlace, setConnectionForm, setConnectionOpen, setDetailPlaceId, setEditPlaceForm, setEditingConnection, setEditingPlace, setPlaceForm, setPlaceOpen, setSelectedConnectionId } = screen;

  return (
    <>
      <PlaceFormSheet
        form={placeForm}
        hasCoords={Boolean(coords)}
        loading={actions.createPlace.isPending}
        onChange={setPlaceForm}
        onClose={() => setPlaceOpen(false)}
        onSubmit={() => actions.createPlace.mutate(placeForm)}
        results={placeResults}
        submitLabel="Ort speichern"
        title="Ort anlegen"
        visible={placeOpen}
      />
      <PlaceFormSheet
        form={editPlaceForm}
        hasCoords={Boolean(coords)}
        hintText={editPlaceForm.centerStop ? "Die ausgewählte Haltestelle wird als neuer Mittelpunkt gespeichert." : "Ohne neue Haltestelle bleibt der bisherige Mittelpunkt erhalten."}
        loading={actions.updatePlace.isPending}
        onChange={setEditPlaceForm}
        onClose={() => {
          setEditingPlace(null);
          setEditPlaceForm(initialPlaceForm);
        }}
        onSubmit={() => editingPlace && actions.updatePlace.mutate({ form: editPlaceForm, place: editingPlace })}
        results={editPlaceResults}
        submitLabel="Änderungen speichern"
        title="Ort bearbeiten"
        visible={Boolean(editingPlace)}
      />
      <ConnectionFormSheet
        destinationResults={destinationResults}
        form={connectionForm}
        loading={actions.createConnection.isPending}
        onChange={setConnectionForm}
        onClose={() => setConnectionOpen(false)}
        onSubmit={() => selectedPlace && actions.createConnection.mutate({ form: connectionForm, place: selectedPlace })}
        originResults={originResults}
        submitLabel="Verbindung speichern"
        title="Verbindung anlegen"
        visible={connectionOpen}
      />
      <ConnectionFormSheet
        destinationResults={destinationResults}
        form={connectionForm}
        loading={actions.updateConnection.isPending}
        onChange={setConnectionForm}
        onClose={() => setEditingConnection(null)}
        onSubmit={() => editingConnection && actions.updateConnection.mutate({ connection: editingConnection, form: connectionForm })}
        originResults={originResults}
        submitLabel="Änderungen speichern"
        title="Verbindung bearbeiten"
        visible={Boolean(editingConnection)}
      />
      <PlaceDetailSheet
        loading={actions.removePlace.isPending || actions.updatePlace.isPending}
        onClose={() => setDetailPlaceId(null)}
        onDelete={askRemovePlace}
        onEdit={openEditPlace}
        place={detailPlace}
      />
      <ConnectionDetailSheet
        connection={selectedConnection}
        loading={actions.removeConnection.isPending || actions.updateConnection.isPending}
        onClose={() => setSelectedConnectionId(null)}
        walkMinutes={selectedConnectionPlace?.walkMinutes ?? null}
        onDelete={askRemoveConnection}
        onEdit={openEditConnection}
      />
    </>
  );
}
