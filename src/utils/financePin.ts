import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";

const PIN_KEY = "finance-pin";
const SALT_BYTES = 16;

type StoredPin = { hash: string; salt: string };

const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

const digest = (salt: string, pin: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

/** Keeps a salted hash of the PIN in the secure store, never the PIN itself. The PIN only guards the screens, the data is on the server. */
export const financePin = {
  async clear() {
    await SecureStore.deleteItemAsync(PIN_KEY);
  },
  async matches(pin: string) {
    const raw = await SecureStore.getItemAsync(PIN_KEY);
    if (!raw) return false;

    const stored = JSON.parse(raw) as StoredPin;
    return (await digest(stored.salt, pin)) === stored.hash;
  },
  async save(pin: string) {
    const salt = toHex(await Crypto.getRandomBytesAsync(SALT_BYTES));
    const stored: StoredPin = { hash: await digest(salt, pin), salt };
    await SecureStore.setItemAsync(PIN_KEY, JSON.stringify(stored));
  }
};
