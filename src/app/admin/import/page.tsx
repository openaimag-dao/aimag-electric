import { requireStaffPage } from "@/lib/security/rbac";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ImportClient } from "@/components/admin/import/import-client";
import { ImportHistory } from "@/components/admin/import/import-history";
import { importService } from "@/server/services/import-service";
import { pricingTablesReady } from "@/server/services/price-history";
import { IMPORT_KIND_LABELS, type ImportKind } from "@/types/import";

export const dynamic = "force-dynamic";

export default async function AdminImportPage() {
  const actor = await requireStaffPage();
  const [runs, costsReady] = await Promise.all([importService.recent(), pricingTablesReady()]);
  const kinds = (Object.keys(IMPORT_KIND_LABELS) as ImportKind[]).filter(
    (k) => k !== "costs" || (costsReady && actor.role === "ADMIN")
  );
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Импорт данных"
        description="Пакетная загрузка из Excel и CSV: категории, производители, товары, цены и остатки. С предпросмотром и журналом ошибок."
      />
      <ImportClient undoAvailable={runs !== null} kinds={kinds} />
      {runs && runs.length > 0 && <ImportHistory runs={runs} />}
    </div>
  );
}
