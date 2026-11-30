import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUserAccess } from "@/lib/page-access";
import { currentFilial } from "@/lib/filial-server";
import { otdelUnitMap } from "@/lib/integrations/fapteka/otdel";
import { civilDay, tashkentDay } from "@/lib/ai-assistant/contracts";
import { calculateStock, suggestTransfers, type Policy } from "./engine";

export const unitSchema = z.enum(["Yunusobod", "Shayxontohur"]);
const positive = z.coerce.number().finite().positive().max(1e7);
const day = z.string().refine(v => { try { civilDay(v); return true; } catch { return false; } }, "Sana noto‘g‘ri");
export const entrySchemas = {
  POLICY: z.object({ leadDays: z.coerce.number().int().min(0).max(365), safetyDays: z.coerce.number().int().min(0).max(365), coverDays: z.coerce.number().int().min(1).max(365) }),
  ORDER: z.object({ quantity: positive, eta: day, note: z.string().trim().max(300), closed: z.boolean().default(false) }),
  BATCH: z.object({ lot: z.string().trim().min(1).max(100), quantity: z.coerce.number().finite().min(0).max(1e7), expiry: day, observedOn: day }),
  REQUEST: z.object({ name: z.string().trim().min(2).max(200), quantity: positive, note: z.string().trim().max(300) }),
  REVIEW: z.object({ token: z.string().length(64), quantity: z.number().nonnegative(), decision: z.enum(["APPROVED", "REJECTED"]), reason: z.string().trim().min(3).max(500) }),
};
export type EntryKind = keyof typeof entrySchemas;
export type Entry = { id: string; branchId: string; unit: string; kind: EntryKind; productId: string | null; data: unknown; createdBy: string; createdAt: Date; updatedAt: Date; reviewer?: string };
export async function inventoryActor(edit = false) {
  const access = await getCurrentUserAccess();
  if (!access || !access.permissions.includes("ombor") || (edit && !access.editPermissions.includes("ombor"))) throw new Error("Ombor uchun ruxsat yo‘q");
  const user = await db.user.findUnique({ where: { id: access.user.id }, include: { employee: true } });
  if (!user?.isActive) throw new Error("Login faol emas");
  const manager = user.role === "OWNER" || user.role === "MANAGER";
  const branch = user.branchId ? await db.branch.findUnique({ where: { id: user.branchId } }) : manager ? await db.branch.findFirst({ where: { isActive: true }, orderBy: { createdAt: "asc" } }) : null;
  if (!branch?.isActive) throw new Error("Faol filial bog‘lanishi topilmadi");
  const unit = user.employee?.branchId === branch.id && user.employee.status !== "INACTIVE" ? unitSchema.safeParse(user.employee.unit) : null;
  if (!manager && !unit?.success) throw new Error("Hisobga dorixona biriktirilishi kerak");
  return { id: user.id, branchId: branch.id, manager, unit: unit?.success ? unit.data : null, canEdit: access.editPermissions.includes("ombor"), canReview: access.editPermissions.includes("ombor") && ["OWNER", "MANAGER", "PHARMACIST"].includes(user.role) };
}
export type InventoryActor = Awaited<ReturnType<typeof inventoryActor>>;
export async function loadControl(actor: InventoryActor, now = new Date()) {
  const selected = actor.manager ? await currentFilial() : actor.unit!;
  const entries = await db.$queryRaw<Entry[]>`SELECT e.*, u."fullName" AS reviewer FROM "InventoryControlEntry" e JOIN "User" u ON u.id=e."createdBy"
    WHERE e."branchId"=${actor.branchId} AND (${actor.manager} OR e.unit=${actor.unit}) ORDER BY e."createdAt" DESC`;
  const [products, feeds, branches] = await Promise.all([
    db.product.findMany({ where: { branchId: actor.branchId, isActive: true }, select: { id: true, name: true, sku: true, costPrice: true } }),
    db.faptekaPrice.findMany(), db.branch.findMany({ where: { isActive: true }, select: { id: true }, take: 2 }),
  ]);
  if (branches.length !== 1 || branches[0].id !== actor.branchId) throw new Error("F-Apteka manbasi bu ERP filialiga aniq bog‘lanmagan");
  const today = tashkentDay(now);
  const end = civilDay(today);
  const start = new Date(end.getTime() - 30 * 864e5);
  const sales = await db.$queryRaw<{ productId: string; unit: string; qty: number }[]>`
    SELECT i."productId", s.unit, SUM(i.quantity)::float8 AS qty FROM "SaleItem" i JOIN "Sale" s ON s.id=i."saleId"
    WHERE s."branchId"=${actor.branchId} AND s."createdAt">=${start} AND s."createdAt"<${end}
      AND (${actor.manager} OR s.unit=${actor.unit}) GROUP BY i."productId", s.unit`;
  const mapping = otdelUnitMap();
  const stocks = new Map<string, { quantity: number; updatedAt: Date }>();
  for (const feed of feeds) {
    const unit = mapping.get(feed.otdel);
    if (!unit || (!actor.manager && unit !== actor.unit)) continue;
    const key = `${feed.fid}|${unit}`, old = stocks.get(key);
    stocks.set(key, { quantity: (old?.quantity ?? 0) + Number(feed.qty), updatedAt: old && old.updatedAt < feed.updatedAt ? old.updatedAt : feed.updatedAt });
  }
  const salesMap = new Map(sales.map(s => [`${s.productId}|${s.unit}`, s.qty]));
  const knownUnits = new Set(sales.map(s => s.unit));
  const units = [...new Set(mapping.values())].filter(u => actor.manager || u === actor.unit);
  const allRows = products.flatMap(product => units.flatMap(unit => {
    if (!product.sku?.startsWith("FA:")) return [];
    const stock = stocks.get(`${product.sku.slice(3)}|${unit}`);
    if (!stock) return [];
    const relevant = entries.filter(e => e.productId === product.id && e.unit === unit);
    const policyEntry = relevant.find(e => e.kind === "POLICY");
    const policy = policyEntry ? entrySchemas.POLICY.parse(policyEntry.data) as Policy : null;
    const orders = relevant.filter(e => e.kind === "ORDER").map(e => entrySchemas.ORDER.parse(e.data)).filter(e => !e.closed);
    const row = calculateStock({ productId: product.id, unit, stock: Math.max(0, stock.quantity), sold: salesMap.get(`${product.id}|${unit}`) ?? 0,
      salesKnown: knownUnits.has(unit), fresh: stock.quantity >= 0 && now.getTime() - stock.updatedAt.getTime() <= 864e5 && stock.updatedAt <= now, cost: Number(product.costPrice) > 0 ? Number(product.costPrice) : null, policy, orders, today });
    // Input fingerprint prevents an old review from authorizing changed stock or policies.
    const token = createHash("sha256").update(JSON.stringify({ row, updatedAt: stock.updatedAt, from: start.toISOString() })).digest("hex");
    const review = relevant.find(e => e.kind === "REVIEW" && entrySchemas.REVIEW.parse(e.data).token === token);
    return [{ ...row, name: product.name, sku: product.sku, updatedAt: stock.updatedAt.toISOString(), token,
      review: review ? { ...entrySchemas.REVIEW.parse(review.data), by: review.reviewer, at: review.createdAt.toISOString() } : null }];
  }));
  const rows = allRows.filter(r => selected === "Umumiy" || r.unit === selected).sort((a, b) => (b.suggested ?? -1) - (a.suggested ?? -1) || a.name.localeCompare(b.name));
  const visibleEntries = entries.filter(e => selected === "Umumiy" || e.unit === selected);
  const transfers = actor.manager ? suggestTransfers(allRows).filter(t => selected === "Umumiy" || t.from === selected || t.to === selected) : [];
  return { rows, allRows, entries: visibleEntries, products, transfers, units, selected, today, from: start.toISOString().slice(0, 10), to: new Date(end.getTime() - 864e5).toISOString().slice(0, 10) };
}
