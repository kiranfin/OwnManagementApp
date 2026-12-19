import { ConnectRequest } from "../../hooks/useConnectRequest";
import { FintsConnectSheet } from "./FintsConnectSheet";
import { ScalableConnectSheet } from "./ScalableConnectSheet";

/** Both connect sheets for the screens that can start a connection. The `nonce` of a request remounts the sheet. */
export function FinanceConnectSheets({ onClose, request }: { onClose: () => void; request: ConnectRequest }) {
  return request.target === "bank" ? (
    <FintsConnectSheet key={request.nonce} onClose={onClose} visible={request.open} />
  ) : (
    <ScalableConnectSheet key={request.nonce} onClose={onClose} visible={request.open} />
  );
}
