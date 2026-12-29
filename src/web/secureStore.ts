import { invoke } from "@tauri-apps/api/core";
import { isDesktop } from "./desktop";

/**
 * Stands in for `expo-secure-store` in the web build (see `metro.config.js`), which has no web version of its own.
 * The Windows app stores every value encrypted for the Windows user (`src-tauri/src/secrets.rs`). A plain browser
 * (`npm run web`, local testing only) keeps it in `localStorage`, which is NOT encrypted.
 */
export async function getItemAsync(key: string): Promise<string | null> {
  return isDesktop ? invoke<string | null>("secret_get", { key }) : localStorage.getItem(key);
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  if (isDesktop) await invoke("secret_set", { key, value });
  else localStorage.setItem(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
  if (isDesktop) await invoke("secret_delete", { key });
  else localStorage.removeItem(key);
}
