"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Paperclip, X } from "lucide-react";

import { uploadFile } from "@/lib/upload-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { quoteSchema, type QuoteInput } from "@/lib/validations/quote";
import { submitQuote, uploadQuoteAttachment } from "@/server/actions";
import { useT } from "@/i18n/use-t";
import { formatTenge } from "@/lib/money";
import { track } from "@/lib/analytics";
import { captureCampaignAttribution } from "@/lib/campaign-attribution";
import { TurnstileWidget } from "@/components/common/turnstile-widget";
import { QuoteTrustBadges } from "@/components/common/quote-trust-badges";
import type { CartItem } from "@/types/cart";
import { formatKzPhone } from "@/lib/phone";

interface UploadedAttachment {
  title: string;
  url: string;
  size: string;
}

interface QuoteFormProps {
  onSuccess?: () => void;
  /** Cart lines to submit alongside the lead (product page or /cart). */
  items?: CartItem[];
  /** Project/object name, editable when submitting a full cart. */
  defaultTitle?: string;
  /** Pre-fill the free-text message, e.g. a search query that had no catalog match. */
  defaultMessage?: string;
  messagePlaceholder?: string;
}

export function QuoteForm({
  onSuccess,
  items,
  defaultTitle,
  defaultMessage,
  messagePlaceholder,
}: QuoteFormProps) {
  const t = useT();
  const formId = React.useId();
  const fieldId = (name: string) => `${formId}-${name}`;
  const [submitted, setSubmitted] = React.useState(false);
  const submissionId = React.useRef<string>();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(null);
  const hasItems = Boolean(items && items.length > 0);
  const turnstileRequired = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
  const [files, setFiles] = React.useState<UploadedAttachment[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<QuoteInput>({
    // Item lines are props, not registered inputs. Include them before validation
    // so a cart/product quote can be submitted without an optional comment.
    resolver: (values, context, options) =>
      zodResolver(quoteSchema)({ ...values, items, documents: files }, context, options),
    defaultValues: {
      title: defaultTitle ?? "",
      company: "",
      name: "",
      phone: "",
      email: "",
      message: defaultMessage ?? "",
    },
  });

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    const result = await uploadFile(uploadQuoteAttachment, file);
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!result.ok || !result.data) {
      setUploadError(t(result.error ?? "Не удалось загрузить файл"));
      return;
    }
    setFiles((prev) => [...prev, result.data!]);
  }

  function removeFile(url: string) {
    setFiles((prev) => prev.filter((f) => f.url !== url));
  }

  async function onSubmit(values: QuoteInput) {
    setServerError(null);
    submissionId.current ??= crypto.randomUUID?.();
    let result: Awaited<ReturnType<typeof submitQuote>>;
    try {
      result = await submitQuote({
        ...values,
        items,
        documents: files,
        sourcePath: window.location.pathname,
        campaign: captureCampaignAttribution(),
        turnstileToken: turnstileToken ?? undefined,
        submissionId: submissionId.current,
      });
    } catch {
      setServerError(
        t(
          "Не удалось получить подтверждение отправки. Проверьте связь или уточните у менеджера, получена ли заявка, прежде чем отправлять её повторно."
        )
      );
      return;
    }
    if (!result.ok) {
      for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
        if (message) setError(field as keyof QuoteInput, { type: "server", message });
      }
      setServerError(t(result.error ?? "Не удалось отправить заявку"));
      return;
    }
    setServerError(null);
    submissionId.current = undefined;
    reset();
    setFiles([]);
    setSubmitted(true);
    track("quote_submit");
    // GA4 recommended lead event — imported into Google Ads as the primary conversion.
    track("generate_lead", { form: "quote", page_path: window.location.pathname });
    onSuccess?.();
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <CheckCircle2 className="size-12 text-signal-600" />
        <p className="font-display text-lg font-semibold text-primary">{t("Заявка отправлена")}</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {t(
            "Инженер AIMAG ELECTRIC подготовит коммерческое предложение и свяжется с вами в рабочее время."
          )}
        </p>
        <Button variant="outline" size="sm" onClick={() => setSubmitted(false)}>
          {t("Отправить ещё одну")}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
      {hasItems && (
        <div className="rounded-lg border border-border bg-secondary/40 p-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t("Позиции заявки")} ({items!.length})
          </p>
          <ul className="space-y-1.5 text-sm">
            {items!.map((i) => (
              <li key={i.productId} className="flex items-center justify-between gap-3">
                <span className="text-primary">
                  {i.title}{" "}
                  <span className="text-muted-foreground">
                    × {i.qty} {i.unit}
                  </span>
                </span>
                <span className="whitespace-nowrap font-medium text-primary">
                  {i.priceTenge !== null ? formatTenge(i.priceTenge * i.qty) : t("по запросу")}
                </span>
              </li>
            ))}
          </ul>
          {items!.some((i) => i.priceTenge !== null) && (
            <p className="mt-2 text-xs text-muted-foreground">
              {t("Цены с НДС 16%, без доставки.")}
            </p>
          )}
        </div>
      )}

      {hasItems && (
        <div className="grid gap-2">
          <Label htmlFor={fieldId("title")}>{t("Название проекта (необязательно)")}</Label>
          <Input
            id={fieldId("title")}
            placeholder={t("Электроснабжение объекта №1")}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? fieldId("title-error") : undefined}
            {...register("title")}
          />
          {errors.title && (
            <p id={fieldId("title-error")} className="text-xs text-red-600">
              {t(errors.title.message ?? "")}
            </p>
          )}
        </div>
      )}

      {errors.items && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {t(
            "Проверьте состав заявки: не более 200 позиций, количество каждой — больше нуля и не более 1 000 000. Если ошибка остаётся, удалите проблемную позицию и добавьте её из каталога заново."
          )}
        </p>
      )}

      <div className="grid gap-2">
        <Label htmlFor={fieldId("company")}>{t("Компания")}</Label>
        <Input
          id={fieldId("company")}
          placeholder={t("ТОО / ИП")}
          autoComplete="organization"
          aria-invalid={Boolean(errors.company)}
          aria-describedby={errors.company ? fieldId("company-error") : undefined}
          {...register("company")}
        />
        {errors.company && (
          <p id={fieldId("company-error")} className="text-xs text-red-600">
            {t(errors.company.message ?? "")}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={fieldId("name")}>{t("Контактное лицо")}</Label>
          <Input
            id={fieldId("name")}
            placeholder={t("Имя")}
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? fieldId("name-error") : undefined}
            {...register("name")}
          />
          {errors.name && (
            <p id={fieldId("name-error")} className="text-xs text-red-600">
              {t(errors.name.message ?? "")}
            </p>
          )}
        </div>
        <div className="grid gap-2">
          <Label htmlFor={fieldId("phone")}>{t("Телефон")}</Label>
          <Input
            id={fieldId("phone")}
            type="tel"
            autoComplete="tel"
            placeholder="+7 ___ ___ __ __"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? fieldId("phone-error") : undefined}
            {...register("phone", {
              onBlur: (event) => setValue("phone", formatKzPhone(event.target.value)),
            })}
          />
          {errors.phone && (
            <p id={fieldId("phone-error")} className="text-xs text-red-600">
              {t(errors.phone.message ?? "")}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor={fieldId("email")}>{t("E-mail (необязательно)")}</Label>
        <Input
          id={fieldId("email")}
          type="email"
          autoComplete="email"
          placeholder="sales@company.kz"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? fieldId("email-error") : undefined}
          {...register("email")}
        />
        {errors.email && (
          <p id={fieldId("email-error")} className="text-xs text-red-600">
            {t(errors.email.message ?? "")}
          </p>
        )}
      </div>

      <div className="grid gap-2">
        <Label htmlFor={fieldId("message")}>
          {hasItems ? t("Комментарий (необязательно)") : t("Что нужно")}
        </Label>
        <Textarea
          id={fieldId("message")}
          placeholder={
            hasItems
              ? t("Особые условия, адрес доставки, сроки…")
              : (messagePlaceholder ??
                t("Марка кабеля, сечение, метраж, регион доставки или ссылка на спецификацию"))
          }
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? fieldId("message-error") : undefined}
          {...register("message")}
        />
        {errors.message && (
          <p id={fieldId("message-error")} className="text-xs text-red-600">
            {t(errors.message.message ?? "")}
          </p>
        )}
      </div>

      <div className="grid gap-2">
        <Label htmlFor={fieldId("file")}>{t("Фото или файл (необязательно)")}</Label>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            id={fieldId("file")}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,.pdf,.doc,.docx,.xls,.xlsx"
            onChange={handleFileChange}
            disabled={uploading || files.length >= 10}
            className="w-full min-w-0 text-sm"
          />
          {uploading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        </div>
        {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
        {files.length > 0 && (
          <ul className="grid gap-1">
            {files.map((f) => (
              <li
                key={f.url}
                className="flex items-center justify-between gap-2 rounded-md border border-border bg-secondary/40 px-2.5 py-1.5 text-xs"
              >
                <span className="flex items-center gap-1.5 truncate text-primary">
                  <Paperclip className="size-3.5 shrink-0" />
                  {f.title} <span className="text-muted-foreground">({f.size})</span>
                </span>
                <button
                  type="button"
                  aria-label={t("Удалить файл")}
                  onClick={() => removeFile(f.url)}
                  className="text-muted-foreground hover:text-red-600"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <TurnstileWidget onToken={setTurnstileToken} />

      <QuoteTrustBadges />

      {serverError && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError}
        </p>
      )}
      <Button
        type="submit"
        variant="signal"
        size="lg"
        disabled={isSubmitting || (turnstileRequired && !turnstileToken)}
      >
        {isSubmitting && <Loader2 className="animate-spin" />}
        {isSubmitting ? t("Отправляем…") : t("Отправить заявку")}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        {t("Нажимая кнопку, вы соглашаетесь на обработку данных для подготовки КП. Подробнее — в")}{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          {t("политике конфиденциальности")}
        </Link>
        .
      </p>
    </form>
  );
}
