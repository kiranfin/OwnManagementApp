import { fetch as desktopFetch } from "@tauri-apps/plugin-http";
import { appFetch } from "./transport.web";

let mockDesktop = false;
jest.mock("../web/desktop", () => ({
  get isDesktop() {
    return mockDesktop;
  }
}));
jest.mock("@tauri-apps/plugin-http", () => ({ fetch: jest.fn(() => Promise.resolve("desktop")) }));

const originalFetch = globalThis.fetch;

beforeEach(() => {
  mockDesktop = false;
  globalThis.fetch = jest.fn(() => Promise.resolve("browser")) as unknown as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = originalFetch;
});

it("uses the browser fetch in a plain browser", async () => {
  await expect(appFetch("https://backend.example")).resolves.toBe("browser");
  expect(desktopFetch).not.toHaveBeenCalled();
});

it("sends the request through Rust inside the Windows app", async () => {
  mockDesktop = true;

  await expect(appFetch("https://backend.example", { method: "POST" })).resolves.toBe("desktop");
  expect(desktopFetch).toHaveBeenCalledWith("https://backend.example", { method: "POST" });
});
