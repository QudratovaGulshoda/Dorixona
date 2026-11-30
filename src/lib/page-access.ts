import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { readUserAccess } from "@/lib/permission-db";
import type { AppPermission } from "@/lib/permissions";

export const getCurrentUserAccess = cache(async () => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  const user = await db.user.findUnique({
    where: { id },
    select: { id: true, role: true, fullName: true, isActive: true },
  });
  if (!user?.isActive) return null;

  const access = await readUserAccess(user.id, user.role);
  return { user, loginAt: session.user.loginAt, ...access };
});

export async function requirePagePermission(permission?: AppPermission) {
  const access = await getCurrentUserAccess();
  if (!access) redirect("/login?inactive=1");
  if (permission && !access.permissions.includes(permission)) redirect("/boshqaruv");
  return access;
}
