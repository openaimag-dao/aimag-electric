"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TurnstileWidget } from "@/components/common/turnstile-widget";
import { submitQuote } from "@/server/actions";
import { captureCampaignAttribution } from "@/lib/campaign-attribution";
import { track } from "@/lib/analytics";
import type { CartItem } from "@/types/cart";
import { formatKzPhone } from "@/lib/phone";

/** Managers see these in the lead list, so they know what to ask on the call. */
const UNKNOWN_COMPANY = "Быстрый запрос цены";
const UNKNOWN_NAME = "Имя не указано";

/** One-field lead form for items without a public price: the phone is enough to call back. */
export function QuickPriceRequest({ item }: { item: CartItem }) {
  const id = React.useId();
  const [phone, setPhone] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<"idle" | "sending" | "sent">("idle");
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(null);
  const turnstileRequired = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (phone.replace(/\D/g, "").length < 10) {
      setError("Укажите номер полностью, например +7 700 123 45 67");
      return;
    }
    setError(null);
    setStatus("sending");
    try {
      const result = await submitQuote({
        company: UNKNOWN_COMPANY,
        name: UNKNOWN_NAME,
        phone: phone.trim(),
        message: "Запрос цены из карточки товара",
        items: [item],
        sourcePath: window.location.pathname,
        campaign: captureCampaignAttribution(),
        turnstileToken: turnstileToken ?? undefined,
      });
      if (!result.ok) {
        setError(result.fieldErrors?.phone || result.error || "Не удалось отправить запрос");
        setStatus("idle");
        return;
      }
    } catch {
      setError("Нет связи с сервером. Проверьте интернет и отправьте ещё раз.");
      setStatus("idle");
      return;
    }
    setStatus("sent");
    track("quote_submit");
    track("generate_lead", { form: "quick_price", page_path: window.location.pathname });
  }

  if (status === "sent") {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
      >
        <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <p>Запрос отправлен. Менеджер перезвонит в рабочее время и назовёт цену.</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-2 rounded-lg border border-border p-3"
      noValidate
      aria-label="Быстрый запрос цены"
    >
      <Label htmlFor={`${id}-phone`}>Телефон для ответа с ценой</Label>
      <Input
        id={`${id}-phone`}
        type="tel"
        autoComplete="tel"
        placeholder="+7 ___ ___ __ __"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        onBlur={(event) => setPhone(formatKzPhone(event.target.value))}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
      <TurnstileWidget onToken={setTurnstileToken} />
      <Button
        type="submit"
        variant="signal"
        size="lg"
        disabled={status === "sending" || (turnstileRequired && !turnstileToken)}
      >
        {status === "sending" && <Loader2 className="animate-spin" />}
        {status === "sending" ? "Отправляем…" : "Узнать цену"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Отправляя номер, вы соглашаетесь с{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          политикой конфиденциальности
        </Link>
        .
      </p>
    </form>
  );
}
