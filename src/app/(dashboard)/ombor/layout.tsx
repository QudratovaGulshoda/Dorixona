import type { ReactNode } from "react";
import { InventoryTabs } from "@/components/InventoryTabs";

export default function InventoryLayout({ children }: { children: ReactNode }) {
  return <><InventoryTabs />{children}</>;
}
