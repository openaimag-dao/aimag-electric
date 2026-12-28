import { requireStaffPage } from "@/lib/security/rbac";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ImportClient } from "@/components/admin/import/import-client";
import { ImportHistory } from "@/components/admin/import/import-history";
import { importService } from "@/server/services/import-service";

export const dynamic = "force-dynamic";

export default async function AdminImportPage() {
  await requireStaffPage();
  const runs = await importService.recent();
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Импорт данных"
        description="Пакетная загрузка из Excel и CSV: категории, производители, товары, цены и остатки. С предпросмотром и журналом ошибок."
      />
      <ImportClient undoAvailable={runs !== null} />
      {runs && runs.length > 0 && <ImportHistory runs={runs} />}
    </div>
  );
}
