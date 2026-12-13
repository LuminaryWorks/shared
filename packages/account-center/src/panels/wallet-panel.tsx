import { CrownOutlined, PlusOutlined } from "@ant-design/icons";
import { App, Button, Empty, InputNumber, Modal, Spin, Tabs, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { useAccountPanelHost } from "../host.js";

const { Text, Paragraph } = Typography;

const PAID = new Set(["paid", "fulfilled", "partially_refunded", "refund_pending", "refunded"]);

type Bucket = "subscription" | "course" | "ai_credit_pack" | "other";

function classify(raw: Record<string, unknown>): Bucket {
  const kind = String(raw.kind ?? "");
  const sku = String(raw.offeringSku ?? "");
  if (kind === "ai_credit_pack" || /\.credits\./i.test(sku)) return "ai_credit_pack";
  if (kind === "course") return "course";
  if (kind === "subscription" || String(raw.planCode ?? "")) return "subscription";
  return "other";
}

export function WalletPanel() {
  const { t, api, formatMoney, onOpenPanel, walletDemo, walletEarnings } = useAccountPanelHost();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [commerceDisabled, setCommerceDisabled] = useState(false);
  const [currency, setCurrency] = useState("CNY");
  const [totalMinor, setTotalMinor] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [byBucket, setByBucket] = useState<Record<Bucket, number>>({
    subscription: 0,
    course: 0,
    ai_credit_pack: 0,
    other: 0,
  });
  const [coupons, setCoupons] = useState<
    { id: string; title: string; amount: number; status: string; expireAt: string; note: string }[]
  >([]);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoBalance, setDemoBalance] = useState(0);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [amountYuan, setAmountYuan] = useState(100);

  const money = (minor: number) => {
    if (formatMoney) {
      try {
        return formatMoney(minor, currency);
      } catch {
        /* fall through */
      }
    }
    return `${currency} ${(minor / 100).toFixed(2)}`;
  };

  const load = async () => {
    setLoading(true);
    try {
      const couponRes = await api
        .listCoupons()
        .catch(() => ({ items: [] as Record<string, unknown>[] }));
      setCoupons(
        (couponRes.items ?? []).map((row) => ({
          id: String(row.id),
          title: String(row.title ?? ""),
          amount: Number(row.amount ?? 0),
          status: String(row.status ?? "available"),
          expireAt: String(row.expireAt ?? ""),
          note: String(row.note ?? ""),
        })),
      );
      const totals: Record<Bucket, number> = {
        subscription: 0,
        course: 0,
        ai_credit_pack: 0,
        other: 0,
      };
      let spent = 0;
      let count = 0;
      let nextCurrency = "CNY";
      let page = 1;
      let total = Number.POSITIVE_INFINITY;
      try {
        while ((page - 1) * 50 < total && page <= 20) {
          const res = await api.commerceListOrders(page, 50);
          const items = Array.isArray(res.items) ? res.items : [];
          total = Number(res.total ?? items.length);
          for (const raw of items) {
            if (!PAID.has(String(raw.status ?? ""))) continue;
            const amount = Number(raw.amountMinor ?? raw.amountCents ?? 0);
            if (!Number.isFinite(amount) || amount <= 0) continue;
            if (!count) nextCurrency = String(raw.currency ?? "CNY").toUpperCase() || "CNY";
            totals[classify(raw)] += amount;
            spent += amount;
            count += 1;
          }
          if (items.length < 50) break;
          page += 1;
        }
        setCommerceDisabled(false);
      } catch (error) {
        const text = error instanceof Error ? error.message : String(error ?? "");
        if (text.includes("COMMERCE_DISABLED")) {
          setCommerceDisabled(true);
        } else {
          throw error;
        }
      }
      if (walletDemo && api.getWallet) {
        try {
          const wallet = await api.getWallet();
          setDemoEnabled(wallet.demoRechargeEnabled === true);
          setDemoBalance(Number(wallet.balance ?? 0));
        } catch {
          setDemoEnabled(false);
          setDemoBalance(0);
        }
      }
      setCurrency(nextCurrency);
      setTotalMinor(spent);
      setOrderCount(count);
      setByBucket(totals);
      setLoadError(false);
    } catch {
      setLoadError(true);
      message.error(t("wallet.loadFail"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // Host identity is stable for a page mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const doRecharge = async () => {
    if (!api.rechargeWallet) return;
    try {
      await api.rechargeWallet(Math.round(amountYuan * 100), t("wallet.demoRecharge"));
      message.success(t("wallet.rechargeOk", { amount: amountYuan }));
      setRechargeOpen(false);
      await load();
    } catch (error) {
      message.error(error instanceof Error ? error.message : t("wallet.rechargeFail"));
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center" }}>
        <Spin />
      </div>
    );
  }
  if (loadError) return <Empty description={t("wallet.loadFail")} />;

  const tabs = [
    {
      key: "spend",
      label: t("wallet.spendOverview"),
      children: commerceDisabled ? (
        <Empty description={t("wallet.commerceDisabledHint")} />
      ) : orderCount === 0 ? (
        <Empty description={t("wallet.noSpend")} />
      ) : (
        <div style={{ display: "grid", gap: 8 }}>
          <Text>{t("wallet.spendSummary", { count: orderCount, amount: money(totalMinor) })}</Text>
          <Text type="secondary">{t("wallet.spendNotBalance")}</Text>
        </div>
      ),
    },
    {
      key: "coupons",
      label: t("wallet.coupons"),
      children:
        coupons.length === 0 ? (
          <Empty description={t("wallet.noCoupons")} />
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {coupons.map((coupon) => (
              <div
                key={coupon.id}
                style={{ border: "1px solid #eef2f7", borderRadius: 10, padding: 12 }}
              >
                <Text strong>{coupon.title}</Text>
                <Tag style={{ marginLeft: 8 }}>
                  {t(
                    coupon.status === "used"
                      ? "wallet.couponUsed"
                      : coupon.status === "expired"
                        ? "wallet.couponExpired"
                        : "wallet.couponAvailable",
                  )}
                </Tag>
                <Text type="secondary" style={{ display: "block" }}>
                  {coupon.note || t("wallet.general")}
                </Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("wallet.expiresAt", { date: coupon.expireAt || "—" })}
                </Text>
              </div>
            ))}
            <Text type="secondary">{t("wallet.couponDemoHint")}</Text>
          </div>
        ),
    },
  ];
  if (walletEarnings) {
    tabs.push({
      key: "earnings",
      label: t("wallet.earningsTab"),
      children: (
        <Empty
          description={
            <div>
              <Text strong style={{ display: "block" }}>
                {t("wallet.earningsTitle")}
              </Text>
              <Text type="secondary">{t("wallet.earningsHint")}</Text>
            </div>
          }
        />
      ),
    });
  }

  return (
    <div>
      <Paragraph type="secondary">{t("wallet.ledgerLead")}</Paragraph>
      <Paragraph type="secondary">{t("account.membershipShared")}</Paragraph>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        {[
          [t("wallet.totalSpent"), totalMinor],
          [t("wallet.spentSubscription"), byBucket.subscription],
          [t("wallet.spentCourse"), byBucket.course],
          [t("wallet.spentCredits"), byBucket.ai_credit_pack],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            style={{
              background: "#f8fafc",
              borderRadius: 12,
              padding: 16,
              border: "1px solid #eef2f7",
            }}
          >
            <Text type="secondary" style={{ fontSize: 12 }}>
              {label}
            </Text>
            <Text strong style={{ display: "block", fontSize: 22, marginTop: 4 }}>
              {commerceDisabled ? "—" : money(Number(value))}
            </Text>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        <Button icon={<CrownOutlined />} onClick={() => onOpenPanel?.("membership")}>
          {t("wallet.goMembership")}
        </Button>
        {demoEnabled ? (
          <Button type="dashed" icon={<PlusOutlined />} onClick={() => setRechargeOpen(true)}>
            {t("wallet.demoRecharge")}
          </Button>
        ) : null}
      </div>
      {demoEnabled ? (
        <Paragraph type="secondary">
          {t("wallet.demoBalanceHint", { amount: (demoBalance / 100).toFixed(2) })}
        </Paragraph>
      ) : null}
      {commerceDisabled ? (
        <Paragraph type="secondary">{t("wallet.commerceDisabledHint")}</Paragraph>
      ) : null}
      <Tabs items={tabs} />
      <Modal
        title={t("wallet.demoRecharge")}
        open={rechargeOpen}
        onCancel={() => setRechargeOpen(false)}
        onOk={() => void doRecharge()}
        okText={t("wallet.confirmRecharge")}
      >
        <Text type="secondary" style={{ display: "block", marginBottom: 12 }}>
          {t("wallet.amountYuanHint")}
        </Text>
        <InputNumber
          min={1}
          max={10000}
          value={amountYuan}
          onChange={(value) => setAmountYuan(Number(value) || 1)}
          addonAfter={t("wallet.yuan")}
          style={{ width: "100%" }}
        />
      </Modal>
    </div>
  );
}
