# `@luminaryworks/account-center`

Shared account center for BlockyEdu `edu-app-web` (Next.js) and `code-app-web` (Rsbuild). It ships the panel registry, route helpers and the `AccountShell` layout (sidebar, mobile drawer, panel card). Panel bodies stay in each host; the shell calls `onSelect` and renders `children`. The package never imports `next/navigation`.

Spec: BlockyEdu `spec/account-center-spec.md`. Registry contract: `contracts/api/account-center.panels.json`.

```tsx
import { AccountShell, parseAccountPanel } from "@luminaryworks/account-center";
import "@luminaryworks/account-center/account-center.css";

<AccountShell
  product="code"
  t={t}
  displayName={user.name}
  activePanel={panel}
  onSelect={(id) => navigate(accountHref(id, { product: "code" }))}
  enabledPanels={(id) => id === "membership" || id === "settings"}
  openMenuLabel={t("site.nav.openMenu")}
>
  {renderPanel(panel)}
</AccountShell>
```

`product="code"` drops the Learn group and every `scope: "edu"` panel. Use `enabledPanels` to hide shared panels whose backend is not ready.

Peer dependencies: `react`, `react-dom`, `antd`, `@ant-design/icons`.
