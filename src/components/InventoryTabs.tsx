"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/ombor", label: "Ombor holati", icon: "stock" },
  { href: "/ombor/aqlli-nazorat", label: "Dorilar va xarid nazorati", icon: "control" },
] as const;

export function InventoryTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Ombor bo‘limlari" className="mb-5 overflow-x-auto rounded-2xl bg-surface p-1.5 dark:bg-[#1b2029]">
      <div className="flex min-w-max gap-1.5">
        {tabs.map((tab) => {
          const active = tab.href === "/ombor" ? pathname === tab.href : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium transition-colors sm:px-5 sm:text-base ${
                active
                  ? "bg-card text-[#7956c5] shadow-sm dark:bg-[#111827] dark:text-[#b497ff]"
                  : "text-muted hover:bg-card/60 hover:text-fg"
              }`}
            >
              <svg aria-hidden="true" className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                {tab.icon === "stock" ? <><path d="m3 7 9-4 9 4-9 4-9-4Z" /><path d="M3 7v10l9 4 9-4V7M12 11v10M7.5 5l9 4" /></> : <><path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z" /></>}
              </svg>
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
