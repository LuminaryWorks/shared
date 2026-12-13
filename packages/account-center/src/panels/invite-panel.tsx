import { CopyOutlined, GiftOutlined, TeamOutlined, WalletOutlined } from "@ant-design/icons";
import { App, Button, Card, Empty, Spin, Steps, Table, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { useAccountPanelHost } from "../host.js";

const { Text } = Typography;

type InviteRecord = {
  id: string;
  name: string;
  joinDate: string;
  reward: number;
  status: "settled" | "pending";
};

export function InvitePanel() {
  const { t, api } = useAccountPanelHost();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [stats, setStats] = useState({
    totalInvited: 0,
    totalReward: 0,
    pendingReward: 0,
    inviteCode: "",
    inviteLink: "",
  });
  const [records, setRecords] = useState<InviteRecord[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.getInvite();
        if (cancelled) return;
        const raw = (data.stats ?? {}) as Record<string, unknown>;
        setStats({
          totalInvited: Number(raw.totalInvited ?? 0),
          totalReward: Number(raw.totalReward ?? 0),
          pendingReward: Number(raw.pendingReward ?? 0),
          inviteCode: String(raw.inviteCode ?? ""),
          inviteLink: String(raw.inviteLink ?? ""),
        });
        setRecords(
          Array.isArray(data.records)
            ? (data.records as Record<string, unknown>[]).map((row) => ({
                id: String(row.id),
                name: String(row.name ?? ""),
                joinDate: String(row.joinDate ?? ""),
                reward: Number(row.reward ?? 0),
                status: row.status === "settled" ? "settled" : "pending",
              }))
            : [],
        );
        setLoadError(false);
      } catch {
        if (!cancelled) {
          setLoadError(true);
          message.error(t("invite.loadFail"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, message, t]);

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center" }}>
        <Spin />
      </div>
    );
  }
  if (loadError) return <Empty description={t("invite.loadFail")} />;

  const copy = () => {
    void navigator.clipboard.writeText(stats.inviteLink || stats.inviteCode).then(
      () => message.success(t("invite.copied")),
      () => message.error(t("invite.loadFail")),
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
        }}
      >
        {[
          {
            icon: <TeamOutlined />,
            label: t("invite.invitedFriends"),
            value: `${stats.totalInvited}${t("invite.peopleUnit")}`,
          },
          { icon: <WalletOutlined />, label: t("invite.totalReward"), value: `¥${stats.totalReward}` },
          {
            icon: <GiftOutlined />,
            label: t("invite.pendingReward"),
            value: `¥${stats.pendingReward}`,
          },
        ].map((item) => (
          <Card key={item.label} size="small">
            <Text type="secondary">{item.label}</Text>
            <div>
              <Text strong style={{ fontSize: 20 }}>
                {item.value}
              </Text>
            </div>
          </Card>
        ))}
      </div>
      <Card size="small" title={t("invite.myCode")}>
        <Text code style={{ fontSize: 18 }}>
          {stats.inviteCode}
        </Text>
        <Button type="primary" icon={<CopyOutlined />} onClick={copy} style={{ marginLeft: 12 }}>
          {t("invite.copyLink")}
        </Button>
        <Text type="secondary" style={{ display: "block", marginTop: 8 }}>
          {stats.inviteLink}
        </Text>
      </Card>
      <Card size="small" title={t("invite.rulesTitle")}>
        <Steps
          orientation="vertical"
          size="small"
          current={3}
          items={[
            { title: t("invite.step1Title"), content: t("invite.step1Desc") },
            { title: t("invite.step2Title"), content: t("invite.step2Desc") },
            { title: t("invite.step3Title"), content: t("invite.step3Desc") },
          ]}
        />
      </Card>
      <Card size="small" title={t("invite.recordsTitle")}>
        <Table
          rowKey="id"
          dataSource={records}
          pagination={false}
          locale={{ emptyText: <Empty description={t("invite.empty")} /> }}
          columns={[
            { title: t("invite.colFriend"), dataIndex: "name" },
            { title: t("invite.colJoinDate"), dataIndex: "joinDate" },
            {
              title: t("invite.colReward"),
              dataIndex: "reward",
              render: (value: number) => <Text strong>+¥{value}</Text>,
            },
            {
              title: t("invite.colStatus"),
              dataIndex: "status",
              render: (value: InviteRecord["status"]) => (
                <Tag color={value === "settled" ? "success" : "warning"}>
                  {t(value === "settled" ? "invite.settled" : "invite.pending")}
                </Tag>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
