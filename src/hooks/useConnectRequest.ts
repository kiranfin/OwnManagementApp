import { useCallback, useState } from "react";

export type ConnectTarget = "bank" | "scalable";

/** Which connect sheet is open. Every opening gets a new `nonce`, so the sheet starts empty instead of showing the last run. */
export type ConnectRequest = { nonce: number; open: boolean; target: ConnectTarget };

export function useConnectRequest() {
  const [request, setRequest] = useState<ConnectRequest>({ nonce: 0, open: false, target: "bank" });

  const open = useCallback((target: ConnectTarget) => setRequest((current) => ({ nonce: current.nonce + 1, open: true, target })), []);
  const close = useCallback(() => setRequest((current) => ({ ...current, open: false })), []);

  return { close, open, request };
}
