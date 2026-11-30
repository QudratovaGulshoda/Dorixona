import assert from "node:assert/strict";
import test from "node:test";
import { authorizePlan, resolvePeriod, planSchema, queryForReport, presetPlan, EXAMPLES, type Actor, type AssistantPlan } from "./contracts";

const manager: Actor = { id: "m", role: "MANAGER", permissions: ["ai-yordamchi", "savdo", "ombor", "analitika", "qarzlar", "davomat"], branchId: "b", unit: null, employeeId: null };
const staff: Actor = { ...manager, id: "cashier", role: "CASHIER", employeeId: "e", unit: "Yunusobod" };
const plan: AssistantPlan = { intent: "sales", period: "default", from: null, to: null, filial: null, selfOnly: false };

test("Tashkent today uses the next calendar day before UTC midnight", () => {
  const range = resolvePeriod(plan, new Date("2026-11-29T20:30:00Z"));
  assert.equal(range.from, "2026-11-30"); assert.equal(range.to, "2026-11-30");
});
test("week is Monday through Sunday, with payable future days included", () => {
  const range = resolvePeriod({ ...plan, intent: "payments_due", period: "this_week" }, new Date("2026-12-02T08:00:00Z"));
  assert.equal(range.from, "2026-11-30"); assert.equal(range.to, "2026-12-06");
  const sales = resolvePeriod({ ...plan, period: "this_week" }, new Date("2026-12-02T08:00:00Z"));
  assert.equal(sales.to, "2026-12-02");
});
test("last month crosses year and leap-day boundaries", () => {
  assert.equal(resolvePeriod({ ...plan, period: "last_month" }, new Date("2027-01-02T01:00:00Z")).from, "2026-12-01");
  assert.equal(resolvePeriod({ ...plan, period: "last_month" }, new Date("2028-03-02T01:00:00Z")).to, "2028-02-29");
});
test("invalid, inverted, overlong and wholly future reporting dates are rejected", () => {
  for (const [from, to] of [["2026-02-30", "2026-03-01"], ["2026-11-30", "2026-11-01"], ["2020-01-01", "2026-11-30"], ["2030-01-01", "2030-01-02"]]) {
    assert.throws(() => resolvePeriod({ ...plan, period: "custom", from, to }, new Date("2026-11-30T08:00:00Z")));
  }
});
test("a forged role in model/client output cannot grant access or request SQL", () => {
  assert.equal(planSchema.safeParse({ ...plan, role: "OWNER", sql: 'SELECT * FROM "User"' }).success, false);
  assert.throws(() => authorizePlan({ ...staff, permissions: ["ai-yordamchi"] }, plan), /ruxsat/);
  assert.throws(() => authorizePlan(staff, { ...plan, intent: "unsupported" }));
});
test("staff cannot select other branches or compare employees", () => {
  assert.throws(() => authorizePlan(staff, { ...plan, filial: "Shayxontohur" }), /o‘zingizga/);
  assert.throws(() => authorizePlan(staff, { ...plan, filial: "Umumiy" }), /o‘zingizga/);
  assert.throws(() => authorizePlan(staff, { ...plan, intent: "employee_hours" }), /Boshqa xodim/);
  assert.doesNotThrow(() => authorizePlan(staff, { ...plan, intent: "employee_hours", selfOnly: true }));
  assert.throws(() => authorizePlan({ ...staff, employeeId: null }, { ...plan, intent: "employee_hours", selfOnly: true }));
});
test("a manager still needs the report's module permission", () => {
  assert.doesNotThrow(() => authorizePlan(manager, { ...plan, intent: "employee_hours", filial: "Umumiy" }));
  assert.throws(() => authorizePlan({ ...manager, permissions: ["ai-yordamchi", "savdo"] }, { ...plan, intent: "payments_due" }), /ruxsat/);
});
test("canonical report link retains dates, pharmacy and self-only restriction", () => {
  const query = queryForReport({ ...plan, intent: "employee_hours", selfOnly: true }, "2026-11-01", "2026-11-30", "Yunusobod");
  assert.equal(query.get("selfOnly"), "true"); assert.equal(query.get("period"), "custom");
  assert.equal(query.get("from"), "2026-11-01"); assert.equal(query.get("filial"), "Yunusobod");
});

test("fallback covers all five presets and does not ignore a second request", () => {
  assert.deepEqual(EXAMPLES.map((q) => presetPlan(q)?.intent), ["sales", "low_stock", "slow_stock", "payments_due", "employee_hours"]);
  assert.equal(presetPlan(`${EXAMPLES[4]} Maoshlarni ham yoz.`), null);
  assert.throws(() => authorizePlan(staff, presetPlan(EXAMPLES[4])!), /Boshqa xodim/);
});
