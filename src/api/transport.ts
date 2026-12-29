/** The `fetch` of every request to a backend. The web build replaces it with `transport.web.ts`. */
export function appFetch(url: string, init?: RequestInit): Promise<Response> {
  return fetch(url, init);
}
