import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { authApi, LoginInput, RegisterInput } from "../api/auth.api";
import { AuthResponse, User } from "../types";

const ACCESS_TOKEN_KEY = "own_management_access_token";
const REFRESH_TOKEN_KEY = "own_management_refresh_token";

type AuthState = {
  accessToken: string | null;
  error: string | null;
  loading: boolean;
  refreshToken: string | null;
  user: User | null;
  bootstrap: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
};

async function persistAuth(auth: AuthResponse) {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, auth.accessToken),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, auth.refreshToken)
  ]);
}

async function clearPersistedAuth() {
  await Promise.all([SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY), SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY)]);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  error: null,
  loading: false,
  refreshToken: null,
  user: null,

  bootstrap: async () => {
    const accessToken = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
    const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);

    if (!accessToken) {
      return;
    }

    try {
      const user = await authApi.me(accessToken);
      set({ accessToken, refreshToken, user });
    } catch {
      await clearPersistedAuth();
      set({ accessToken: null, refreshToken: null, user: null });
    }
  },

  login: async (input) => {
    set({ error: null, loading: true });
    try {
      const auth = await authApi.login(input);
      await persistAuth(auth);
      set({ accessToken: auth.accessToken, refreshToken: auth.refreshToken, user: auth.user });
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
      await persistAuth(auth);
      set({ accessToken: auth.accessToken, refreshToken: auth.refreshToken, user: auth.user });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Registration failed" });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  logout: async () => {
    const token = get().accessToken;
    if (token) {
      await authApi.logout(token).catch(() => undefined);
    }
    await clearPersistedAuth();
    set({ accessToken: null, refreshToken: null, user: null });
  }
}));
