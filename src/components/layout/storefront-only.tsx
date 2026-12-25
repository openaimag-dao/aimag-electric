"use client";

import { usePathname } from "next/navigation";

/**
 * The store's header, footer and WhatsApp button are for buyers. The admin
 * panel has its own shell (sidebar, search, notifications), so inside
 * /admin they only took a screen of space and offered "Получить КП" to staff.
 */
export function StorefrontOnly({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname?.startsWith("/admin/")) return null;
  return <>{children}</>;
}
