import type { Metadata } from "next";

import { requireStaffPage } from "@/lib/security/rbac";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";
import { AdminGlobalSearch } from "@/components/admin/admin-global-search";
import { NotificationBell } from "@/components/admin/notification-bell";

export const metadata: Metadata = {
  title: "Админ-панель",
  robots: { index: false, follow: false },
};

/** Admin shell. Gated at the edge (src/middleware.ts) and again here and in every page. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireStaffPage();
  return (
    <div className="flex min-h-screen bg-secondary/30">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur lg:px-8">
          <AdminMobileNav />
          <span className="hidden shrink-0 font-mono text-xs uppercase tracking-wider text-muted-foreground lg:inline">
            AIMAG ELECTRIC
          </span>
          <div className="max-w-md flex-1">
            <AdminGlobalSearch />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <NotificationBell />
          </div>
        </header>
        {/* The root layout already provides <main>; a second one would nest landmarks. */}
        <div className="flex-1 p-4 lg:p-8">{children}</div>
      </div>
    </div>
  );
}
