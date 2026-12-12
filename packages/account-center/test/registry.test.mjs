import assert from "node:assert/strict";
import test from "node:test";
import {
  accountHref,
  menuGroupsForProduct,
  menuKeyForPanel,
  parseAccountPanel,
  parseAccountSettingsTab,
  safeReturnPath,
} from "../dist/registry.js";

test("code menu has no learn group", () => {
  const groups = menuGroupsForProduct("code");
  assert.deepEqual(
    groups.map((g) => g.id),
    ["social", "benefits", "system"],
  );
});

test("edu menu keeps all four groups and hides blacklist alias", () => {
  const groups = menuGroupsForProduct("edu");
  assert.deepEqual(
    groups.map((g) => g.id),
    ["learn", "social", "benefits", "system"],
  );
  const ids = groups.flatMap((g) => g.panels.map((p) => p.id));
  assert.ok(!ids.includes("blacklist"));
  assert.ok(ids.includes("following"));
});

test("enabled filter drops panels and empty groups", () => {
  const groups = menuGroupsForProduct("code", (id) => id === "membership" || id === "settings");
  assert.deepEqual(
    groups.map((g) => g.id),
    ["benefits", "system"],
  );
});

test("parseAccountPanel rejects edu-only panels for code", () => {
  assert.equal(parseAccountPanel("courses", "code"), "membership");
  assert.equal(parseAccountPanel("courses", "edu"), "courses");
  assert.equal(parseAccountPanel(null, "edu"), "overview");
});

test("parseAccountPanel falls back to first enabled panel", () => {
  assert.equal(
    parseAccountPanel("wallet", "code", (id) => id === "settings"),
    "settings",
  );
});

test("settings tabs are product scoped", () => {
  assert.equal(parseAccountSettingsTab("speech", "code"), "profile");
  assert.equal(parseAccountSettingsTab("speech", "edu"), "speech");
});

test("blacklist highlights following", () => {
  assert.equal(menuKeyForPanel("blacklist"), "following");
});

test("safeReturnPath only allows listed prefixes on this origin", () => {
  assert.equal(safeReturnPath("/courses/1/ai-classroom", ["/courses/"]), "/courses/1/ai-classroom");
  assert.equal(safeReturnPath("/courses", ["/courses/"]), null);
  assert.equal(safeReturnPath("//evil.com/courses/1", ["/courses/"]), null);
  assert.equal(safeReturnPath("https://evil.com", ["/courses/"]), null);
  assert.equal(safeReturnPath("/workspace/abc", ["/workspace"]), "/workspace/abc");
  assert.equal(safeReturnPath("/workspace", ["/workspace"]), "/workspace");
  assert.equal(safeReturnPath("/workspaces", ["/workspace"]), null);
});

test("accountHref adds tab only for settings and respects return prefixes", () => {
  assert.equal(accountHref("membership", { product: "code" }), "/account?panel=membership");
  assert.equal(
    accountHref("settings", { product: "code", tab: "speech" }),
    "/account?panel=settings&tab=profile",
  );
  assert.equal(
    accountHref("settings", { product: "code", tab: "ai", from: "/workspace/1", returnPrefixes: ["/workspace"] }),
    "/account?panel=settings&tab=ai&from=%2Fworkspace%2F1",
  );
});

test("registry matches BlockyEdu contract when the MetaRepo is checked out beside LuminaryWorks", async (t) => {
  const { existsSync, readFileSync } = await import("node:fs");
  const { fileURLToPath } = await import("node:url");
  const contract = fileURLToPath(
    new URL("../../../../../BlockyEdu/contracts/api/account-center.panels.json", import.meta.url),
  );
  if (!existsSync(contract)) {
    t.skip("BlockyEdu MetaRepo not found");
    return;
  }
  const reg = await import("../dist/registry.js");
  const json = JSON.parse(readFileSync(contract, "utf8"));
  assert.deepEqual(json.groups, reg.ACCOUNT_GROUPS);
  assert.deepEqual(json.panels, reg.ACCOUNT_PANELS);
  assert.deepEqual(json.settingsTabs, reg.ACCOUNT_SETTINGS_TABS);
  assert.deepEqual(json.defaultPanel, reg.DEFAULT_ACCOUNT_PANEL);
});
