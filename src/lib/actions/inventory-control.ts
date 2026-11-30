"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { entrySchemas, inventoryActor, loadControl, unitSchema, type Entry, type EntryKind } from "@/lib/inventory-control/data";
import { fail, type ActionResult } from "./_shared";

export async function saveInventoryControl(form: FormData): Promise<ActionResult> {
  try {
    const actor = await inventoryActor(true);
    const unit = unitSchema.parse(form.get("unit"));
    if (!actor.manager && unit !== actor.unit) throw new Error("Faqat o‘z dorixonangiz uchun qayd kiriting");
    const kind = z.enum(["POLICY", "ORDER", "BATCH", "REQUEST", "REVIEW", "CLOSE_ORDER"]).parse(form.get("kind"));
    if (kind === "CLOSE_ORDER") {
      const id = z.string().min(1).parse(form.get("id"));
      const rows = await db.$queryRaw<Entry[]>`SELECT * FROM "InventoryControlEntry" WHERE id=${id} AND "branchId"=${actor.branchId} AND unit=${unit} AND kind='ORDER'`;
      if (!rows.length) throw new Error("Buyurtma topilmadi");
      await db.$executeRaw`UPDATE "InventoryControlEntry" SET data=jsonb_set(data, '{closed}', 'true'::jsonb) || jsonb_build_object('closedBy', ${actor.id}::text), "updatedAt"=CURRENT_TIMESTAMP WHERE id=${id} AND "branchId"=${actor.branchId}`;
    } else {
      const productId = kind === "REQUEST" ? null : z.string().min(1).parse(form.get("productId"));
      if (productId && !await db.product.findFirst({ where: { id: productId, branchId: actor.branchId, isActive: true } })) throw new Error("Mahsulot topilmadi");
      const fields = Object.fromEntries(form.entries());
      let data: unknown;
      if (kind === "REVIEW") {
        if (!actor.canReview) throw new Error("Faqat farmatsevt yoki xarid mas’uli tekshirishi mumkin");
        const current = await loadControl(actor);
        const row = current.allRows.find(r => r.productId === productId && r.unit === unit);
        if (!row || row.suggested === null || row.suggested <= 0 || row.token !== form.get("token")) throw new Error("Hisob yangilangan. Sahifani yangilab, tavsiyani qayta tekshiring");
        data = entrySchemas.REVIEW.parse({ ...fields, quantity: row.suggested });
      } else {
        data = entrySchemas[kind].parse(kind === "ORDER" ? { ...fields, closed: false } : fields);
      }
      if (kind === "BATCH") {
        const batch = entrySchemas.BATCH.parse(data);
        const today = (await import("@/lib/ai-assistant/contracts")).tashkentDay(new Date());
        if (batch.observedOn > today) throw new Error("Qoldiq kuzatuvi kelajakda bo‘lishi mumkin emas");
      }
      const json = JSON.stringify(data);
      if (kind === "POLICY") {
        await db.$executeRaw`INSERT INTO "InventoryControlEntry" (id, "branchId", unit, kind, "productId", data, "createdBy")
          VALUES (${randomUUID()}, ${actor.branchId}, ${unit}, 'POLICY', ${productId}, ${json}::jsonb, ${actor.id})
          ON CONFLICT ("branchId", unit, "productId") WHERE kind='POLICY'
          DO UPDATE SET data=EXCLUDED.data, "createdBy"=EXCLUDED."createdBy", "updatedAt"=CURRENT_TIMESTAMP`;
      } else if (kind === "BATCH") {
        await db.$executeRaw`INSERT INTO "InventoryControlEntry" (id, "branchId", unit, kind, "productId", data, "createdBy")
          VALUES (${randomUUID()}, ${actor.branchId}, ${unit}, ${kind}, ${productId}, ${json}::jsonb, ${actor.id})
          ON CONFLICT ("branchId", unit, "productId", (data->>'lot')) WHERE kind='BATCH'
          DO UPDATE SET data=EXCLUDED.data, "createdBy"=EXCLUDED."createdBy", "updatedAt"=CURRENT_TIMESTAMP`;
      } else {
        await db.$executeRaw`INSERT INTO "InventoryControlEntry" (id, "branchId", unit, kind, "productId", data, "createdBy")
          VALUES (${randomUUID()}, ${actor.branchId}, ${unit}, ${kind as EntryKind}, ${productId}, ${json}::jsonb, ${actor.id})`;
      }
    }
    revalidatePath("/ombor/aqlli-nazorat");
    return { ok: true };
  } catch (error) { return fail(error); }
}
