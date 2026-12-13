import { DeleteOutlined, UserDeleteOutlined } from "@ant-design/icons";
import { App, Avatar, Button, Empty, Popconfirm, Spin, Tabs, Typography } from "antd";
import { useCallback, useEffect, useState } from "react";
import { useAccountPanelHost } from "../host.js";

const { Text } = Typography;

type SocialItem = {
  id: string;
  name: string;
  title: string;
  reason?: string;
  blockedAt?: string;
};

function mapItem(raw: Record<string, unknown>): SocialItem {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    title: String(raw.title ?? ""),
    reason: raw.reason ? String(raw.reason) : undefined,
    blockedAt: raw.blockedAt ? String(raw.blockedAt) : undefined,
  };
}

export function SocialPanel() {
  const { t, api } = useAccountPanelHost();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [following, setFollowing] = useState<SocialItem[]>([]);
  const [blacklist, setBlacklist] = useState<SocialItem[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [follow, block] = await Promise.all([api.listSocial("follow"), api.listSocial("block")]);
      setFollowing((follow.items ?? []).map(mapItem));
      setBlacklist((block.items ?? []).map(mapItem));
      setLoadError(false);
    } catch {
      setFollowing([]);
      setBlacklist([]);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (id: string, label: string) => {
    try {
      await api.removeSocial(id);
      message.success(label);
      await load();
    } catch (error) {
      message.error(error instanceof Error ? error.message : t("account.social.actionFail"));
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center" }}>
        <Spin />
      </div>
    );
  }
  if (loadError) return <Empty description={t("account.social.loadFail")} />;

  return (
    <Tabs
      items={[
        {
          key: "follow",
          label: t("account.social.following", { count: following.length }),
          children:
            following.length === 0 ? (
              <Empty description={t("account.social.followingEmpty")} />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {following.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "14px 16px",
                      borderRadius: 10,
                      border: "1px solid #f1f5f9",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <Avatar size={48} style={{ background: "#2563eb", fontWeight: 700 }}>
                        {item.name.slice(0, 1)}
                      </Avatar>
                      <div>
                        <Text strong style={{ display: "block" }}>
                          {item.name}
                        </Text>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {item.title}
                        </Text>
                      </div>
                    </div>
                    <Popconfirm
                      title={t("account.social.unfollowConfirm", { name: item.name })}
                      onConfirm={() =>
                        void remove(item.id, t("account.social.unfollowed", { name: item.name }))
                      }
                    >
                      <Button size="small" icon={<UserDeleteOutlined />} danger>
                        {t("account.social.unfollow")}
                      </Button>
                    </Popconfirm>
                  </div>
                ))}
              </div>
            ),
        },
        {
          key: "block",
          label: t("account.social.blacklist", { count: blacklist.length }),
          children:
            blacklist.length === 0 ? (
              <Empty description={t("account.social.blacklistEmpty")} />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {blacklist.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "14px 16px",
                      borderRadius: 10,
                      border: "1px solid #f1f5f9",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <Avatar size={48} style={{ background: "#94a3b8" }}>
                        {item.name.slice(0, 1)}
                      </Avatar>
                      <div>
                        <Text strong style={{ display: "block" }}>
                          {item.name}
                        </Text>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {item.reason || t("account.social.noReason")} · {item.blockedAt || ""}
                        </Text>
                      </div>
                    </div>
                    <Popconfirm
                      title={t("account.social.unblockConfirm")}
                      onConfirm={() => void remove(item.id, t("account.social.unblocked"))}
                    >
                      <Button size="small" icon={<DeleteOutlined />}>
                        {t("account.social.unblock")}
                      </Button>
                    </Popconfirm>
                  </div>
                ))}
              </div>
            ),
        },
      ]}
    />
  );
}
