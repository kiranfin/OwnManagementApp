import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { showAlert } from "./alert.store";
import { authApi, AvatarUpload, LoginInput, RegisterInput } from "../api/auth.api";
import { ApiError, PROACTIVE_REFRESH_MS, setAuthRefreshHandler } from "../api/client";
import { userErrorMessage } from "../utils/errors";
import { haptic } from "../utils/haptics";
import { expiresWithin } from "../utils/jwt";
import { unregisterPush } from "../notifications/pushRegistration";
import { clearOfflineData } from "../offline/clearOfflineData";
import { AuthResponse, User } from "../types";
import { getActiveBackendTarget } from "./backend.store";

// Tokens belong to one backend. The server keeps the original keys; the local PC backend gets its own
// set, so switching backends in a dev build never mixes sessions.
function scopedKey(key: string) {
  return getActiveBackendTarget() === "local" ? `${key}_local` : key;
}

const ACCESS_TOKEN_KEY = () => scopedKey("own_management_access_token");
const ACTIVE_USER_ID_KEY = () => scopedKey("own_management_active_user_id");
const REFRESH_TOKEN_KEY = () => scopedKey("own_management_refresh_token");
const SAVED_ACCOUNTS_KEY = () => scopedKey("own_management_saved_accounts");

export type SavedAccount = {
  accessToken: string;
  lastUsedAt: string;
  refreshToken: string;
  user: User;
};

type AuthState = {
  accessToken: string | null;
  /** Local copy of the profile picture the user just chose, shown at once instead of downloading it again. */
  avatarPreviewUri: string | null;
  error: string | null;
  loading: boolean;
  refreshToken: string | null;
  savedAccounts: SavedAccount[];
  user: User | null;
  bootstrap: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  /** Signs out and drops every saved account and all offline data, because the app moves to another server. */
  forgetServer: () => Promise<void>;
  refreshSession: () => Promise<string | null>;
  removeSavedAccount: (userId: string) => Promise<void>;
  showLogin: () => Promise<void>;
  switchAccount: (userId: string) => Promise<void>;
  /** Sets the profile picture (a resized local file). It shows at once and is taken back with an alert when the upload fails. */
  setAvatar: (file: AvatarUpload) => Promise<void>;
  /** Removes the profile picture, same optimistic behavior. */
  removeAvatar: () => Promise<void>;
  /** Saves the display name and the shared push setting and updates the cached user. */
  updateProfile: (input: { displayName?: string; pushSharedEnabled?: boolean }) => Promise<void>;
};

let refreshPromise: Promise<string | null> | null = null;

function isSavedAccount(value: unknown): value is SavedAccount {
  if (!value || typeof value !== "object") return false;

  const account = value as Partial<SavedAccount>;

  return (
    typeof account.accessToken === "string" &&
    typeof account.refreshToken === "string" &&
    typeof account.lastUsedAt === "string" &&
    Boolean(account.user) &&
    typeof account.user?.id === "string" &&
    typeof account.user?.email === "string"
  );
}

async function readSavedAccounts() {
  const value = await SecureStore.getItemAsync(SAVED_ACCOUNTS_KEY());
  if (!value) return [];

  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter(isSavedAccount) : [];
  } catch {
    return [];
  }
}

async function writeSavedAccounts(accounts: SavedAccount[]) {
  await SecureStore.setItemAsync(SAVED_ACCOUNTS_KEY(), JSON.stringify(accounts));
}

async function persistActiveAuth(auth: AuthResponse) {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY(), auth.accessToken),
    SecureStore.setItemAsync(ACTIVE_USER_ID_KEY(), auth.user.id),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY(), auth.refreshToken)
  ]);
}

async function clearPersistedActiveAuth() {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY()),
    SecureStore.deleteItemAsync(ACTIVE_USER_ID_KEY()),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY())
  ]);
}

function upsertAccount(accounts: SavedAccount[], auth: AuthResponse) {
  const nextAccount: SavedAccount = {
    accessToken: auth.accessToken,
    lastUsedAt: new Date().toISOString(),
    refreshToken: auth.refreshToken,
    user: auth.user
  };

  return [nextAccount, ...accounts.filter((account) => account.user.id !== auth.user.id)];
}

async function persistAuth(auth: AuthResponse, savedAccounts: SavedAccount[]) {
  const nextAccounts = upsertAccount(savedAccounts, auth);

  await Promise.all([persistActiveAuth(auth), writeSavedAccounts(nextAccounts)]);

  return nextAccounts;
}

async function persistActiveSavedAccount(account: SavedAccount) {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY(), account.accessToken),
    SecureStore.setItemAsync(ACTIVE_USER_ID_KEY(), account.user.id),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY(), account.refreshToken)
  ]);
}

function isUnauthorized(error: unknown) {
  return error instanceof ApiError && error.status === 401;
}

/**
 * Reads the saved accounts and the active session from SecureStore into the store, without any network call.
 * `bootstrap` starts with it, and the homescreen widgets use it on their own while the app is closed.
 */
