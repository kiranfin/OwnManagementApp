import { apiRequest } from "./client";
import {
  FinanceAccountDetail,
  FinanceConnectionWithAccounts,
  FinanceDepot,
  FinanceDialog,
  FinanceOverview,
  FinanceRange,
  FinanceTransactionPage,
  FintsConnected,
  FintsConnectForm,
  ScalableLoginStart,
  ScalableLoginState
} from "../types";

/** The bank answers within 30 seconds, the backend waits for it before it asks for the approval. */
const BANK_WAIT_MS = 40_000;
/** `sc login` prints its code within 15 seconds. */
const LOGIN_START_WAIT_MS = 20_000;
/** The first read of a bank can take a while, the app does not wait for the full read of a depot. */
const SYNC_WAIT_MS = 60_000;

export type TransactionsQuery = { cursor?: string; direction?: "newer" | "older"; q?: string };

function queryString(query: TransactionsQuery) {
  const params = new URLSearchParams();
  if (query.cursor) params.set("cursor", query.cursor);
  if (query.direction) params.set("direction", query.direction);
  if (query.q) params.set("q", query.q);
  const text = params.toString();
  return text ? `?${text}` : "";
}

/** Finanzen is read only: nothing here moves money, trades or changes a savings plan, and nothing may be added that does. */
export const financeApi = {
  account: (token: string, accountId: string) => apiRequest<FinanceAccountDetail>(`/finance/accounts/${accountId}`, { token }),
  chooseDepot: (token: string, connectionId: string, portfolioId: string) =>
    apiRequest<{ connectionId: string }>(`/finance/connections/${connectionId}/portfolio`, { body: { portfolioId }, method: "PUT", token }),
  connectFints: (token: string, form: FintsConnectForm) =>
    apiRequest<FinanceDialog<FintsConnected>>("/finance/fints/connect", { body: form, method: "POST", timeoutMs: BANK_WAIT_MS, token }),
  connections: (token: string) => apiRequest<FinanceConnectionWithAccounts[]>("/finance/connections", { token }),
  depot: (token: string, range: FinanceRange) => apiRequest<FinanceDepot>(`/finance/depot?range=${range}`, { token }),
  overview: (token: string) => apiRequest<FinanceOverview>("/finance/overview", { token }),
  pollFints: (token: string, pendingId: string) => apiRequest<FinanceDialog<unknown>>(`/finance/fints/pending/${pendingId}`, { timeoutMs: BANK_WAIT_MS, token }),
  pollScalableLogin: (token: string, loginId: string) => apiRequest<ScalableLoginState>(`/finance/scalable/login/${loginId}`, { token }),
  removeConnection: (token: string, connectionId: string) => apiRequest<{ success: true }>(`/finance/connections/${connectionId}`, { method: "DELETE", token }),
  setVisibleAccounts: (token: string, connectionId: string, visibleIds: string[]) =>
    apiRequest<FinanceConnectionWithAccounts>(`/finance/connections/${connectionId}/accounts`, { body: { visibleIds }, method: "PUT", token }),
  startScalableLogin: (token: string) => apiRequest<ScalableLoginStart>("/finance/scalable/login", { method: "POST", timeoutMs: LOGIN_START_WAIT_MS, token }),
  syncConnection: (token: string, connectionId: string) =>
    apiRequest<FinanceDialog<void>>(`/finance/connections/${connectionId}/sync`, { method: "POST", timeoutMs: SYNC_WAIT_MS, token }),
  transactions: (token: string, accountId: string, query: TransactionsQuery) =>
    apiRequest<FinanceTransactionPage>(`/finance/accounts/${accountId}/transactions${queryString(query)}`, { token }),
  /** Asks for the password of the signed in user once more ("PIN vergessen"). Resolves on 204, rejects with 401 or 429. */
  verifyPassword: (token: string, password: string) => apiRequest<void>("/auth/verify-password", { body: { password }, method: "POST", token })
};
