"use client";

import * as React from "react";
import { Search, Plus, Loader2, Download } from "lucide-react";
import { toast } from "sonner";

import { ProductImageForm } from "@/components/admin/product-images/product-image-form";
import { AttributeValueForm } from "@/components/admin/attribute-values/attribute-value-form";
import { useCrudManager } from "@/hooks/use-crud-manager";
import { useAdminProductsFilters } from "@/hooks/use-admin-products-filters";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { NativeSelect } from "@/components/admin/form-fields";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { RowActions } from "@/components/admin/row-actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { ProductForm, type ProductRow } from "@/components/admin/products/product-form";
import { Input } from "@/components/ui/input";
import {
  deleteProduct,
  bulkUpdateProducts,
  bulkAdjustProductPrices,
  exportProductsXlsx,
} from "@/server/actions/admin";
import { QUALITY_FILTERS, QUALITY_FILTER_LABELS } from "@/lib/admin/product-quality";
import { downloadBase64Xlsx } from "@/lib/admin/download-file";

export interface ProductListRow extends ProductRow {
  missingPhoto: boolean;
  missingSpecs: boolean;
  missingDescription: boolean;
  categoryTitle: string;
  brandName: string;
  priceLabel: string;
  availability: "in_stock" | "on_order" | "out";
}

interface Ref {
  id: string;
  label: string;
}

const availabilityMeta: Record<string, { label: string; className: string }> = {
  in_stock: { label: "В наличии", className: "bg-emerald-50 text-emerald-700" },
  on_order: { label: "Под заказ", className: "bg-amber-50 text-amber-700" },
  out: { label: "Нет", className: "bg-secondary text-muted-foreground" },
};