export async function restoreStoredSession() {
  const [savedAccounts, activeUserId, legacyAccessToken, legacyRefreshToken] = await Promise.all([
    readSavedAccounts(),
    SecureStore.getItemAsync(ACTIVE_USER_ID_KEY()),
    SecureStore.getItemAsync(ACCESS_TOKEN_KEY()),
    SecureStore.getItemAsync(REFRESH_TOKEN_KEY())
  ]);

  const activeAccount = activeUserId ? savedAccounts.find((account) => account.user.id === activeUserId) ?? null : null;

  const session = {
    accessToken: activeAccount?.accessToken ?? legacyAccessToken,
    refreshToken: activeAccount?.refreshToken ?? legacyRefreshToken,
    user: activeAccount?.user ?? null
  };

  useAuthStore.setState({ ...session, savedAccounts });
  return session;
}

type StoreSet = (partial: Partial<AuthState>) => void;
type StoreGet = () => AuthState;

/**
 * Shared flow of setting and removing the profile picture. The change shows at once (`next`), the request runs, the answer
 * replaces the cached user. A failure puts everything back and tells the user in a German alert.
 */
async function changeAvatar(set: StoreSet, get: StoreGet, next: { avatarUrl: string | null; preview: string | null }, request: (token: string) => Promise<User>, errorTitle: string) {
  const { accessToken, avatarPreviewUri, refreshToken, savedAccounts, user: previousUser } = get();
  if (!accessToken || !previousUser) throw new Error("Nicht angemeldet");

  set({ avatarPreviewUri: next.preview, user: { ...previousUser, avatarUrl: next.avatarUrl } });

  try {
    const user = await request(accessToken);
    // A refresh may have swapped the tokens while the request ran, so the newest ones are written back.
    const current = { accessToken: get().accessToken ?? accessToken, refreshToken: get().refreshToken ?? refreshToken ?? "", user };
    set({ savedAccounts: await persistAuth(current, savedAccounts), user });
  } catch (error) {
    if (get().user?.id === previousUser.id) set({ avatarPreviewUri, user: previousUser });
    haptic.error();
    showAlert(errorTitle, userErrorMessage(error));
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  avatarPreviewUri: null,
  error: null,
  loading: false,
  refreshToken: null,
  savedAccounts: [],
  user: null,

  bootstrap: async () => {
    const { accessToken, refreshToken, user } = await restoreStoredSession();

    if (!refreshToken) {
      return;
    }

    const target = getActiveBackendTarget();
    // A background check must not touch the session of another backend the user switched to meanwhile.
    const isStale = () => getActiveBackendTarget() !== target;

    const validateSession = async () => {
      try {
        if (accessToken) {
          const freshUser = await authApi.me(accessToken);
          if (isStale()) return;
          const currentAccessToken = get().accessToken;
          const currentRefreshToken = get().refreshToken;

          if (currentAccessToken && currentRefreshToken) {
            const auth = {
              accessToken: currentAccessToken,
              refreshToken: currentRefreshToken,
              user: freshUser
            };
            const nextAccounts = await persistAuth(auth, get().savedAccounts);
            set({ savedAccounts: nextAccounts, user: freshUser });
          }
        } else {
          await get().refreshSession();
        }
      } catch (error) {
        if (isUnauthorized(error) && !isStale()) {
          await get().removeSavedAccount(user?.id ?? "");
        }
      }
    };

    // With a cached user the app can open right away and check the session in the background.
    // If the check says the tokens are invalid, the store drops the account and the login screen shows.
    if (user && accessToken) {
      void validateSession();
      return;
    }

    await validateSession();
  },

  login: async (input) => {
    set({ error: null, loading: true });
    try {
      const auth = await authApi.login(input);
      const savedAccounts = await persistAuth(auth, get().savedAccounts);
      set({ accessToken: auth.accessToken, refreshToken: auth.refreshToken, savedAccounts, user: auth.user });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Login failed" });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  register: async (input) => {
    set({ error: null, loading: true });
    try {
      const auth = await authApi.register(input);
      const savedAccounts = await persistAuth(auth, get().savedAccounts);
      set({ accessToken: auth.accessToken, refreshToken: auth.refreshToken, savedAccounts, user: auth.user });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Registration failed" });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  logout: async () => {
    const currentUserId = get().user?.id;
    const token = get().accessToken;

    if (token) {
      // Best effort: offline, the token stays and the backend moves it to the next account that signs in on this device.
      await unregisterPush(token).catch(() => undefined);
      await authApi.logout(token).catch(() => undefined);
    }

    await clearOfflineData();

    if (currentUserId) {
      const remainingAccounts = get().savedAccounts.filter((account) => account.user.id !== currentUserId);
      await Promise.all([writeSavedAccounts(remainingAccounts), clearPersistedActiveAuth()]);
      set({ accessToken: null, refreshToken: null, savedAccounts: remainingAccounts, user: null });
      return;
    }

    await clearPersistedActiveAuth();
    set({ accessToken: null, refreshToken: null, user: null });
  },

  forgetServer: async () => {
    const token = get().accessToken;

    if (token) {
      // Best effort: the old server may be gone, which is why the address changes.
      await unregisterPush(token).catch(() => undefined);
      await authApi.logout(token).catch(() => undefined);
    }

    await clearOfflineData();
    await Promise.all([writeSavedAccounts([]), clearPersistedActiveAuth()]);
    set({ accessToken: null, error: null, refreshToken: null, savedAccounts: [], user: null });
  },

  refreshSession: async () => {
    if (refreshPromise) {
      return refreshPromise;
    }

    const refreshToken = get().refreshToken;
    if (!refreshToken) return null;

    refreshPromise = authApi
      .refresh(refreshToken)
      .then(async (auth) => {
        const savedAccounts = await persistAuth(auth, get().savedAccounts);
        set({ accessToken: auth.accessToken, refreshToken: auth.refreshToken, savedAccounts, user: auth.user });
        return auth.accessToken;
      })
      .catch(async (error) => {
        if (isUnauthorized(error)) {
          const currentUserId = get().user?.id;

          if (currentUserId) {
            await get().removeSavedAccount(currentUserId);
          } else {
            await clearPersistedActiveAuth();
            set({ accessToken: null, refreshToken: null, user: null });
          }
        }

        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });

    return refreshPromise;
  },

  removeSavedAccount: async (userId) => {
    await clearOfflineData();
    const remainingAccounts = get().savedAccounts.filter((account) => account.user.id !== userId);
    const nextAccount = remainingAccounts[0] ?? null;

    await writeSavedAccounts(remainingAccounts);

    if (nextAccount) {
      await persistActiveSavedAccount(nextAccount);
      set({
        accessToken: nextAccount.accessToken,
        refreshToken: nextAccount.refreshToken,
        savedAccounts: remainingAccounts,
        user: nextAccount.user
      });
      return;
    }

    await clearPersistedActiveAuth();
    set({ accessToken: null, refreshToken: null, savedAccounts: remainingAccounts, user: null });
  },

  showLogin: async () => {
    await clearPersistedActiveAuth();
    set({ accessToken: null, error: null, refreshToken: null, user: null });
  },

  updateProfile: async (input) => {
    const { accessToken, refreshToken, savedAccounts, user: previousUser } = get();
    if (!accessToken) throw new Error("Nicht angemeldet");

    // The change shows at once (switch, name) and is taken back when the backend refuses it.
    if (previousUser) set({ user: { ...previousUser, ...input } });

    try {
      const user = await authApi.updateMe(accessToken, input);
      // A refresh may have swapped the tokens while the request ran, so the newest ones are written back.
      const current = { accessToken: get().accessToken ?? accessToken, refreshToken: get().refreshToken ?? refreshToken ?? "", user };
      set({ savedAccounts: await persistAuth(current, savedAccounts), user });
    } catch (error) {
      if (previousUser && get().user?.id === previousUser.id) set({ user: previousUser });
      throw error;
    }
  },

  setAvatar: (file) =>
    changeAvatar(set, get, { avatarUrl: get().user?.avatarUrl ?? null, preview: file.uri }, (token) => authApi.uploadAvatar(token, file), "Profilbild konnte nicht gespeichert werden"),

  removeAvatar: () => changeAvatar(set, get, { avatarUrl: null, preview: null }, (token) => authApi.removeAvatar(token), "Profilbild konnte nicht entfernt werden"),

  switchAccount: async (userId) => {
    const account = get().savedAccounts.find((item) => item.user.id === userId);
    if (!account) {
      throw new Error("Account nicht gefunden");
    }

    set({ accessToken: account.accessToken, error: null, refreshToken: account.refreshToken, user: account.user });
    await persistActiveSavedAccount(account);

    try {
      const user = await authApi.me(account.accessToken);
      const currentAccessToken = get().accessToken ?? account.accessToken;
      const currentRefreshToken = get().refreshToken ?? account.refreshToken;
      const auth = { accessToken: currentAccessToken, refreshToken: currentRefreshToken, user };
      const savedAccounts = await persistAuth(auth, get().savedAccounts);
      set({ savedAccounts, user });
    } catch (error) {
      if (isUnauthorized(error)) {
        await get().removeSavedAccount(userId);
      }

      throw error;
    }
  }
}));

/**
 * A token for a request that was started with `staleToken`. Requests keep the token of their render, so after a
 * refresh the store may already hold a newer one: that is used instead of rotating the refresh token once more.
 */
function tokenReplacing(staleToken: string) {
  const { accessToken, refreshSession } = useAuthStore.getState();
  if (accessToken && accessToken !== staleToken && !expiresWithin(accessToken, PROACTIVE_REFRESH_MS)) return Promise.resolve(accessToken);
  return refreshSession();
}

setAuthRefreshHandler(tokenReplacing);

/** Refreshes the session when the access token ends within `ms`, so the requests after a long pause start with a fresh one. */
export async function refreshSessionIfExpiring(ms: number) {
  const { accessToken, refreshSession } = useAuthStore.getState();
  if (accessToken && expiresWithin(accessToken, ms)) await refreshSession();
}
