import {
  BellOutlined,
  BookOutlined,
  CrownOutlined,
  DashboardOutlined,
  GiftOutlined,
  MenuOutlined,
  MessageOutlined,
  SettingOutlined,
  ShoppingOutlined,
  StarOutlined,
  TeamOutlined,
  TrophyOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { Avatar, Badge, Button, Drawer, Menu, Typography } from "antd";
import { type ReactNode, useState } from "react";
import {
  type AccountIconKey,
  type AccountProduct,
  findAccountPanel,
  menuGroupsForProduct,
  menuKeyForPanel,
} from "./registry.js";

const { Text } = Typography;

const ICONS: Record<AccountIconKey, ReactNode> = {
  dashboard: <DashboardOutlined />,
  book: <BookOutlined />,
  shopping: <ShoppingOutlined />,
  trophy: <TrophyOutlined />,
  star: <StarOutlined />,
  message: <MessageOutlined />,
  team: <TeamOutlined />,
  gift: <GiftOutlined />,
  crown: <CrownOutlined />,
  wallet: <WalletOutlined />,
  setting: <SettingOutlined />,
  bell: <BellOutlined />,
};

export interface AccountShellStat {
  label: string;
  value: ReactNode;
}

export interface AccountShellProps {
  product: AccountProduct;
  /** Host translator; the shell only passes registry keys such as `account.groupSocial`. */
  t: (key: string) => string;
  displayName: string;
  avatarUrl?: string;
  /** Membership tag etc., shown under the name. */
  badge?: ReactNode;
  /** Sidebar statistics. Omit when the product has no meaningful numbers yet. */
  stats?: readonly AccountShellStat[];
  activePanel: string;
  onSelect: (panelId: string) => void;
  /** Hide shared panels whose backend is not ready for this host. */
  enabledPanels?: (panelId: string) => boolean;
  /** Count appended to a menu label, e.g. `courses: 3`. */
  menuCounts?: Readonly<Record<string, number>>;
  /** Unread-style badge on a menu item, e.g. `messages: 2`. */
  menuBadges?: Readonly<Record<string, number>>;
  /** Alert or return banner above the panel. */
  banner?: ReactNode;
  openMenuLabel: string;
  children: ReactNode;
}

function StatRow({ stats, profile }: { stats: readonly AccountShellStat[]; profile?: boolean }) {
  return (
    <div className={profile ? "account-stat-row account-stat-row--profile" : "account-stat-row"}>
      {stats.map((s) => (
        <div key={s.label}>
          <Text strong className="account-stat-row__value">
            {s.value}
          </Text>
          <Text type="secondary" style={{ fontSize: 11 }}>
            {s.label}
          </Text>
        </div>
      ))}
    </div>
  );
}

export function AccountShell(props: AccountShellProps) {
  const {
    product,
    t,
    displayName,
    avatarUrl,
    badge,
    stats,
    activePanel,
    onSelect,
    enabledPanels,
    menuCounts,
    menuBadges,
    banner,
    openMenuLabel,
    children,
  } = props;
  const [navOpen, setNavOpen] = useState(false);

  const items = menuGroupsForProduct(product, enabledPanels).map((g) => ({
    type: "group" as const,
    key: g.id,
    label: (
      <Text type="secondary" style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.5 }}>
        {t(g.labelKey)}
      </Text>
    ),
    children: g.panels.map((p) => {
      const count = menuCounts?.[p.id];
      const badgeCount = menuBadges?.[p.id] ?? 0;
      const text = count === undefined ? t(p.labelKey) : `${t(p.labelKey)} (${count})`;
      return {
        key: p.id,
        icon: ICONS[p.icon],
        label:
          badgeCount > 0 ? (
            <span
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
            >
              {text}
              <Badge count={badgeCount} size="small" style={{ fontSize: 10 }} />
            </span>
          ) : (
            text
          ),
      };
    }),
  }));

  const renderMenu = () => (
    <Menu
      mode="inline"
      selectedKeys={[menuKeyForPanel(activePanel)]}
      items={items}
      style={{ border: "none", fontSize: 13 }}
      onClick={({ key }) => {
        setNavOpen(false);
        onSelect(String(key));
      }}
    />
  );

  const panel = findAccountPanel(activePanel);
  const title = panel ? t(panel.labelKey) : "";
  const hasStats = Boolean(stats && stats.length > 0);

  return (
    <div className="account-page">
      <div className="account-shell">
        <div className="account-sidebar">
          <div className="account-profile">
            <Avatar
              size={64}
              src={avatarUrl}
              style={{ background: "#2563eb", fontSize: 24, fontWeight: 700, marginBottom: 10 }}
            >
              {displayName.slice(0, 1)}
            </Avatar>
            <Text strong style={{ fontSize: 15, display: "block", marginBottom: 4 }}>
              {displayName}
            </Text>
            {badge}
            {hasStats && stats ? (
              <StatRow stats={stats} profile />
            ) : null}
          </div>
          <div className="account-menu">{renderMenu()}</div>
        </div>

        <div className="account-main">
          <div className="account-mobile-bar">
            <Avatar size={40} src={avatarUrl} style={{ background: "#2563eb", flexShrink: 0 }}>
              {displayName.slice(0, 1)}
            </Avatar>
            <div className="account-mobile-bar__id">
              <Text strong style={{ display: "block" }}>
                {displayName}
              </Text>
              {badge}
            </div>
            {hasStats && stats ? <StatRow stats={stats} /> : null}
          </div>

          <div className="account-main-card">
            <div className="account-panel-head">
              <Text strong className="account-panel-title">
                {title}
              </Text>
              <Button
                className="account-nav-btn"
                icon={<MenuOutlined />}
                onClick={() => setNavOpen(true)}
                aria-label={openMenuLabel}
              >
                {openMenuLabel}
              </Button>
            </div>
            {banner}
            {children}
          </div>
        </div>
      </div>
      <Drawer
        title={displayName}
        placement="left"
        open={navOpen}
        onClose={() => setNavOpen(false)}
        styles={{ body: { padding: 0 } }}
      >
        {renderMenu()}
      </Drawer>
    </div>
  );
}
