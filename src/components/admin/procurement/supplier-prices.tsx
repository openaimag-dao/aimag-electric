"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { FormDialog } from "@/components/admin/form-dialog";
import { Field, Input, NativeSelect } from "@/components/admin/form-fields";
import { ProductSelect } from "@/components/admin/product-select";
import { RowActions } from "@/components/admin/row-actions";
import { TablePager } from "@/components/admin/table-pager";
import { TableToolbar } from "@/components/admin/table-toolbar";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminTableUrl } from "@/hooks/use-admin-table-url";
import { handleFormResult } from "@/lib/admin/form-submit";
import { formatTiynExact } from "@/lib/money";
import { supplierPriceFormSchema, type SupplierPriceFormInput } from "@/lib/validations/admin";
import { addSupplierPrice, deleteSupplierPrice } from "@/server/actions/admin";

export interface SupplierPriceRow {
  id: string;
  supplier: string;
  supplierVatPayer: boolean;
  productTitle: string;
  productSku: string;
  unit: string;
  amountTiyn: number;
  extraTiyn: number;
  vatIncluded: boolean;
  validFrom: string;
  actor: string | null;
}
interface Option {
  id: string;
  label: string;
}

export function SupplierPrices({
  rows,
  total,
  page,
  pageCount,
  suppliers,
  products,
  canEdit,
}: {
  rows: SupplierPriceRow[];
  total: number;
  page: number;
  pageCount: number;
  suppliers: Option[];
  products: Option[];
  canEdit: boolean;
}) {
  const table = useAdminTableUrl();
  const [adding, setAdding] = React.useState(false);
  const [deleting, setDeleting] = React.useState<SupplierPriceRow | null>(null);

  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-display text-lg font-semibold text-primary">Закупочные цены</h2>
        <p className="text-sm text-muted-foreground">
          Действует самая новая цена поставщика, старые остаются историей. Если поставщиков
          несколько, себестоимость берётся по самому дешёвому. Много цен сразу — через «Импорт».
        </p>
      </div>
      <TableToolbar
        query={table.searchInput}
        onQueryChange={table.setSearchInput}
        onAdd={canEdit && suppliers.length > 0 ? () => setAdding(true) : undefined}
        addLabel="Добавить закупочную цену"
        placeholder="Поиск по товару, SKU, поставщику…"
        count={total}
      />
      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Товар</TableHead>
              <TableHead>Поставщик</TableHead>
              <TableHead className="text-right">Цена</TableHead>
              <TableHead className="text-right">Доставка</TableHead>
              <TableHead>Действует с</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <div className="font-medium text-primary">{row.productTitle}</div>
                  <div className="font-mono text-xs text-muted-foreground">{row.productSku}</div>
                </TableCell>
                <TableCell>{row.supplier}</TableCell>
                <TableCell className="whitespace-nowrap text-right">
                  {formatTiynExact(row.amountTiyn)}/{row.unit}
                  <div className="text-xs text-muted-foreground">
                    {!row.supplierVatPayer
                      ? "поставщик без НДС"
                      : row.vatIncluded
                        ? "с НДС"
                        : "НДС сверху"}
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-right">
                  {row.extraTiyn > 0 ? formatTiynExact(row.extraTiyn) : "—"}
                </TableCell>
                <TableCell suppressHydrationWarning>
                  {new Date(row.validFrom).toLocaleDateString("ru-RU")}
                  <div className="text-xs text-muted-foreground">{row.actor ?? ""}</div>
                </TableCell>
                <TableCell>{canEdit && <RowActions onDelete={() => setDeleting(row)} />}</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  {table.query.q
                    ? "Ничего не найдено."
                    : "Закупочных цен пока нет: себестоимость товаров неизвестна и проверка маржи не действует."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <TablePager page={page} pageCount={pageCount} setPage={table.setPage} />

      <FormDialog open={adding} onOpenChange={setAdding} title="Новая закупочная цена">
        <SupplierPriceForm
          suppliers={suppliers}
          products={products}
          onDone={() => setAdding(false)}
        />
      </FormDialog>
      <ConfirmDelete
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        description={
          deleting
            ? `Закупочная цена «${deleting.productTitle}» от «${deleting.supplier}» будет удалена. Удаляйте только ошибочные записи: новая цена и так заменяет старую.`
            : ""
        }
        action={() => deleteSupplierPrice(deleting!.id)}
      />
    </section>
  );
}

function SupplierPriceForm({
  suppliers,
  products,
  onDone,
}: {
  suppliers: Option[];
  products: Option[];
  onDone: () => void;
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SupplierPriceFormInput>({
    resolver: zodResolver(supplierPriceFormSchema),
    defaultValues: {
      supplierId: suppliers.length === 1 ? suppliers[0].id : "",
      productId: "",
      amountTenge: "",
      extraTenge: 0,
      vatIncluded: true,
      validFrom: "",
    },
  });
  async function onSubmit(values: SupplierPriceFormInput) {
    const result = await addSupplierPrice(values);
    handleFormResult(result, { setError, onDone, successMessage: "Закупочная цена добавлена" });
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <Field label="Товар" htmlFor="cost-product" error={errors.productId}>
        <ProductSelect id="cost-product" products={products} {...register("productId")} />
      </Field>
      <Field label="Поставщик" htmlFor="cost-supplier" error={errors.supplierId}>
        <NativeSelect id="cost-supplier" {...register("supplierId")}>
          <option value="">— выберите —</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Цена, ₸" htmlFor="cost-amount" error={errors.amountTenge}>
          <Input id="cost-amount" type="number" step="0.01" {...register("amountTenge")} />
        </Field>
        <Field
          label="Доставка, ₸"
          htmlFor="cost-extra"
          error={errors.extraTenge}
          hint="на единицу, без НДС"
        >
          <Input id="cost-extra" type="number" step="0.01" {...register("extraTenge")} />
        </Field>
        <Field
          label="Действует с"
          htmlFor="cost-from"
          error={errors.validFrom}
          hint="пусто = сейчас"
        >
          <Input id="cost-from" type="date" {...register("validFrom")} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" {...register("vatIncluded")} />
        НДС уже входит в цену поставщика
      </label>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Отмена
        </Button>
        <Button type="submit" variant="signal" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          Добавить
        </Button>
      </div>
    </form>
  );
}
