export type Policy = { leadDays: number; safetyDays: number; coverDays: number };
export type OpenOrder = { quantity: number; eta: string };
export type StockInput = {
  productId: string; unit: string; stock: number; sold: number; salesKnown: boolean;
  fresh: boolean; cost: number | null; policy: Policy | null; orders: OpenOrder[]; today: string;
};
export function calculateStock(input: StockInput) {
  const { stock, sold, policy, today } = input;
  const daily = input.salesKnown ? Math.max(0, sold) / 30 : null;
  const days = daily && daily > 0 ? stock / daily : null;
  const horizon = policy ? new Date(`${today}T00:00:00Z`).getTime() + (policy.leadDays + policy.safetyDays + policy.coverDays) * 864e5 : 0;
  const eligible = input.orders.filter(o => o.eta >= today && new Date(`${o.eta}T00:00:00Z`).getTime() <= horizon);
  const incoming = eligible.reduce((sum, o) => sum + o.quantity, 0);
  const overdue = input.orders.filter(o => o.eta < today).reduce((sum, o) => sum + o.quantity, 0);
  const target = daily !== null && policy ? daily * (policy.leadDays + policy.safetyDays + policy.coverDays) : null;
  const suggested = input.fresh && daily !== null && daily > 0 && target !== null ? Math.max(0, Math.ceil(target - stock - incoming - 1e-9)) : null;
  const risk = !input.fresh ? "Qoldiq eskirgan" : daily === null ? "Savdo noma’lum" : stock <= 0 ? "Tugagan" : days !== null && policy && days <= policy.leadDays + policy.safetyDays ? "Tugash xavfi" : daily === 0 ? "Davrda sotuv yo‘q" : "Yetarli";
  return { ...input, daily, days, incoming, overdue, target, suggested, risk,
    idleValue: input.salesKnown && sold === 0 && stock > 0 && input.cost !== null ? stock * input.cost : null,
    reason: `30 kunda ${sold} / 30 = ${daily === null ? 'noma’lum' : daily.toFixed(3)} dona/kun. ` +
      (policy ? `Maqsad: tezlik × (${policy.leadDays} yetkazish + ${policy.safetyDays} zaxira + ${policy.coverDays} qoplash kuni). Qoldiq ${stock}; muddatida kutilayotgan ${incoming}; kechikkan ${overdue}. Tavsiya = yuqoriga yaxlitlangan max(0, maqsad − qoldiq − kutilayotgan).` : "Yetkazish va qoplash sozlamalari kiritilmagan; buyurtma hisoblanmadi.") };
}
export type StockResult = ReturnType<typeof calculateStock>;
export function suggestTransfers(rows: StockResult[]) {
  const result: { productId: string; from: string; to: string; quantity: number; reason: string }[] = [];
  const available = new Map(rows.map(r => [`${r.productId}|${r.unit}`, r.fresh && r.target !== null ? Math.max(0, r.stock - r.target) : 0]));
  for (const receiver of rows.filter(r => r.suggested !== null && r.suggested > 0)) {
    let need = receiver.suggested!;
    for (const donor of rows.filter(r => r.productId === receiver.productId && r.unit !== receiver.unit)) {
      const key = `${donor.productId}|${donor.unit}`;
      const quantity = Math.floor(Math.min(need, available.get(key) ?? 0));
      if (quantity <= 0) continue;
      result.push({ productId: receiver.productId, from: donor.unit, to: receiver.unit, quantity,
        reason: `${donor.unit}: ${donor.stock} qoldiq − ${donor.target?.toFixed(2)} saqlanadigan zaxira; ${receiver.unit}: ${need} dona ehtiyoj. Partiya yaroqliligi va o‘tkazish muddati mas’ul tomonidan tekshiriladi.` });
      available.set(key, (available.get(key) ?? 0) - quantity); need -= quantity;
    }
  }
  return result;
}
