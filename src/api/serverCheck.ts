import { fetchWithTimeout } from "./client";

/** True when an OwnManagement backend answers at this address. */
export async function isBackendAt(apiUrl: string): Promise<boolean> {
  try {
    const response = await fetchWithTimeout(`${apiUrl}/health`, { headers: { Accept: "application/json" }, method: "GET" });
    const body = (await response.json()) as { status?: string };
    return response.ok && body.status === "ok";
  } catch (error) {
    console.warn("Server check failed", error);
    return false;
  }
}
