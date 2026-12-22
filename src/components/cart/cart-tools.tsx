"use client";

import * as React from "react";
import { FileSpreadsheet, Loader2, MessageCircle, Printer } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { track } from "@/lib/analytics";
import { SPEC_HEADER, cartToPrintHtml, cartToRows, cartToWhatsAppText } from "@/lib/cart-export";
import type { CartItem } from "@/types/cart";

function today() {
  return new Date().toLocaleDateString("ru-RU");
}

/** Spec export (Excel / print-to-PDF) and "send the cart to a manager in WhatsApp". */
export function CartTools({ items }: { items: CartItem[] }) {
  const [exporting, setExporting] = React.useState(false);

  async function downloadExcel() {
    setExporting(true);
    try {
      const XLSX = await import("xlsx");
      const sheet = XLSX.utils.aoa_to_sheet([SPEC_HEADER, ...cartToRows(items)]);
      sheet["!cols"] = [
        { wch: 4 },
        { wch: 14 },
        { wch: 60 },
        { wch: 8 },
        { wch: 6 },
        { wch: 12 },
        { wch: 14 },
      ];
      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(book, sheet, "Спецификация");
      XLSX.writeFile(book, `aimag-specifikaciya-${new Date().toISOString().slice(0, 10)}.xlsx`);
      track("cart_export", { format: "xlsx", lines: items.length });
    } catch {
      toast.error("Не удалось сформировать файл");
    } finally {
      setExporting(false);
    }
  }

  function printPdf() {
    const html = cartToPrintHtml(items, {
      company: siteConfig.name,
      phone: siteConfig.contacts.phone,
      email: siteConfig.contacts.email,
      date: today(),
    });
    const win = window.open("", "_blank");
    if (!win) {
      toast.error("Разрешите всплывающие окна, чтобы сохранить PDF");
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    // "Сохранить как PDF" is a destination in every browser's print dialog.
    setTimeout(() => win.print(), 250);
    track("cart_export", { format: "pdf", lines: items.length });
  }

  const whatsappHref = `https://wa.me/${siteConfig.contacts.whatsapp}?text=${encodeURIComponent(
    cartToWhatsAppText(items)
  )}`;

  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="signal" className="flex-1 sm:flex-none">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("cart_whatsapp", { lines: items.length })}
        >
          <MessageCircle className="size-4" />
          Отправить в WhatsApp
        </a>
      </Button>
      <Button
        type="button"
        variant="outline"
        className="flex-1 sm:flex-none"
        onClick={downloadExcel}
        disabled={exporting}
      >
        {exporting ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <FileSpreadsheet className="size-4" />
        )}
        Excel
      </Button>
      <Button type="button" variant="outline" className="flex-1 sm:flex-none" onClick={printPdf}>
        <Printer className="size-4" />
        PDF / печать
      </Button>
    </div>
  );
}
