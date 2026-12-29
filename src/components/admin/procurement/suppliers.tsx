"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { useForm } from "react-hook-form";

import { Field, Input, Textarea } from "@/components/admin/form-fields";
import { FormDialog } from "@/components/admin/form-dialog";
import { RowActions } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { handleFormResult } from "@/lib/admin/form-submit";
import { supplierFormSchema, type SupplierFormInput } from "@/lib/validations/admin";
import { saveSupplier } from "@/server/actions/admin";

export interface SupplierRow {
  id: string;
  name: string;
  bin: string | null;
  vatPayer: boolean;
  contact: string | null;
  phone: string | null;
  email: string | null;
  note: string | null;
  active: boolean;
  priceCount: number;
}

export function Suppliers({ rows, canEdit }: { rows: SupplierRow[]; canEdit: boolean }) {
  const [editing, setEditing] = React.useState<SupplierRow | "new" | null>(null);
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-primary">Поставщики</h2>
        {canEdit && (
          <Button variant="signal" size="sm" onClick={() => setEditing("new")}>
            <Plus className="size-4" /> Добавить поставщика
          </Button>
        )}
      </div>
      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Название</TableHead>
              <TableHead>БИН/ИИН</TableHead>
              <TableHead>НДС</TableHead>
              <TableHead>Контакт</TableHead>
              <TableHead className="text-right">Цен</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((s) => (
              <TableRow key={s.id} className={s.active ? undefined : "opacity-60"}>
                <TableCell className="font-medium text-primary">
                  {s.name} {!s.active && <Badge variant="muted">Не работаем</Badge>}
                </TableCell>
                <TableCell className="font-mono text-xs">{s.bin ?? "—"}</TableCell>
                <TableCell>{s.vatPayer ? "Плательщик" : "Без НДС"}</TableCell>
                <TableCell className="text-muted-foreground">
                  {[s.contact, s.phone, s.email].filter(Boolean).join(", ") || "—"}
                </TableCell>
                <TableCell className="text-right">{s.priceCount}</TableCell>
                <TableCell>{canEdit && <RowActions onEdit={() => setEditing(s)} />}</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  Поставщиков пока нет.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <FormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing === "new" ? "Новый поставщик" : "Изменить поставщика"}
      >
        {editing && (
          <SupplierForm
            initial={editing === "new" ? null : editing}
            onDone={() => setEditing(null)}
          />
        )}
      </FormDialog>
    </section>
  );
}

function SupplierForm({ initial, onDone }: { initial: SupplierRow | null; onDone: () => void }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SupplierFormInput>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues: {
      name: initial?.name ?? "",
      bin: initial?.bin ?? "",
      vatPayer: initial?.vatPayer ?? true,
      contact: initial?.contact ?? "",
      phone: initial?.phone ?? "",
      email: initial?.email ?? "",
      note: initial?.note ?? "",
      active: initial?.active ?? true,
    },
  });
  async function onSubmit(values: SupplierFormInput) {
    const result = await saveSupplier(initial?.id ?? null, values);
    handleFormResult(result, { setError, onDone, successMessage: "Поставщик сохранён" });
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <Field label="Название" htmlFor="supplier-name" error={errors.name}>
        <Input id="supplier-name" {...register("name")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="БИН/ИИН" htmlFor="supplier-bin" error={errors.bin}>
          <Input id="supplier-bin" inputMode="numeric" {...register("bin")} />
        </Field>
        <Field label="Контактное лицо" htmlFor="supplier-contact" error={errors.contact}>
          <Input id="supplier-contact" {...register("contact")} />
        </Field>
        <Field label="Телефон" htmlFor="supplier-phone" error={errors.phone}>
          <Input id="supplier-phone" {...register("phone")} />
        </Field>
        <Field label="E-mail" htmlFor="supplier-email" error={errors.email}>
          <Input id="supplier-email" {...register("email")} />
        </Field>
      </div>
      <Field label="Заметка" htmlFor="supplier-note" error={errors.note}>
        <Textarea id="supplier-note" {...register("note")} />
      </Field>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" {...register("vatPayer")} />
        <span>
          Плательщик НДС
          <span className="block text-xs text-muted-foreground">
            НДС такого поставщика вычитается из себестоимости
          </span>
        </span>
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" {...register("active")} />
        <span>
          Работаем с ним
          <span className="block text-xs text-muted-foreground">
            Иначе его цены не участвуют в расчёте себестоимости
          </span>
        </span>
      </label>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Отмена
        </Button>
        <Button type="submit" variant="signal" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          Сохранить
        </Button>
      </div>
    </form>
  );
}
