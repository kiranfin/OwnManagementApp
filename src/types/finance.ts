/** Wire types of `/api/finance`. Money is whole cents, percent changes are basis points (1 % = 100), dates are ISO strings. */

export type FinanceRange = "1W" | "1M" | "6M" | "1J";

export type FinanceAccountKind = "CARD" | "CASH" | "DEPOT" | "GIRO" | "SAVINGS";
export type FinanceConnectionKind = "FINTS" | "SCALABLE";
export type FinanceConnectionStatus = "EXPIRED" | "FAILING" | "NEEDS_APPROVAL" | "OK";

export type FinanceAccount = {
  balanceAt: string | null;
  balanceCents: number | null;
  connectionId: string;
  currency: string;
  /** Masked on the server, `DE89 **** 3000`. */
  ibanMasked: string | null;
  id: string;
  institution: string;
  kind: FinanceAccountKind;
  name: string;
  visible: boolean;
};

export type FinanceChange = { bp: number; cents: number };

export type FinanceOverviewAccount = FinanceAccount & { dayChange: FinanceChange | null; sharePercent: number };

export type FinanceTransaction = {
  accountId: string;
  amountCents: number;
  bookingDate: string;
  counterparty: string | null;
  id: string;
  kind: string | null;
  pending: boolean;
  purpose: string | null;
  valueDate: string | null;
};

export type FinanceConnection = {
  expiresAt: string | null;
  id: string;
  institution: string;
  kind: FinanceConnectionKind;
  lastError: string | null;
  lastSuccessAt: string | null;
  status: FinanceConnectionStatus;
};

export type FinanceConnectionWithAccounts = FinanceConnection & { accounts: FinanceAccount[] };

export type FinancePoint = { day: string; totalCents: number };
export type FinanceRangeView = { deltaBp: number | null; deltaCents: number | null; points: FinancePoint[] };

export type FinanceOverview = {
  accounts: FinanceOverviewAccount[];
  asOf: string | null;
  connections: FinanceConnection[];
  ranges: Record<FinanceRange, FinanceRangeView>;
  recent: FinanceTransaction[];
  totalCents: number;
};

export type FinanceMonth = { daysLeft: number; incomeCents: number; month: string; netCents: number; spentCents: number };
export type FinanceAccountDetail = { account: FinanceAccount; month: FinanceMonth };
export type FinanceTransactionPage = { items: FinanceTransaction[]; nextCursor: string | null };

export type FinanceHolding = {
  accountId: string;
  costCents: number | null;
  dayChangeBp: number | null;
  gain: FinanceChange | null;
  id: string;
  isin: string;
  name: string;
  /** Decimal text, the quantity of an ETF can have many places. */
  quantity: string;
  sharePercent: number;
  valueCents: number | null;
};

export type FinanceSavingsPlan = { amountCents: number; id: string; interval: string; isin: string; name: string; nextDate: string | null };

export type FinanceDepot = {
  account: FinanceAccount;
  cash: FinanceAccount | null;
  chart: { deltaBp: number | null; deltaCents: number | null; points: FinancePoint[]; range: FinanceRange; source: "scalable" | "snapshots" };
  connection: FinanceConnection;
  dayChange: FinanceChange | null;
  gain: FinanceChange | null;
  holdings: FinanceHolding[];
  savingsPlans: FinanceSavingsPlan[];
};

/** A bank dialog: finished, waiting for the push approval in the banking app, or failed. */
export type FinanceDialog<T> = { challenge: string; pendingId: string; status: "approval" } | { message: string; status: "failed" } | { result: T; status: "done" };

export type FintsConnectForm = { bankUrl: string; blz: string; loginName: string; pin: string };
export type FintsConnected = { accounts: FinanceAccount[]; connectionId: string };

export type ScalableLoginStart = { code: string | null; expiresAt: string; loginId: string; url: string };
export type ScalablePortfolio = { id: string; name: string };
export type ScalableLoginState =
  | { status: "waiting" }
  | { status: "expired" }
  | { message: string; status: "failed" }
  | { connectionId: string; portfolios: ScalablePortfolio[]; status: "done" };
