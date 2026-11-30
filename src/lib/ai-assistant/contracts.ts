import { z } from "zod";

export const INTENTS = ["sales", "low_stock", "slow_stock", "payments_due", "employee_hours", "unsupported"] as const;
export const PERIODS = ["today", "yesterday", "this_week", "last_week", "this_month", "last_month", "this_year", "last_30_days", "custom", "default"] as const;
export const planSchema = z.object({
  intent: z.enum(INTENTS),
  period: z.enum(PERIODS),
  from: z.string().max(10).nullable(),
  to: z.string().max(10).nullable(),
  filial: z.enum(["Umumiy", "Yunusobod", "Shayxontohur"]).nullable(),
  selfOnly: z.boolean(),
}).strict();
export type AssistantPlan = z.infer<typeof planSchema>;
export type ReportIntent = Exclude<AssistantPlan["intent"], "unsupported">;
export type Actor = {
  id: string; role: string; permissions: string[];
  branchId: string; unit: string | null; employeeId: string | null;
};
export type Report = {
  intent: ReportIntent; title: string; explanation: string;
  from: string; to: string; filial: string; computedAt: string; updatedAt: string | null;
  basis: string[]; warnings: string[];
  columns: string[]; formats: ("text" | "money" | "quantity" | "hours")[];
  rows: (string | number | null)[][];
  metrics: { label: string; value: string }[];
  totalRows: number; reportHref: string; sourceHref: string;
};
export const EXAMPLES = [
  "Bugun filiallar bo‘yicha savdo qanday?",
  "Qaysi dorilar tugayapti?",
  "Qaysi mahsulotlarda pul turib qolgan?",
  "Shu haftada kimlarga qancha to‘lashimiz kerak?",
  "Xodimlarni ishlagan soati bo‘yicha solishtir.",
];

// A fixed question can still open its ERP report when the AI service is unavailable.
// Match entire questions so an extra request never gets silently ignored.
export function presetPlan(question: string): AssistantPlan | null {
  const normalized = (value: string) => value.normalize("NFKC").toLowerCase().trim()
    .replace(/[‘’ʻʼ`]/g, "'").replace(/[?.!]+$/, "").replace(/\s+/g, " ");
  const text = normalized(question);
  const index = EXAMPLES.findIndex((example) => normalized(example) === text);
  const base = { from: null, to: null, filial: null, period: "default", selfOnly: false } as const;
  if (index >= 0) return { ...base, intent: INTENTS[index], filial: index === 0 ? "Umumiy" : null };
  if (text === normalized("Mening shu oydagi ishlagan soatim qancha?")) return { ...base, intent: "employee_hours", selfOnly: true };
  const branchSales = /^bugun (yunusobod|shayxontohur)(?:da)? savdo(?:si)? qanday$/.exec(text);
  if (branchSales) return { ...base, intent: "sales", filial: branchSales[1] === "yunusobod" ? "Yunusobod" : "Shayxontohur" };
  return null;
}

export const DOMAIN: Record<ReportIntent, string> = {
  sales: "savdo", low_stock: "ombor", slow_stock: "analitika",
  payments_due: "qarzlar", employee_hours: "davomat",
};

export class AssistantError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export function canComparePeople(actor: Actor) {
  return (actor.role === "OWNER" || actor.role === "MANAGER") && actor.permissions.includes("davomat");
}

// Authorize before loading report data. A model plan is never an access grant.
export function authorizePlan(actor: Actor, plan: AssistantPlan) {
  if (plan.intent === "unsupported") throw new AssistantError("Hozircha savdo, ombor, sekin aylanuvchi mahsulotlar, to‘lov muddati va ishlangan soatlar haqida so‘rashingiz mumkin.");
  if (!actor.permissions.includes(DOMAIN[plan.intent])) throw new AssistantError("Bu bo‘lim ma’lumotlarini ko‘rishga ruxsatingiz yo‘q.", 403);
  const manager = actor.role === "OWNER" || actor.role === "MANAGER";
  if (!manager) {
    if (!actor.unit) throw new AssistantError("Hisobingizga dorixona biriktirilmagan. Rahbar hisob bog‘lanishini tekshirishi kerak.", 403);
    if (plan.filial && plan.filial !== actor.unit) throw new AssistantError("Faqat o‘zingizga biriktirilgan dorixona ma’lumotlari ochiq.", 403);
    if (plan.intent === "employee_hours" && (!plan.selfOnly || !actor.employeeId)) {
      throw new AssistantError("Boshqa xodimlarning ish vaqtini solishtirishga ruxsatingiz yo‘q. O‘zingizning ishlagan soatingizni so‘rashingiz mumkin.", 403);
    }
  }
  if (plan.intent === "employee_hours" && plan.selfOnly && !actor.employeeId) throw new AssistantError("Login xodim kartasiga bog‘lanmagan; shaxsiy ish soatini aniqlab bo‘lmaydi.");
}

const DAY = 86_400_000;
export function civilDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new AssistantError("Sana YYYY-MM-DD ko‘rinishida bo‘lishi kerak.");
  const date = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new AssistantError("Sana haqiqiy kalendar kuni emas.");
  return date;
}
export function tashkentDay(now: Date) {
  return new Date(now.getTime() + 5 * 3_600_000).toISOString().slice(0, 10);
}
export function resolvePeriod(plan: AssistantPlan, now = new Date()) {
  const today = civilDay(tashkentDay(now));
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  let from = new Date(today), to = new Date(today);
  const period = plan.period === "default"
    ? ({ sales: "today", low_stock: "today", slow_stock: "this_year", payments_due: "this_week", employee_hours: "this_month", unsupported: "today" } as const)[plan.intent]
    : plan.period;
  if (period === "custom") {
    if (!plan.from || !plan.to) throw new AssistantError("Davrning boshlanish va tugash sanasini yozing.");
    from = civilDay(plan.from); to = civilDay(plan.to);
  } else if (period === "yesterday") { from = to = new Date(today.getTime() - DAY); }
  else if (period === "this_week" || period === "last_week") {
    const monday = today.getTime() - ((today.getUTCDay() + 6) % 7) * DAY;
    from = new Date(monday - (period === "last_week" ? 7 * DAY : 0));
    to = new Date(from.getTime() + 6 * DAY);
  } else if (period === "this_month" || period === "last_month") {
    from = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - (period === "last_month" ? 1 : 0), 1));
    if (period === "last_month") to = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0));
  } else if (period === "this_year") { from = new Date(Date.UTC(today.getUTCFullYear(), 0, 1)); }
  else if (period === "last_30_days") { from = new Date(today.getTime() - 29 * DAY); }
  if (to < from || to.getTime() - from.getTime() > 366 * DAY) throw new AssistantError("Davr ketma-ket va ko‘pi bilan 367 kun bo‘lishi kerak.");
  if (plan.intent !== "payments_due" && to > today) to = today;
  if (from > to) throw new AssistantError("Bu hisobot kelajakdagi savdo yoki ish soatini hisoblamaydi.");
  return { from: iso(from), to: iso(to), start: from, end: new Date(to.getTime() + DAY) };
}

export function queryForReport(plan: AssistantPlan, from: string, to: string, filial: string) {
  return new URLSearchParams({ intent: plan.intent, period: "custom", from, to, filial, selfOnly: String(plan.selfOnly) });
}
