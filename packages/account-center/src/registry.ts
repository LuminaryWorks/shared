/**
 * Account center panel registry — single source for BlockyEdu edu / code web.
 * Mirrors BlockyEdu `contracts/api/account-center.panels.json`.
 */

export type AccountProduct = "edu" | "code";
export type AccountPanelScope = "shared" | "edu" | "code";
export type AccountGroupId = "learn" | "social" | "benefits" | "system";
export type AccountIconKey =
  | "dashboard"
  | "book"
  | "shopping"
  | "trophy"
  | "star"
  | "message"
  | "team"
  | "gift"
  | "crown"
  | "wallet"
  | "setting"
  | "bell";

export interface AccountPanelDef {
  id: string;
  group: AccountGroupId;
  scope: AccountPanelScope;
  labelKey: string;
  icon: AccountIconKey;
  /** Route alias; menu highlights `aliasOf` when this id is active. */
  aliasOf?: string;
  /** Hidden from the menu; only reachable via URL. */
  hidden?: boolean;
}

export interface AccountSettingsTabDef {
  id: string;
  scope: AccountPanelScope;
}

export const ACCOUNT_GROUPS: readonly { id: AccountGroupId; labelKey: string }[] = [
  { id: "learn", labelKey: "account.groupLearn" },
  { id: "social", labelKey: "account.groupSocial" },
  { id: "benefits", labelKey: "account.groupBenefits" },
  { id: "system", labelKey: "account.groupSystem" },
];

export const ACCOUNT_PANELS: readonly AccountPanelDef[] = [
  { id: "overview", group: "learn", scope: "edu", labelKey: "account.overview", icon: "dashboard" },
  { id: "courses", group: "learn", scope: "edu", labelKey: "account.courses", icon: "book" },
  {
    id: "purchases",
    group: "learn",
    scope: "edu",
    labelKey: "account.purchases",
    icon: "shopping",
  },
  {
    id: "certificates",
    group: "learn",
    scope: "edu",
    labelKey: "account.certificates",
    icon: "trophy",
  },
  { id: "favorites", group: "learn", scope: "edu", labelKey: "account.favorites", icon: "star" },
  {
    id: "wrong-answers",
    group: "learn",
    scope: "edu",
    labelKey: "wrongAnswers.title",
    icon: "book",
  },
  {
    id: "messages",
    group: "social",
    scope: "shared",
    labelKey: "account.messages.title",
    icon: "message",
  },
  {
    id: "following",
    group: "social",
    scope: "shared",
    labelKey: "account.followingAndBlock",
    icon: "team",
  },
  {
    id: "blacklist",
    group: "social",
    scope: "shared",
    labelKey: "account.followingAndBlock",
    icon: "team",
    aliasOf: "following",
    hidden: true,
  },
  { id: "invite", group: "social", scope: "shared", labelKey: "account.invite", icon: "gift" },
  {
    id: "membership",
    group: "benefits",
    scope: "shared",
    labelKey: "account.membership",
    icon: "crown",
  },
  { id: "wallet", group: "benefits", scope: "shared", labelKey: "account.wallet", icon: "wallet" },
  {
    id: "settings",
    group: "system",
    scope: "shared",
    labelKey: "account.settings",
    icon: "setting",
  },
  {
    id: "notifications",
    group: "system",
    scope: "shared",
    labelKey: "account.notifications",
    icon: "bell",
  },
];

export const ACCOUNT_SETTINGS_TABS: readonly AccountSettingsTabDef[] = [
  { id: "profile", scope: "shared" },
  { id: "ai", scope: "shared" },
  { id: "security", scope: "shared" },
  { id: "verification", scope: "edu" },
  { id: "qualification", scope: "edu" },
  { id: "speech", scope: "edu" },
];

export const DEFAULT_ACCOUNT_PANEL: Record<AccountProduct, string> = {
  edu: "overview",
  code: "membership",
};

function inProduct(scope: AccountPanelScope, product: AccountProduct): boolean {
  return scope === "shared" || scope === product;
}