export function ProductsManager({
  rows,
  categories,
  brands,
  attributes,
  total,
  page,
  pageCount,
}: {
  rows: ProductListRow[];
  categories: Ref[];
  brands: Ref[];
  attributes: (Ref & { unit: string | null })[];
  total: number;
  page: number;
  pageCount: number;
}) {
  const {
    formOpen,
    setFormOpen,
    editing,
    openCreate,
    openEdit,
    closeForm,
    deleting,
    setDeleting,
    closeDelete,
  } = useCrudManager<ProductListRow, ProductRow>(rows, (r) => `${r.title} ${r.sku}`);

  const [completion, setCompletion] = React.useState<{
    row: ProductListRow;
    kind: "photo" | "specs";
  } | null>(null);

  const { query, update } = useAdminProductsFilters();

  // Search box is debounced against the URL — typing shouldn't navigate on every keystroke.
  const [searchInput, setSearchInput] = React.useState(query.q);
  React.useEffect(() => setSearchInput(query.q), [query.q]);
  React.useEffect(() => {
    if (searchInput === query.q) return;
    const t = setTimeout(() => update({ q: searchInput }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run on searchInput changes; `update`/`query.q` would cause an extra debounce cycle
  }, [searchInput]);

  const activeQualityCount = query.quality ? 1 : 0;

  // Bulk edit: selection is page-scoped (row ids reset when the page/filters change).
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  React.useEffect(() => setSelected(new Set()), [rows]);

  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someSelected = rows.some((r) => selected.has(r.id));

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)));
  }
  function toggleRow(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const [bulkCategoryId, setBulkCategoryId] = React.useState("");
  const [bulkBrandId, setBulkBrandId] = React.useState("");
  const [bulkStatus, setBulkStatus] = React.useState<"" | "published" | "hidden">("");
  const [bulkPricePercent, setBulkPricePercent] = React.useState("");
  const [confirmBulkOpen, setConfirmBulkOpen] = React.useState(false);
  const [bulkPending, setBulkPending] = React.useState(false);

  const bulkPricePercentNum = bulkPricePercent.trim() === "" ? null : Number(bulkPricePercent);
  const bulkPriceValid = bulkPricePercentNum === null || Number.isFinite(bulkPricePercentNum);
  const bulkHasChanges = Boolean(
    bulkCategoryId || bulkBrandId || bulkStatus || (bulkPricePercentNum && bulkPriceValid)
  );

  const [exporting, setExporting] = React.useState(false);

  async function handleExport() {
    setExporting(true);
    const result = await exportProductsXlsx({
      q: query.q,
      category: query.category,
      brand: query.brand,
      status: query.status,
      quality: query.quality,
    });
    setExporting(false);
    if (result.ok && result.data) {
      downloadBase64Xlsx(result.data.base64, result.data.filename);
      toast.success(`Экспортировано товаров: ${result.data.count}`);
    } else {
      toast.error(result.error ?? "Не удалось экспортировать");
    }
  }

  async function applyBulk() {
    setBulkPending(true);
    const ids = Array.from(selected);
    const patch = {
      categoryId: bulkCategoryId || undefined,
      brandId: bulkBrandId || undefined,
      published: bulkStatus ? bulkStatus === "published" : undefined,
    };
    const hasFieldChanges = Boolean(
      patch.categoryId || patch.brandId || patch.published !== undefined
    );

    const [fieldsResult, priceResult] = await Promise.all([
      hasFieldChanges ? bulkUpdateProducts(ids, patch) : Promise.resolve(null),
      bulkPricePercentNum
        ? bulkAdjustProductPrices(ids, bulkPricePercentNum)
        : Promise.resolve(null),
    ]);
    setBulkPending(false);
    setConfirmBulkOpen(false);

    const errors = [fieldsResult, priceResult].filter((r) => r && !r.ok).map((r) => r!.error);
    if (errors.length > 0) {
      toast.error(errors.join("; ") || "Не удалось применить изменения");
      return;
    }
    const count = fieldsResult?.data?.count ?? priceResult?.data?.count ?? 0;
    toast.success(`Изменено товаров: ${count}`);
    const skipped = priceResult?.data?.skipped ?? [];
    if (skipped.length > 0) {
      const more = skipped.length > 10 ? ` и ещё ${skipped.length - 10}` : "";
      toast.warning(
        `Цена не снижена — стала бы ниже допустимой: ${skipped.slice(0, 10).join(", ")}${more}`,
        { duration: 20_000 }
      );
    }
    setSelected(new Set());
    setBulkCategoryId("");
    setBulkBrandId("");
    setBulkStatus("");
    setBulkPricePercent("");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Поиск по названию, SKU…"
            className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm shadow-sm focus-visible:border-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <NativeSelect
          value={query.category}
          onChange={(e) => update({ category: e.target.value })}
          className="h-10 w-auto"
        >
          <option value="">Все категории</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          value={query.brand}
          onChange={(e) => update({ brand: e.target.value })}
          className="h-10 w-auto"
        >
          <option value="">Все производители</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.label}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          value={query.status}
          onChange={(e) => update({ status: e.target.value as "" | "published" | "hidden" })}
          className="h-10 w-auto"
        >
          <option value="">Любой статус</option>
          <option value="published">Опубликован</option>
          <option value="hidden">Скрыт</option>
        </NativeSelect>

        <NativeSelect
          value={query.quality}
          onChange={(e) => update({ quality: e.target.value as typeof query.quality })}
          className={activeQualityCount ? "h-10 w-auto border-signal" : "h-10 w-auto"}
        >
          <option value="">Качество: все</option>
          {QUALITY_FILTERS.map((f) => (
            <option key={f} value={f}>
              {QUALITY_FILTER_LABELS[f]}
            </option>
          ))}
        </NativeSelect>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
          <span className="text-sm text-muted-foreground">Всего: {total}</span>
          <Button variant="outline" onClick={handleExport} disabled={exporting}>
            {exporting ? <Loader2 className="animate-spin" /> : <Download />}
            Экспорт .xlsx
          </Button>
          <Button onClick={openCreate} variant="signal">
            <Plus />
            Добавить товар
          </Button>
        </div>
      </div>

      {someSelected && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-signal/40 bg-signal/5 p-3">
          <span className="text-sm font-medium text-primary">Выбрано: {selected.size}</span>

          <NativeSelect
            value={bulkCategoryId}
            onChange={(e) => setBulkCategoryId(e.target.value)}
            className="h-9 w-auto"
          >
            <option value="">Категория: не менять</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </NativeSelect>

          <NativeSelect
            value={bulkBrandId}
            onChange={(e) => setBulkBrandId(e.target.value)}
            className="h-9 w-auto"
          >
            <option value="">Производитель: не менять</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </NativeSelect>

          <NativeSelect
            value={bulkStatus}
            onChange={(e) => setBulkStatus(e.target.value as typeof bulkStatus)}
            className="h-9 w-auto"
          >
            <option value="">Статус: не менять</option>
            <option value="published">Опубликован</option>
            <option value="hidden">Скрыт</option>
          </NativeSelect>

          <div className="flex items-center gap-1.5">
            <Input
              type="number"
              step="1"
              value={bulkPricePercent}
              onChange={(e) => setBulkPricePercent(e.target.value)}
              placeholder="Цена: ±%"
              className={`h-9 w-28 ${bulkPriceValid ? "" : "border-red-400"}`}
              aria-label="Изменить цену на процент"
            />
            <span className="text-sm text-muted-foreground">%</span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setSelected(new Set())}>
              Отменить выбор
            </Button>
            <Button
              variant="signal"
              size="sm"
              disabled={!bulkHasChanges}
              onClick={() => setConfirmBulkOpen(true)}
            >
              Применить
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={toggleAll}
                  aria-label="Выбрать все на странице"
                />
              </TableHead>
              <TableHead>Товар</TableHead>
              <TableHead>Заполнение</TableHead>
              <TableHead>Категория</TableHead>
              <TableHead>Производитель</TableHead>
              <TableHead className="text-right">Цена</TableHead>
              <TableHead className="text-center">Наличие</TableHead>
              <TableHead className="text-center">Статус</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const av = availabilityMeta[row.availability];
              return (
                <TableRow key={row.id}>
                  <TableCell>
                    <Checkbox
                      checked={selected.has(row.id)}
                      onCheckedChange={() => toggleRow(row.id)}
                      aria-label={`Выбрать «${row.title}»`}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-primary">{row.title}</div>
                    <div className="font-mono text-xs text-muted-foreground">{row.sku}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex min-w-40 flex-col items-start gap-1">
                      {row.missingPhoto && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCompletion({ row, kind: "photo" })}
                        >
                          Добавить фото
                        </Button>
                      )}
                      {row.missingSpecs && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCompletion({ row, kind: "specs" })}
                        >
                          Добавить характеристики
                        </Button>
                      )}
                      {row.missingDescription && (
                        <Button variant="outline" size="sm" onClick={() => openEdit(row)}>
                          Добавить описание
                        </Button>
                      )}
                      {!row.missingPhoto && !row.missingSpecs && !row.missingDescription && (
                        <span className="text-xs text-muted-foreground">
                          Основные данные заполнены
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{row.categoryTitle}</TableCell>
                  <TableCell className="text-muted-foreground">{row.brandName}</TableCell>
                  <TableCell className="text-right font-medium text-primary">
                    {row.priceLabel}
                  </TableCell>
                  <TableCell className="text-center">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${av.className}`}
                    >
                      {av.label}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    {row.published ? (
                      <Badge variant="stock">Опубликован</Badge>
                    ) : (
                      <Badge variant="out">Скрыт</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <RowActions onEdit={() => openEdit(row)} onDelete={() => setDeleting(row)} />
                  </TableCell>
                </TableRow>
              );
            })}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground">
                  Ничего не найдено.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <FormDialog
        open={Boolean(completion)}
        onOpenChange={(open) => {
          if (!open) setCompletion(null);
        }}
        title={completion?.kind === "photo" ? "Добавить фото" : "Добавить характеристику"}
        description={completion ? `${completion.row.title} · ${completion.row.sku}` : undefined}
      >
        {completion &&
          (completion.kind === "photo" ? (
            <ProductImageForm
              key={completion.row.id}
              defaultProductId={completion.row.id}
              products={[
                { id: completion.row.id, label: `${completion.row.title} (${completion.row.sku})` },
              ]}
              onDone={() => setCompletion(null)}
            />
          ) : (
            <AttributeValueForm
              key={completion.row.id}
              defaultProductId={completion.row.id}
              products={[
                { id: completion.row.id, label: `${completion.row.title} (${completion.row.sku})` },
              ]}
              attributes={attributes}
              onDone={() => setCompletion(null)}
            />
          ))}
      </FormDialog>

      <AdminPagination
        page={page}
        pageCount={pageCount}
        onPageChange={(p) => update({ page: p }, { keepPage: true })}
      />

      <FormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? "Редактировать товар" : "Новый товар"}
        description="Характеристики и остатки редактируются в соответствующих разделах."
      >
        <ProductForm initial={editing} categories={categories} brands={brands} onDone={closeForm} />
      </FormDialog>

      <ConfirmDelete
        open={Boolean(deleting)}
        onOpenChange={closeDelete}
        description={
          deleting
            ? `Товар «${deleting.title}» со всеми ценами, остатками и документами будет удалён.`
            : ""
        }
        action={() => deleteProduct(deleting!.id)}
      />

      <AlertDialog open={confirmBulkOpen} onOpenChange={setConfirmBulkOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Изменить {selected.size} товар(ов)?</AlertDialogTitle>
            <AlertDialogDescription>
              {[
                bulkCategoryId &&
                  `Категория → ${categories.find((c) => c.id === bulkCategoryId)?.label}`,
                bulkBrandId && `Производитель → ${brands.find((b) => b.id === bulkBrandId)?.label}`,
                bulkStatus && `Статус → ${bulkStatus === "published" ? "Опубликован" : "Скрыт"}`,
                bulkPricePercentNum &&
                  bulkPriceValid &&
                  `Цена (BASE) ${bulkPricePercentNum > 0 ? "+" : ""}${bulkPricePercentNum}%`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkPending}>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                applyBulk();
              }}
              disabled={bulkPending}
            >
              {bulkPending && <Loader2 className="size-4 animate-spin" />}
              Применить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
