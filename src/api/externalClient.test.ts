import { ApiError } from "./client";
import { externalRequest } from "./externalClient";

const BASE = "https://example.test/coc";

function mockFetch(response: { body?: unknown; status?: number }) {
  const fetchMock = jest.fn().mockResolvedValue({
    json: () => Promise.resolve(response.body),
    ok: (response.status ?? 200) < 400,
    status: response.status ?? 200
  });
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

describe("externalRequest", () => {
  it("returns the parsed body and sends the given headers without a bearer token", async () => {
    const fetchMock = mockFetch({ body: { name: "Kiran" } });

    await expect(externalRequest(BASE, "/v1/players/ABC", { headers: { "X-App-Key": "key-1" } })).resolves.toEqual({ name: "Kiran" });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/v1/players/ABC`);
    expect(init.headers).toEqual({ Accept: "application/json", "X-App-Key": "key-1" });
  });

  it("maps an error body with code and message to an ApiError", async () => {
    mockFetch({ body: { error: { code: "notInWar", message: "Not in war" } }, status: 404 });

    const error = await externalRequest(BASE, "/v1/clans/X/war").catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "notInWar", message: "Not in war", status: 404 });
  });

  it("keeps a generic message when the error has no JSON body", async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ json: () => Promise.reject(new Error("no json")), ok: false, status: 502 }) as unknown as typeof fetch;

    await expect(externalRequest(BASE, "/x")).rejects.toMatchObject({ message: "Request failed with status 502", status: 502 });
  });

  it("turns a network failure into an ApiError with status 0", async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new Error("Network request failed")) as unknown as typeof fetch;

    await expect(externalRequest(BASE, "/x")).rejects.toMatchObject({ message: `Network request failed (GET ${BASE}/x)`, status: 0 });
  });
});
