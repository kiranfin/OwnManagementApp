import { apiRequest } from "./client";
import { TransitActive, TransitConnection, TransitOverview, TransitPlace, TransitStopSearch } from "../types";

export type CreateTransitPlaceInput = {
  name: string;
  icon?: string;
  latitude: number;
  longitude: number;
  radiusKm?: number;
  /** Minutes to walk to the stops, null clears the value. */
  walkMinutes?: number | null;
};

export type CreateTransitConnectionInput = {
  name: string;
  icon?: string;
  originId: string;
  originName: string;
  destinationId: string;
  destinationName: string;
  sortOrder?: number;
};

function withQuery(path: string, params: Record<string, number | string | undefined>) {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {
      search.set(key, String(value));
    }
  });

  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export const transitApi = {
  active: (token: string, coords?: { latitude: number; longitude: number }) =>
    apiRequest<TransitActive>(
      withQuery("/transit/active", {
        latitude: coords?.latitude,
        longitude: coords?.longitude
      }),
      { token }
    ),
  createConnection: (token: string, placeId: string, input: CreateTransitConnectionInput) =>
    apiRequest<TransitConnection>(`/transit/places/${placeId}/connections`, { body: input, method: "POST", token }),
  createPlace: (token: string, input: CreateTransitPlaceInput) =>
    apiRequest<TransitPlace>("/transit/places", { body: input, method: "POST", token }),
  listPlaces: (token: string) => apiRequest<TransitPlace[]>("/transit/places", { token }),
  overview: (token: string, coords?: { latitude: number; longitude: number }) =>
    apiRequest<TransitOverview>(
      withQuery("/transit/overview", {
        latitude: coords?.latitude,
        longitude: coords?.longitude
      }),
      { token }
    ),
  removeConnection: (token: string, id: string) => apiRequest<{ success: true }>(`/transit/connections/${id}`, { method: "DELETE", token }),
  removePlace: (token: string, id: string) => apiRequest<{ success: true }>(`/transit/places/${id}`, { method: "DELETE", token }),
  searchStops: (token: string, query: string, limit = 8) =>
    apiRequest<TransitStopSearch>(withQuery("/transit/stops/search", { limit, query }), { token }),
  updateConnection: (token: string, id: string, input: Partial<CreateTransitConnectionInput>) =>
    apiRequest<TransitConnection>(`/transit/connections/${id}`, { body: input, method: "PATCH", token }),
  updatePlace: (token: string, id: string, input: Partial<CreateTransitPlaceInput>) =>
    apiRequest<TransitPlace>(`/transit/places/${id}`, { body: input, method: "PATCH", token })
};
