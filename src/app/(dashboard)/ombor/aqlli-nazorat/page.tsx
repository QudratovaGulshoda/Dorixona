import { requirePagePermission } from "@/lib/page-access";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card, MetricCard, PageHeader } from "@/components/ui";
import { InventoryControlForm } from "@/components/InventoryControlForm";
import { entrySchemas, inventoryActor, loadControl } from "@/lib/inventory-control/data";
import { formatNumber as n, formatDate, formatTime } from "@/lib/format";

export const dynamic = "force-dynamic";
const fieldClass = "rounded-lg border border-edge bg-card p-2 text-sm";
function Field({ title, children }: { title: string; children: ReactNode }) { return <label className="flex flex-col gap-1 text-xs text-muted">{title}{children}</label>; }
function Hidden({ name, value }: { name: string; value: string }) { return <input type="hidden" name={name} value={value} />; }
function Table({ columns, children }: { columns: string[]; children: ReactNode }) {
  return <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{columns.map(c => <th className="border-b border-edge p-3 text-xs text-muted" key={c}>{c}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
const td = "border-b border-edge p-3 align-top";

export default async function InventoryControlPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePagePermission("ombor");
  const actor = await inventoryActor();
  let data: Awaited<ReturnType<typeof loadControl>>;
  try { data = await loadControl(actor); }
  catch (error) {
    const message = error instanceof Error ? error.message : "Ma’lumotni o‘qib bo‘lmadi";
    const missingTable = /InventoryControlEntry|42P01/.test(message);
    return <div><PageHeader title="Dorilar va xarid nazorati" /><Card><p role="alert">{missingTable ? "Nazorat qaydlari bazasi hali tayyor emas. Administrator 20261130160000_inventory_control migratsiyasini qo‘llashi kerak." : "Nazorat ma’lumotlarini yuklab bo‘lmadi. Filial bog‘lanishi va manba ulanishini tekshiring."}</p></Card></div>;
  }
  const query = (await searchParams).q?.trim().toLocaleLowerCase() ?? "";
  const rows = data.rows.filter(r => !query || `${r.name} ${r.sku}`.toLocaleLowerCase().includes(query));
  const idle = rows.filter(r => r.salesKnown && r.sold === 0 && r.stock > 0);
  const idleValue = idle.reduce((s, r) => s + (r.idleValue ?? 0), 0);
  const productName = (id: string | null) => data.products.find(p => p.id === id)?.name ?? "Mahsulot";
  const options = <>
    <Field title="Dorixona"><select className={fieldClass} name="unit" defaultValue={data.selected === "Umumiy" ? data.units[0] : data.selected}>{data.units.map(u => <option key={u}>{u}</option>)}</select></Field>
    <Field title="Mahsulot"><select className={`${fieldClass} max-w-72`} name="productId" required><option value="">Tanlang</option>{data.products.map(p => <option key={p.id} value={p.id}>{p.name} · {p.sku}</option>)}</select></Field>
  </>;
  const requests = data.entries.filter(e => e.kind === "REQUEST" && e.createdAt >= new Date(`${data.from}T00:00:00+05:00`));
  const demand = new Map<string, { name: string; unit: string; count: number; quantity: number; notes: string[] }>();
  for (const request of requests) {
    const value = entrySchemas.REQUEST.parse(request.data);
    const key = `${request.unit}|${value.name.normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ")}`;
    const group = demand.get(key) ?? { name: value.name, unit: request.unit, count: 0, quantity: 0, notes: [] };
    group.count++; group.quantity += value.quantity; if (value.note) group.notes.push(value.note); demand.set(key, group);
  }
  const batches = data.entries.filter(e => e.kind === "BATCH").map(e => ({ ...e, batch: entrySchemas.BATCH.parse(e.data) }))
    .sort((a, b) => a.batch.expiry.localeCompare(b.batch.expiry));
  const near = new Date(`${data.today}T00:00:00Z`).getTime() + 90 * 864e5;
  return <div className="space-y-5">
    <PageHeader title="Dorilar va xarid nazorati" subtitle={`${data.selected} · Savdo: ${data.from} — ${data.to} (30 tugallangan kun)`} action={<Link className="btn" href="/ombor">Omborga qaytish</Link>} />
    <p className="rounded-lg border border-edge bg-card p-4 text-sm text-muted">Tavsiyalarni farmatsevt yoki xarid mas’uli tekshiradi. Tekshiruv buyurtma yubormaydi va qoldiqni o‘zgartirmaydi. Sotuv tezligi import qilingan SaleItem bandlariga asoslanadi; importdagi uzilishlar va dori mavjud bo‘lmagan kunlar talabni kamaytirib ko‘rsatishi mumkin. Yetishmagan filial qoldig‘i nol deb olinmaydi. Partiya qaydlari buyurtma hisobidan avtomatik ayirilmaydi.</p>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <MetricCard label="Tugash xavfi / tugagan" value={String(rows.filter(r => ["Tugagan", "Tugash xavfi"].includes(r.risk)).length)} sub="Joriy qoldiq va tezlik" />
      <MetricCard label="Buyurtma taklifi" value={String(rows.filter(r => (r.suggested ?? 0) > 0).length)} sub="Tekshirish kerak" />
      <MetricCard label="Sotuvsiz qoldiq qiymati" value={n(idleValue)} sub={`${idle.filter(r => r.cost === null).length} pozitsiyada tan narx noma’lum; so‘m`} />
      <MetricCard label="Muddati yaqin partiya" value={String(batches.filter(e => e.batch.quantity > 0 && new Date(e.batch.expiry).getTime() <= near).length)} sub="90 kun ichida yoki muddati o‘tgan" />
    </div>
    <Card title="Qoldiq necha kunga yetadi va qancha buyurtma kerak">
      <form className="mb-3 flex gap-2"><input aria-label="Dori qidirish" name="q" defaultValue={query} placeholder="Dori nomi yoki SKU" className={fieldClass} /><button className="btn" type="submit">Qidirish</button></form>
      <p className="mb-3 text-xs text-muted">{rows.length} pozitsiya; dastlabki 100 tasi ko‘rsatiladi. Nol sotuvda tugash kuni noma’lum. 24 soatdan eski qoldiqda buyurtma hisoblanmaydi. Transfer taklifi buyurtmadan avtomatik ayirilmaydi; o‘tkazish bajarilgach hisobni yangilang.</p>
      <Table columns={["Dori / dorixona", "Qoldiq", "Kunlik sotuv", "Yetadigan kun", "Holat", "Buyurtma", "Hisob sababi va tekshiruv"]}>
        {rows.slice(0, 100).map(r => <tr key={`${r.productId}|${r.unit}`}>
          <td className={td}>{r.name}<div className="text-xs text-muted">{r.unit} · {r.sku}<br />Qoldiq: {formatDate(r.updatedAt)} {formatTime(r.updatedAt)}</div></td>
          <td className={td}>{n(r.stock)}</td><td className={td}>{r.daily === null ? "Noma’lum" : n(r.daily.toFixed(3))}</td>
          <td className={td}>{r.days === null ? "Noma’lum" : n(r.days.toFixed(1))}</td><td className={td}>{r.risk}</td><td className={td}>{r.suggested === null ? "Hisoblanmadi" : n(r.suggested)}</td>
          <td className={`${td} min-w-80`}><details><summary className="cursor-pointer text-primary">Hisob sababi</summary><p className="my-2 text-xs">{r.reason}</p>{r.overdue > 0 && <p className="text-xs text-danger">Kechikkan buyurtmani yetkazib beruvchi bilan aniqlashtiring.</p>}</details>
            {r.review ? <p className="mt-2 text-xs">{r.review.decision === "APPROVED" ? "Tekshirildi va ma’qullandi" : "Rad etildi"}: {r.review.by} · {formatDate(r.review.at)} {formatTime(r.review.at)}<br />{r.review.reason}</p> : (r.suggested ?? 0) > 0 && <p className="my-2 text-xs text-muted">Mas’ul tekshiruvi kutilmoqda</p>}
            {actor.canReview && (r.suggested ?? 0) > 0 && <InventoryControlForm label="Tekshiruvni saqlash"><Hidden name="kind" value="REVIEW" /><Hidden name="unit" value={r.unit} /><Hidden name="productId" value={r.productId} /><Hidden name="token" value={r.token} /><select className={fieldClass} name="decision" aria-label="Tekshiruv qarori"><option value="APPROVED">Ma’qullash</option><option value="REJECTED">Rad etish</option></select><input className={fieldClass} name="reason" placeholder="Tekshiruv izohi" aria-label="Tekshiruv izohi" minLength={3} maxLength={500} required /></InventoryControlForm>}
          </td></tr>)}
      </Table>{!rows.length && <p className="p-3 text-sm text-muted">Tanlangan qamrovda qoldiq qatori topilmadi.</p>}
    </Card>
    {actor.canEdit && <Card title="Mahsulotning xarid sozlamalari"><p className="mb-3 text-xs text-muted">Har mahsulot va dorixona uchun alohida. Saqlash avvalgi sozlamani yangilaydi.</p><InventoryControlForm><Hidden name="kind" value="POLICY" />{options}<Field title="Yetkazish, kun"><input className={fieldClass} name="leadDays" type="number" min="0" max="365" required /></Field><Field title="Xavfsizlik zaxirasi, kun"><input className={fieldClass} name="safetyDays" type="number" min="0" max="365" required /></Field><Field title="Qo‘shimcha qoplash, kun"><input className={fieldClass} name="coverDays" type="number" min="1" max="365" required /></Field></InventoryControlForm></Card>}
    <Card title="Mavjud buyurtmalar"><p className="mb-3 text-xs text-muted">Faqat ochiq va maqsad davri ichida keladigan buyurtmalar hisobga olinadi. Kechikkanlari tasdiqlanmaganligi sabab ayirilmaydi. Qabul qilingan yoki bekor qilingan buyurtmani yoping.</p>
      {actor.canEdit && <InventoryControlForm label="Buyurtmani qayd qilish"><Hidden name="kind" value="ORDER" />{options}<Field title="Miqdor"><input className={fieldClass} name="quantity" type="number" step="0.0001" min="0.0001" max="10000000" required /></Field><Field title="Kutilayotgan sana"><input className={fieldClass} name="eta" type="date" required /></Field><Field title="Yetkazib beruvchi / raqam"><input className={fieldClass} name="note" maxLength={300} /></Field></InventoryControlForm>}
      <Table columns={["Dori", "Dorixona", "Miqdor / sana", "Izoh", "Holat"]}>{data.entries.filter(e => e.kind === "ORDER").slice(0, 100).map(e => { const o = entrySchemas.ORDER.parse(e.data); return <tr key={e.id}><td className={td}>{productName(e.productId)}</td><td className={td}>{e.unit}</td><td className={td}>{n(o.quantity)} · {o.eta}</td><td className={td}>{o.note}</td><td className={td}>{o.closed ? "Yopilgan" : <>{o.eta < data.today ? "Kechikkan" : "Ochiq"}{actor.canEdit && <InventoryControlForm label="Yopish"><Hidden name="kind" value="CLOSE_ORDER" /><Hidden name="unit" value={e.unit} /><Hidden name="id" value={e.id} /></InventoryControlForm>}</>}</td></tr>; })}</Table>
    </Card>
    <Card title="Sotilmay yotgan mahsulotlar"><p className="mb-3 text-xs text-muted">30 kunda sotuv qayd etilmagan musbat qoldiq. Mablag‘ = qoldiq × joriy tan narx; partiyaning tarixiy xarajati emas. Import to‘liqligini tekshiring.</p><Table columns={["Dori", "Dorixona", "Qoldiq", "Tan narxdagi qiymat", "Sabab"]}>{idle.slice(0, 100).map(r => <tr key={`${r.productId}|${r.unit}`}><td className={td}>{r.name}</td><td className={td}>{r.unit}</td><td className={td}>{n(r.stock)}</td><td className={td}>{r.idleValue === null ? "Tan narx noma’lum" : `${n(r.idleValue)} so‘m`}</td><td className={td}>30 kunda 0 dona sotuv; {n(r.stock)} × {r.cost === null ? "?" : n(r.cost)}. {!r.fresh && "Qoldiq eskirgan."}</td></tr>)}</Table>{!idle.length && <p className="p-3 text-sm text-muted">Qamrovda sotuvsiz qoldiq aniqlanmadi.</p>}</Card>
    <Card title="Filiallararo taqsimlash"><p className="mb-3 text-xs text-muted">Takliflar ikkala dorixonadagi yangi qoldiq va xarid sozlamalariga asoslanadi. Bir ortiqcha qoldiq ikki marta taqsimlanmaydi. O‘tkazish va tashqi xaridni birgalikda tekshiring.</p>{!actor.manager ? <p className="text-sm">Filiallararo ko‘rinish rahbar va xarid mas’uliga ochiq.</p> : <Table columns={["Dori", "Qayerdan → qayerga", "Miqdor", "Sabab"]}>{data.transfers.slice(0, 100).map(t => <tr key={`${t.productId}|${t.from}|${t.to}`}><td className={td}>{productName(t.productId)}</td><td className={td}>{t.from} → {t.to}</td><td className={td}>{n(t.quantity)}</td><td className={td}>{t.reason}</td></tr>)}</Table>}{actor.manager && !data.transfers.length && <p className="p-3 text-sm text-muted">Hozircha taqsimlash taklifi yo‘q.</p>}</Card>
    <Card title="Partiya va yaroqlilik muddati"><p className="mb-3 text-xs text-muted">Qo‘lda kuzatilgan partiya qoldig‘i. Bir xil dori, dorixona va partiya raqami qayta kiritilsa qoldiq yangilanadi. Sotuvdan so‘ng bu qaydni ham yangilang. Mahsulot kartasidagi umumiy muddat partiya qoldig‘i deb olinmaydi.</p>
      {actor.canEdit && <InventoryControlForm label="Partiyani qayd qilish"><Hidden name="kind" value="BATCH" />{options}<Field title="Partiya raqami"><input className={fieldClass} name="lot" maxLength={100} required /></Field><Field title="Qoldiq"><input className={fieldClass} name="quantity" type="number" step="0.0001" min="0" required /></Field><Field title="Yaroqlilik sanasi"><input className={fieldClass} name="expiry" type="date" required /></Field><Field title="Kuzatuv sanasi"><input className={fieldClass} name="observedOn" type="date" defaultValue={data.today} max={data.today} required /></Field></InventoryControlForm>}
      <Table columns={["Dori / dorixona", "Partiya", "Qoldiq", "Muddat", "Kuzatuv / holat"]}>{batches.slice(0, 100).map(e => <tr key={e.id}><td className={td}>{productName(e.productId)} · {e.unit}</td><td className={td}>{e.batch.lot}</td><td className={td}>{n(e.batch.quantity)}</td><td className={td}>{e.batch.expiry}</td><td className={td}>{e.batch.observedOn} · {e.batch.expiry < data.today ? "Muddati o‘tgan" : new Date(e.batch.expiry).getTime() <= near ? "90 kun ichida tugaydi" : "90 kundan ko‘p"}{e.batch.observedOn < data.today && " · Qoldiqni qayta tekshiring"}</td></tr>)}</Table>{!batches.length && <p className="p-3 text-sm text-muted">Partiya ma’lumoti kiritilmagan.</p>}
    </Card>
    <Card title="Topilmagan dorilar daftari"><p className="mb-3 text-xs text-muted">So‘nggi 30 kundagi xodim qaydlari bir xil nom va dorixona bo‘yicha jamlanadi. Doza va qadoqni nomda yozing. So‘ralgan miqdor assortimentni ko‘rib chiqish uchun signal; avtomatik buyurtma emas.</p>
      {actor.canEdit && <InventoryControlForm label="So‘rovni yozish"><Hidden name="kind" value="REQUEST" /><Field title="Dorixona"><select className={fieldClass} name="unit">{data.units.map(u => <option key={u}>{u}</option>)}</select></Field><Field title="Dori / doza / qadoq"><input className={fieldClass} name="name" minLength={2} maxLength={200} required /></Field><Field title="So‘ralgan miqdor"><input className={fieldClass} name="quantity" type="number" min="0.0001" step="0.0001" required /></Field><Field title="Izoh"><input className={fieldClass} name="note" maxLength={300} /></Field></InventoryControlForm>}
      <Table columns={["Dori", "Dorixona", "So‘rovlar / miqdor", "Assortiment taklifi sababi"]}>{[...demand.values()].sort((a, b) => b.count - a.count).slice(0, 100).map(d => <tr key={`${d.unit}|${d.name}`}><td className={td}>{d.name}</td><td className={td}>{d.unit}</td><td className={td}>{d.count} / {n(d.quantity)}</td><td className={td}>{d.count} marta so‘ralgan; {n(d.quantity)} dona talab qayd etilgan — assortimentga kiritishni tekshiring. {d.notes.join("; ")}</td></tr>)}</Table>{!demand.size && <p className="p-3 text-sm text-muted">Bu davrda topilmagan dori so‘rovi yozilmagan.</p>}
    </Card>
  </div>;
}
