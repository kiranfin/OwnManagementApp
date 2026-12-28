import { invoke } from "@tauri-apps/api/core";
import { deleteItemAsync, getItemAsync, setItemAsync } from "./secureStore";

let mockDesktop = false;
jest.mock("./desktop", () => ({
  get isDesktop() {
    return mockDesktop;
  }
}));
jest.mock("@tauri-apps/api/core", () => ({ invoke: jest.fn() }));

const items = new Map<string, string>();

beforeEach(() => {
  mockDesktop = false;
  items.clear();
  jest.mocked(invoke).mockReset();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => items.get(key) ?? null,
      removeItem: (key: string) => items.delete(key),
      setItem: (key: string, value: string) => items.set(key, value)
    }
  });
});

afterEach(() => Reflect.deleteProperty(globalThis, "localStorage"));

it("returns null for a key that was never set, like expo-secure-store", async () => {
  await expect(getItemAsync("token")).resolves.toBeNull();
});

it("keeps a value until it is deleted", async () => {
  await setItemAsync("token", "abc");
  await expect(getItemAsync("token")).resolves.toBe("abc");
  await deleteItemAsync("token");
  await expect(getItemAsync("token")).resolves.toBeNull();
});

it("hands every value to the encrypted storage in the Windows app and leaves the browser storage alone", async () => {
  mockDesktop = true;
  jest.mocked(invoke).mockResolvedValue("abc");

  await setItemAsync("token", "abc");
  await expect(getItemAsync("token")).resolves.toBe("abc");
  await deleteItemAsync("token");

  expect(jest.mocked(invoke).mock.calls).toEqual([
    ["secret_set", { key: "token", value: "abc" }],
    ["secret_get", { key: "token" }],
    ["secret_delete", { key: "token" }]
  ]);
  expect(items.size).toBe(0);
});
