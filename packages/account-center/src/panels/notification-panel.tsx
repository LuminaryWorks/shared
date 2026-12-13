import { AppstoreOutlined, BellOutlined, MailOutlined, MobileOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Divider, Spin, Switch, Typography } from "antd";
import { type ReactNode, useEffect, useState } from "react";
import { useAccountPanelHost } from "../host.js";

const { Text } = Typography;

type Settings = {
  courseUpdate: boolean;
  orderStatus: boolean;
  promotions: boolean;
  systemNotice: boolean;
  replyNotice: boolean;
  smsEnabled: boolean;
  emailEnabled: boolean;
  appPush: boolean;
};

const EMPTY: Settings = {
  courseUpdate: false,
  orderStatus: false,
  promotions: false,
  systemNotice: false,
  replyNotice: false,
  smsEnabled: false,
  emailEnabled: false,
  appPush: false,
};

function mapSettings(data: Record<string, boolean>): Settings {
  return {
    courseUpdate: Boolean(data.courseUpdate),
    orderStatus: Boolean(data.orderStatus),
    promotions: Boolean(data.promotions),
    systemNotice: Boolean(data.systemNotice),
    replyNotice: Boolean(data.replyNotice),
    smsEnabled: Boolean(data.smsEnabled),
    emailEnabled: Boolean(data.emailEnabled),
    appPush: Boolean(data.appPush),
  };
}

export function NotificationPanel() {
  const { t, api } = useAccountPanelHost();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<Settings>(EMPTY);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.getNotificationSettings();
        if (cancelled) return;
        setSettings(mapSettings(data ?? {}));
        setLoadError(false);
      } catch {
        if (!cancelled) {
          setLoadError(true);
          message.error(t("notify.loadFail"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, message, t]);

  const toggle = (key: keyof Settings) => setSettings((prev) => ({ ...prev, [key]: !prev[key] }));

  const save = async () => {
    setSaving(true);
    try {
      await api.updateNotificationSettings(settings);
      message.success(t("notify.saveOk"));
    } catch (error) {
      message.error(error instanceof Error ? error.message : t("notify.saveFail"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center" }}>
        <Spin />
      </div>
    );
  }

  const rows: { key: keyof Settings; label: string; desc: string; icon?: ReactNode }[] = [
    { key: "courseUpdate", label: t("notify.courseUpdate"), desc: t("notify.courseUpdateDesc") },
    { key: "orderStatus", label: t("notify.orderStatus"), desc: t("notify.orderStatusDesc") },
    { key: "replyNotice", label: t("notify.replyNotice"), desc: t("notify.replyNoticeDesc") },
    { key: "promotions", label: t("notify.promotions"), desc: t("notify.promotionsDesc") },
    { key: "systemNotice", label: t("notify.systemNotice"), desc: t("notify.systemNoticeDesc") },
    {
      key: "smsEnabled",
      label: t("notify.smsEnabled"),
      desc: t("notify.smsEnabledDesc"),
      icon: <MobileOutlined />,
    },
    {
      key: "emailEnabled",
      label: t("notify.emailEnabled"),
      desc: t("notify.emailEnabledDesc"),
      icon: <MailOutlined />,
    },
    {
      key: "appPush",
      label: t("notify.appPush"),
      desc: t("notify.appPushDesc"),
      icon: <AppstoreOutlined />,
    },
  ];

  return (
    <div style={{ maxWidth: 560, display: "flex", flexDirection: "column", gap: 16 }}>
      {loadError ? <Alert type="error" showIcon message={t("notify.loadFail")} /> : null}
      <Card
        size="small"
        title={
          <>
            <BellOutlined style={{ marginRight: 8 }} />
            {t("notify.contentTitle")}
          </>
        }
      >
        {rows.map((row, index) => (
          <div key={row.key}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "12px 0",
                gap: 12,
              }}
            >
              <div>
                <Text strong>
                  {row.icon ? <span style={{ marginRight: 6 }}>{row.icon}</span> : null}
                  {row.label}
                </Text>
                <Text type="secondary" style={{ display: "block", fontSize: 12 }}>
                  {row.desc}
                </Text>
              </div>
              <Switch
                checked={settings[row.key]}
                disabled={loadError}
                onChange={() => toggle(row.key)}
              />
            </div>
            {index < rows.length - 1 ? <Divider style={{ margin: 0 }} /> : null}
          </div>
        ))}
      </Card>
      <Button
        type="primary"
        loading={saving}
        disabled={loadError}
        onClick={() => void save()}
        style={{ alignSelf: "flex-start" }}
      >
        {t("notify.save")}
      </Button>
    </div>
  );
}
