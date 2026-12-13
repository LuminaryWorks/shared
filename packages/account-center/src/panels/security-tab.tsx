import { Spin, Typography } from "antd";
import { useEffect, useState } from "react";
import { useAccountPanelHost } from "../host.js";

const { Text } = Typography;

export function SecurityTab() {
  const { t, api } = useAccountPanelHost();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const profile = await api.getAccountProfile();
        if (cancelled) return;
        setEmail(String(profile.email ?? ""));
        setPhone(String(profile.phone ?? ""));
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api]);

  if (loading) {
    return (
      <div style={{ padding: 32, textAlign: "center" }}>
        <Spin />
      </div>
    );
  }
  if (loadError) return <Text type="secondary">{t("account.security.loadFail")}</Text>;
  return (
    <div style={{ maxWidth: 560, display: "grid", gap: 12 }}>
      <Text type="secondary">{t("account.security.idpManagedDesc")}</Text>
      <Text>
        {t("account.security.email")}: {email || t("account.security.unbound")}
      </Text>
      <Text>
        {t("account.security.phone")}: {phone || t("account.security.unbound")}
      </Text>
      <Text type="secondary">{t("account.security.devicesPending")}</Text>
    </div>
  );
}
