import { Approvals } from "@/components/admin/margin/approvals";
import { LowPrices } from "@/components/admin/margin/low-prices";
import { MarginSettings } from "@/components/admin/margin/margin-settings";
import { AdminPageHeader } from "@/components/admin/page-header";
import { PricingNotReady } from "@/components/admin/pricing-not-ready";
import { requireStaffPage } from "@/lib/security/rbac";
import { categoryAdminRepository } from "@/server/repositories/admin";
import { procurementRepository } from "@/server/repositories/admin/procurement-repository";
import { pricingTablesReady } from "@/server/services/price-history";
import { approvalService, catalogMargin, vatRules } from "@/server/services/pricing-service";

export const dynamic = "force-dynamic";

export default async function AdminMarginPage() {
  const actor = await requireStaffPage();
  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Маржа и согласование"
        description="Цена ниже себестоимости или минимальной маржи сохраняется только с разрешения администратора."
      />
      {(await pricingTablesReady()) ? (
        <Margin canEdit={actor.role === "ADMIN"} />
      ) : (
        <PricingNotReady />
      )}
    </div>
  );
}

async function Margin({ canEdit }: { canEdit: boolean }) {
  const [approvals, catalog] = await Promise.all([approvalService.list(), catalogMargin()]);
  const [rules, vat, categories] = await Promise.all([
    procurementRepository.marginRules(),
    vatRules(),
    categoryAdminRepository.list(),
  ]);
  return (
    <>
      <Approvals rows={approvals} canDecide={canEdit} />
      <LowPrices {...catalog} />
      <MarginSettings
        canEdit={canEdit}
        rules={rules.map((r) => ({ id: r.id, minPercent: r.minPercent }))}
        categories={categories.map((c) => ({ id: c.id, label: c.title }))}
        vat={vat.map((v) => ({
          effectiveFrom: v.effectiveFrom.toISOString().slice(0, 10),
          percent: v.percent,
          weArePayer: v.weArePayer,
        }))}
      />
    </>
  );
}
