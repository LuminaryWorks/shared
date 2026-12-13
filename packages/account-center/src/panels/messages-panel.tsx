import { CheckOutlined } from "@ant-design/icons";
import { App, Badge, Button, Empty, Input, List, Spin, Tag, Typography } from "antd";
import { useCallback, useEffect, useState } from "react";
import { useAccountPanelHost } from "../host.js";

const { Text } = Typography;

type MsgType = "system" | "order" | "course" | "reply" | "like";

type MessageRow = {
  id: string;
  type: MsgType;
  title: string;
  content: string;
  time: string;
  read: boolean;
};

const TYPE_LABEL: Record<MsgType, string> = {
  system: "account.messages.system",
  order: "account.messages.order",
  course: "account.messages.course",
  reply: "account.messages.reply",
  like: "account.messages.like",
};

export function MessagesPanel() {
  const { t, api } = useAccountPanelHost();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [filter, setFilter] = useState<MsgType | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [replies, setReplies] = useState<
    { id: string; senderName: string; content: string; time: string }[]
  >([]);
  const [draft, setDraft] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listMessages();
      setMessages(
        (res.items ?? []).map((raw) => ({
          id: String(raw.id),
          type: (raw.type as MsgType) || "system",
          title: String(raw.title ?? ""),
          content: String(raw.content ?? ""),
          time: String(raw.time ?? ""),
          read: Boolean(raw.read),
        })),
      );
      setLoadError(false);
    } catch {
      setMessages([]);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const unreadCount = messages.filter((row) => !row.read).length;
  const displayed =
    filter === "all"
      ? messages
      : filter === "reply"
        ? messages.filter((row) => row.type === "reply" || row.type === "like")
        : messages.filter((row) => row.type === filter);

  const openThread = async (row: MessageRow) => {
    if (!row.read) {
      try {
        await api.readMessage(row.id);
        setMessages((prev) =>
          prev.map((item) => (item.id === row.id ? { ...item, read: true } : item)),
        );
      } catch {
        message.error(t("account.messages.actionFail"));
      }
    }
    setOpenId(row.id);
    try {
      const res = await api.listMessageReplies(row.id);
      setReplies(
        (res.items ?? []).map((raw) => ({
          id: String(raw.id),
          senderName: String(raw.senderName ?? ""),
          content: String(raw.content ?? ""),
          time: String(raw.time ?? ""),
        })),
      );
    } catch {
      setReplies([]);
      message.error(t("account.messages.loadFail"));
    }
  };

  const sendReply = async () => {
    if (!openId || !draft.trim()) return;
    try {
      await api.addMessageReply(openId, draft.trim());
      setDraft("");
      const res = await api.listMessageReplies(openId);
      setReplies(
        (res.items ?? []).map((raw) => ({
          id: String(raw.id),
          senderName: String(raw.senderName ?? ""),
          content: String(raw.content ?? ""),
          time: String(raw.time ?? ""),
        })),
      );
    } catch (error) {
      message.error(error instanceof Error ? error.message : t("account.messages.actionFail"));
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center" }}>
        <Spin />
      </div>
    );
  }
  if (loadError) return <Empty description={t("account.messages.loadFail")} />;

  const tabs: { key: MsgType | "all"; label: string }[] = [
    { key: "all", label: t("account.messages.all") },
    { key: "system", label: t("account.messages.system") },
    { key: "order", label: t("account.messages.order") },
    { key: "course", label: t("account.messages.course") },
    { key: "reply", label: t("account.messages.interaction") },
  ];

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {tabs.map((tab) => (
            <Button
              key={tab.key}
              size="small"
              type={filter === tab.key ? "primary" : "default"}
              onClick={() => setFilter(tab.key)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
        <Button
          size="small"
          icon={<CheckOutlined />}
          disabled={unreadCount === 0}
          onClick={() => {
            void api
              .readAllMessages()
              .then(() => setMessages((prev) => prev.map((row) => ({ ...row, read: true }))))
              .catch(() => message.error(t("account.messages.actionFail")));
          }}
        >
          {unreadCount > 0
            ? t("account.messages.markAllReadCount", { count: unreadCount })
            : t("account.messages.markAllRead")}
        </Button>
      </div>
      {displayed.length === 0 ? (
        <Empty description={t("account.noMessages")} />
      ) : (
        <List
          dataSource={displayed}
          renderItem={(row) => (
            <List.Item>
              <button
                type="button"
                onClick={() => void openThread(row)}
                style={{
                  width: "100%",
                  border: "none",
                  background: "transparent",
                  textAlign: "left",
                  cursor: "pointer",
                  opacity: row.read ? 0.75 : 1,
                  font: "inherit",
                  color: "inherit",
                }}
              >
                <Badge dot={!row.read}>
                  <Text strong={!row.read}>{row.title}</Text>
                </Badge>
                <Tag style={{ marginLeft: 8 }}>{t(TYPE_LABEL[row.type] ?? TYPE_LABEL.system)}</Tag>
                <Text type="secondary" style={{ display: "block" }}>
                  {row.content}
                </Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {row.time}
                </Text>
              </button>
            </List.Item>
          )}
        />
      )}
      {openId ? (
        <div style={{ marginTop: 16, borderTop: "1px solid #f1f5f9", paddingTop: 12 }}>
          {replies.map((reply) => (
            <div key={reply.id} style={{ marginBottom: 8 }}>
              <Text strong>{reply.senderName}</Text>
              <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>
                {reply.time}
              </Text>
              <div>{reply.content}</div>
            </div>
          ))}
          <Input.TextArea
            rows={2}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t("account.messages.reply")}
          />
          <Button type="primary" style={{ marginTop: 8 }} onClick={() => void sendReply()}>
            {t("account.messages.reply")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
