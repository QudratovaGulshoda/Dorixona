import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateStock, suggestTransfers, type StockInput } from "./engine";
const base: StockInput = { productId: "p1", unit: "Yunusobod", stock: 4, sold: 60, salesKnown: true, fresh: true,
  cost: 100, policy: { leadDays: 3, safetyDays: 2, coverDays: 5 }, orders: [], today: "2026-11-30" };
test("coverage and recommendation include delivery, safety, cover and timely orders", () => {
  const r = calculateStock({ ...base, orders: [{ quantity: 6, eta: "2026-12-02" }] });
  assert.equal(r.daily, 2); assert.equal(r.days, 2); assert.equal(r.target, 20); assert.equal(r.suggested, 10); assert.equal(r.risk, "Tugash xavfi");
});
test("overdue and beyond-horizon orders do not hide shortage", () => {
  const r = calculateStock({ ...base, orders: [{ quantity: 100, eta: "2026-11-29" }, { quantity: 100, eta: "2026-12-11" }] });
  assert.equal(r.suggested, 16); assert.equal(r.incoming, 0); assert.equal(r.overdue, 100);
});
test("boundary ETA and fractional stock use ceiling without floating point extra unit", () => {
  const r = calculateStock({ ...base, stock: 4.5, orders: [{ quantity: 2.5, eta: "2026-12-10" }] });
  assert.equal(r.suggested, 13);
  assert.equal(calculateStock({ ...base, stock: 100 }).suggested, 0);
});
test("unknown sales, stale stock and missing policy suppress recommendations", () => {
  for (const change of [{ salesKnown: false }, { fresh: false }, { policy: null }]) {
    assert.equal(calculateStock({ ...base, ...change }).suggested, null);
  }
  assert.equal(calculateStock({ ...base, salesKnown: false }).idleValue, null);
});
test("zero sales has unknown coverage and zero-order suggestion is suppressed", () => {
  const r = calculateStock({ ...base, sold: 0 });
  assert.equal(r.days, null); assert.equal(r.suggested, null); assert.equal(r.idleValue, 400);
  assert.equal(calculateStock({ ...base, sold: 0, cost: null }).idleValue, null);
});
test("transfer preserves donor target and does not allocate the same surplus twice", () => {
  const rows = [calculateStock({ ...base, unit: "A", stock: 30 }), calculateStock({ ...base, unit: "B" }), calculateStock({ ...base, unit: "C" })];
  const transfers = suggestTransfers(rows);
  assert.equal(transfers.reduce((s, t) => s + t.quantity, 0), 10);
  assert.equal(transfers[0].from, "A"); assert.equal(transfers[0].to, "B");
});
test("stale or unconfigured donors cannot supply transfers", () => {
  const receiver = calculateStock(base);
  for (const change of [{ fresh: false }, { policy: null }]) {
    assert.deepEqual(suggestTransfers([receiver, calculateStock({ ...base, stock: 100, unit: "Other", ...change })]), []);
  }
});
