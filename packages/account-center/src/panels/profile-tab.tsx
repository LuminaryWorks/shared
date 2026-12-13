import { UserOutlined } from "@ant-design/icons";
import { App, Button, Form, Input, Radio, Select, Spin } from "antd";
import { type ReactNode, useEffect, useState } from "react";
import { useAccountPanelHost } from "../host.js";

export function ProfileTab({ languageControl }: { languageControl?: ReactNode }) {
  const { t, api } = useAccountPanelHost();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const profile = await api.getAccountProfile();
        if (cancelled) return;
        form.setFieldsValue({
          name: profile.name ?? "",
          bio: profile.bio ?? "",
          gender: profile.gender ?? "secret",
          location: profile.location ?? "",
          website: profile.website ?? "",
          email: profile.email ?? "",
          phone: profile.phone ?? "",
          birthday: profile.birthday ? String(profile.birthday) : "",
        });
      } catch {
        // Host auth name remains visible in the shell if the profile is new.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, form]);

  if (loading) {
    return (
      <div style={{ padding: 32, textAlign: "center" }}>
        <Spin />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 560 }}>
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={async (vals) => {
          setSaving(true);
          try {
            const birthday =
              typeof vals.birthday === "string" && vals.birthday ? vals.birthday : null;
            await api.updateAccountProfile({
              name: vals.name,
              bio: vals.bio,
              gender: vals.gender,
              location: vals.location,
              website: vals.website,
              email: vals.email,
              phone: vals.phone,
              birthday,
            });
            message.success(t("account.profileSaved"));
          } catch (error) {
            message.error(error instanceof Error ? error.message : t("account.profile.saveFail"));
          } finally {
            setSaving(false);
          }
        }}
      >
        {languageControl ? (
          <Form.Item label={t("account.profileLanguage")}>{languageControl}</Form.Item>
        ) : null}
        <Form.Item
          name="name"
          label={t("account.profile.nickname")}
          rules={[{ required: true, message: t("account.profile.nicknameRequired") }]}
        >
          <Input prefix={<UserOutlined />} />
        </Form.Item>
        <Form.Item name="email" label={t("account.security.email")}>
          <Input />
        </Form.Item>
        <Form.Item name="phone" label={t("account.security.phone")}>
          <Input />
        </Form.Item>
        <Form.Item name="gender" label={t("account.profile.gender")}>
          <Radio.Group>
            <Radio value="male">{t("account.profile.male")}</Radio>
            <Radio value="female">{t("account.profile.female")}</Radio>
            <Radio value="secret">{t("account.profile.secret")}</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item name="birthday" label={t("account.profile.birthday")}>
          <Input type="date" />
        </Form.Item>
        <Form.Item name="location" label={t("account.profile.location")}>
          <Select
            showSearch
            options={["北京", "上海", "广州", "深圳", "杭州", "成都"].map((city) => ({
              value: city,
              label: city,
            }))}
          />
        </Form.Item>
        <Form.Item name="bio" label={t("account.profile.bio")}>
          <Input.TextArea rows={3} maxLength={200} showCount />
        </Form.Item>
        <Form.Item name="website" label={t("account.profile.website")}>
          <Input placeholder={t("account.profile.websitePlaceholder")} />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={saving}>
          {t("account.profile.save")}
        </Button>
      </Form>
    </div>
  );
}
