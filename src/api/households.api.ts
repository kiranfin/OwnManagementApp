import { Household, HouseholdInvite, HouseholdInvitePreview } from "../types";
import { apiRequest } from "./client";

export const householdsApi = {
  /** The household of the signed in user, or null when there is none. */
  me: async (token: string) => (await apiRequest<Household | undefined>("/households/me", { token })) ?? null,
  /** Creates the household on first use and a new code (the old open code stops working). */
  createInvite: (token: string) => apiRequest<HouseholdInvite>("/households/invites", { method: "POST", token }),
  previewInvite: (token: string, code: string) => apiRequest<HouseholdInvitePreview>(`/households/invites/${encodeURIComponent(code)}`, { token }),
  join: (token: string, code: string) => apiRequest<Household>("/households/join", { body: { code }, method: "POST", token }),
  leave: (token: string) => apiRequest<{ success: true }>("/households/leave", { method: "POST", token }),
  removeMember: (token: string, userId: string) => apiRequest<{ success: true }>(`/households/members/${userId}`, { method: "DELETE", token })
};
