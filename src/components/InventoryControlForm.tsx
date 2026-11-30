"use client";
import { useState, useTransition, type ReactNode } from "react";
import { saveInventoryControl } from "@/lib/actions/inventory-control";

export function InventoryControlForm({ children, label = "Saqlash" }: { children: ReactNode; label?: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);
  return <form className="flex flex-wrap items-end gap-3" action={data => startTransition(async () => {
    setResult(null);
    try { setResult(await saveInventoryControl(data)); } catch { setResult({ ok: false, error: "Saqlanmadi. Qayta urinib ko‘ring." }); }
  })}>
    {children}
    <button disabled={pending} className="btn btn-primary" type="submit">{pending ? "Saqlanmoqda…" : label}</button>
    {result && <p className={result.ok ? "w-full text-sm text-primary" : "w-full text-sm text-danger"} role="status">{result.ok ? "Saqlandi" : result.error}</p>}
  </form>;
}
