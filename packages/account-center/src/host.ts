import { createContext, useContext } from "react";

export type AccountTranslate = (
  key: string,
  vars?: Record<string, string | number>,
) => string;

export type AccountPanelApi = {
  listMessages: () => Promise<{ items: Record<string, unknown>[]; unread?: number }>;
  readMessage: (id: string) => Promise<unknown>;
  readAllMessages: () => Promise<unknown>;
  listMessageReplies: (id: string) => Promise<{ items: Record<string, unknown>[] }>;
  addMessageReply: (id: string, content: string) => Promise<unknown>;
  listSocial: (type?: "follow" | "block") => Promise<{ items: Record<string, unknown>[] }>;
  removeSocial: (id: string) => Promise<unknown>;
  getInvite: () => Promise<Record<string, unknown>>;
  getNotificationSettings: () => Promise<Record<string, boolean>>;
  updateNotificationSettings: (settings: Record<string, boolean>) => Promise<unknown>;
  listCoupons: () => Promise<{ items: Record<string, unknown>[] }>;
  commerceListOrders: (
    page?: number,
    pageSize?: number,
  ) => Promise<{ items: Record<string, unknown>[]; total?: number }>;
  getWallet?: () => Promise<Record<string, unknown>>;
  rechargeWallet?: (amount: number, note?: string) => Promise<unknown>;
  getAccountProfile: () => Promise<Record<string, unknown>>;
  updateAccountProfile: (body: Record<string, unknown>) => Promise<Record<string, unknown>>;
};

export type AccountPanelHost = {
  t: AccountTranslate;
  api: AccountPanelApi;
  formatMoney?: (amountMinor: number, currency: string) => string;
  onOpenPanel?: (panel: string) => void;
  /** Education wallet keeps the lab demo ledger and creator earnings tab. */
  walletDemo?: boolean;
  walletEarnings?: boolean;
};

const HostContext = createContext<AccountPanelHost | null>(null);

export const AccountPanelHostProvider = HostContext.Provider;

export function useAccountPanelHost(): AccountPanelHost {
  const host = useContext(HostContext);
  if (!host) {
    throw new Error("Account panel host is missing");
  }
  return host;
}