/** Panels a product may show (before host-level availability filtering). */
export function panelsForProduct(product: AccountProduct): AccountPanelDef[] {
  return ACCOUNT_PANELS.filter((p) => inProduct(p.scope, product));
}

export function settingsTabsForProduct(product: AccountProduct): string[] {
  return ACCOUNT_SETTINGS_TABS.filter((t) => inProduct(t.scope, product)).map((t) => t.id);
}

export interface AccountMenuGroup {
  id: AccountGroupId;
  labelKey: string;
  panels: AccountPanelDef[];
}

/**
 * Menu groups for a product. Empty groups are dropped, so code never renders "Learn".
 * `enabled` lets a host hide shared panels whose backend is not ready yet.
 */
export function menuGroupsForProduct(
  product: AccountProduct,
  enabled?: (panelId: string) => boolean,
): AccountMenuGroup[] {
  const panels = panelsForProduct(product).filter((p) => !p.hidden && (enabled?.(p.id) ?? true));
  return ACCOUNT_GROUPS.map((g) => ({
    id: g.id,
    labelKey: g.labelKey,
    panels: panels.filter((p) => p.group === g.id),
  })).filter((g) => g.panels.length > 0);
}

export function findAccountPanel(id: string | null | undefined): AccountPanelDef | undefined {
  return ACCOUNT_PANELS.find((p) => p.id === id);
}

export function isAccountPanel(
  value: string | null | undefined,
  product: AccountProduct = "edu",
): value is string {
  if (!value) return false;
  return panelsForProduct(product).some((p) => p.id === value);
}

export function parseAccountPanel(
  value: string | null | undefined,
  product: AccountProduct = "edu",
  enabled?: (panelId: string) => boolean,
): string {
  if (isAccountPanel(value, product) && (enabled?.(value) ?? true)) return value;
  const fallback = DEFAULT_ACCOUNT_PANEL[product];
  if (enabled?.(fallback) ?? true) return fallback;
  const first = menuGroupsForProduct(product, enabled)[0]?.panels[0];
  return first?.id ?? fallback;
}

export function parseAccountSettingsTab(
  value: string | null | undefined,
  product: AccountProduct = "edu",
): string {
  if (value && settingsTabsForProduct(product).includes(value)) return value;
  return "profile";
}

export function menuKeyForPanel(panelId: string): string {
  return findAccountPanel(panelId)?.aliasOf ?? panelId;
}

/**
 * Only same-origin paths under one of `prefixes` may be used as a return target.
 * Edu uses `/courses/`; code uses `/workspace`, `/projects`, `/samples`.
 */
export function safeReturnPath(
  value: string | null | undefined,
  prefixes: readonly string[],
): string | null {
  if (!value) return null;
  const path = value.trim();
  if (!path.startsWith("/")) return null;
  if (path.startsWith("//") || path.includes("://") || path.includes("\\")) return null;
  const pathname = path.split(/[?#]/)[0] ?? "";
  // A prefix ending in "/" matches children only; otherwise it matches itself and children.
  const ok = prefixes.some((p) =>
    p.endsWith("/") ? pathname.startsWith(p) : pathname === p || pathname.startsWith(`${p}/`),
  );
  return ok ? path : null;
}

export interface AccountHrefOptions {
  product?: AccountProduct;
  tab?: string | null;
  from?: string | null;
  /** Allowed return prefixes for `from`. */
  returnPrefixes?: readonly string[];
}

export function accountHref(panel: string, opts: AccountHrefOptions = {}): string {
  const product = opts.product ?? "edu";
  const params = new URLSearchParams();
  params.set("panel", panel);
  if (panel === "settings") {
    params.set("tab", parseAccountSettingsTab(opts.tab, product));
  }
  const from = safeReturnPath(opts.from ?? null, opts.returnPrefixes ?? ["/courses/"]);
  if (from) params.set("from", from);
  return `/account?${params.toString()}`;
}
