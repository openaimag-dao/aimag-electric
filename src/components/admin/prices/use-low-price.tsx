"use client";

import * as React from "react";
import { toast } from "sonner";

import { FormDialog } from "@/components/admin/form-dialog";
import { Field, Textarea } from "@/components/admin/form-fields";
import { Button } from "@/components/ui/button";
import { MIN_REASON_LENGTH } from "@/lib/pricing/approval";
import type { ActionResult } from "@/server/actions/action-result";

type Save = (reason?: string) => Promise<ActionResult>;
interface Asking {
  message: string;
  needsApproval: boolean;
  answer: (reason: string | null) => void;
}

/**
 * Saves a price and, when it is below cost or the lowest margin, asks for a
 * reason and sends it again. `submit` returns null if the person gave up;
 * a result with sentForApproval means the price isn't written yet.
 */
export function useLowPrice() {
  const [asking, setAsking] = React.useState<Asking | null>(null);
  const [reason, setReason] = React.useState("");

  async function submit(save: Save): Promise<ActionResult | null> {
    let result = await save();
    if (!result.lowPrice) return result;
    const { lowPrice } = result;
    setReason("");
    const given = await new Promise<string | null>((answer) => setAsking({ ...lowPrice, answer }));
    setAsking(null);
    if (given === null) return null;
    result = await save(given);
    if (result.sentForApproval) toast.info("Цена отправлена администратору на согласование");
    return result;
  }

  const ready = reason.trim().length >= MIN_REASON_LENGTH;
  const dialog = (
    <FormDialog
      open={asking !== null}
      onOpenChange={(open) => !open && asking?.answer(null)}
      title="Цена ниже допустимой"
      description={asking?.message}
    >
      <div className="grid min-w-0 gap-4">
        <Field label="Причина" htmlFor="low-price-reason" hint="Например: распродажа остатка">
          <Textarea
            id="low-price-reason"
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
        <div className="flex flex-wrap-reverse justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => asking?.answer(null)}>
            Не менять цену
          </Button>
          <Button
            type="button"
            variant="signal"
            disabled={!ready}
            onClick={() => asking?.answer(reason.trim())}
          >
            {asking?.needsApproval ? "Отправить на согласование" : "Разрешить и сохранить"}
          </Button>
        </div>
      </div>
    </FormDialog>
  );
  return { submit, dialog };
}
