import { CreateTransitConnectionInput } from "../../api/transit.api";
import { TransitActiveConnection, TransitOverviewPlace, TransitStop } from "../../types";

export type PlaceForm = {
  centerQuery: string;
  centerStop: TransitStop | null;
  icon: string;
  name: string;
  radiusKm: string;
  /** Minutes to walk to the stops, empty when not set. */
  walkMinutes: string;
};

export type ConnectionForm = {
  destinationQuery: string;
  destinationStop: TransitStop | null;
  icon: string;
  name: string;
  originQuery: string;
  originStop: TransitStop | null;
};

export const initialPlaceForm: PlaceForm = { centerQuery: "", centerStop: null, icon: "🎓", name: "", radiusKm: "1.5", walkMinutes: "" };

export const initialConnectionForm: ConnectionForm = {
  destinationQuery: "",
  destinationStop: null,
  icon: "🚆",
  name: "",
  originQuery: "",
  originStop: null
};

/** Stop with only the name and id, enough to show a saved connection in the edit form. */
function stopFromConnection(id: string, name: string): TransitStop {
  return { id, latitude: null, longitude: null, matchQuality: null, name, parentName: null, shortName: name, stopId: null };
}

export function formFromConnection(connection: TransitActiveConnection): ConnectionForm {
  return {
    destinationQuery: connection.destinationName,
    destinationStop: stopFromConnection(connection.destinationId, connection.destinationName),
    icon: connection.icon ?? initialConnectionForm.icon,
    name: connection.name,
    originQuery: connection.originName,
    originStop: stopFromConnection(connection.originId, connection.originName)
  };
}

export function formFromPlace(place: TransitOverviewPlace): PlaceForm {
  return {
    centerQuery: "",
    centerStop: null,
    icon: place.icon ?? initialPlaceForm.icon,
    name: place.name,
    radiusKm: String(place.radiusKm),
    walkMinutes: place.walkMinutes === null ? "" : String(place.walkMinutes)
  };
}

export function inputFromConnectionForm(form: ConnectionForm): CreateTransitConnectionInput {
  if (!form.originStop || !form.destinationStop) throw new Error("Bitte Start und Ziel auswählen.");

  return {
    destinationId: form.destinationStop.id,
    destinationName: form.destinationStop.name,
    icon: form.icon.trim() || undefined,
    name: form.name.trim(),
    originId: form.originStop.id,
    originName: form.originStop.name
  };
}

/** Coordinates of the picked center stop, null when no stop is picked. Throws when the stop has none. */
export function centerCoordinates(form: PlaceForm) {
  const stop = form.centerStop;
  if (!stop) return null;
  if (typeof stop.latitude !== "number" || typeof stop.longitude !== "number") {
    throw new Error("Für diese Haltestelle fehlen Koordinaten. Bitte suche die Haltestelle erneut.");
  }
  return { latitude: stop.latitude, longitude: stop.longitude };
}
