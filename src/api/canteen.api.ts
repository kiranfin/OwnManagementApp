import { apiRequest } from "./client";
import { CanteenDay, CanteenLocation } from "../types";

export const canteenApi = {
  locations: (token: string) => apiRequest<CanteenLocation[]>("/canteen/locations", { token }),
  menu: (token: string, locationId: number, date: string) =>
    apiRequest<CanteenDay>(`/canteen/menu?locationId=${locationId}&date=${date}`, { token }),
  /** First day from `date` on (inclusive) with a menu. `day` is null when nothing is published. */
  upcoming: (token: string, locationId: number, date: string) =>
    apiRequest<{ day: CanteenDay | null }>(`/canteen/upcoming?locationId=${locationId}&date=${date}`, { token })
};
