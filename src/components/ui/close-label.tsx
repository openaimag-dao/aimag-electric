"use client";

import { useT } from "@/i18n/use-t";

export function CloseLabel() {
  const t = useT();
  return <span className="sr-only">{t("Закрыть")}</span>;
}
