"use client";

import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";

import { siteConfig } from "@/config/site";
import { useT } from "@/i18n/use-t";

const HIDDEN_PREFIXES = ["/admin", "/account", "/login", "/register", "/kp/"];

/**
 * Site-wide floating CTA. Separate from WhatsAppButton (product/cart pages),
 * which pre-fills a product-specific message — this one is a generic entry
 * point for visitors browsing content pages (blog, category, home) that
 * don't have a product-scoped CTA in view.
 */
export function FloatingWhatsApp() {
  const t = useT();
  const pathname = usePathname();
  if (HIDDEN_PREFIXES.some((prefix) => pathname?.startsWith(prefix))) return null;

  const text = encodeURIComponent(
    t("Здравствуйте! Подскажите, пожалуйста, по подбору и наличию товара.")
  );
  const href = `https://wa.me/${siteConfig.contacts.whatsapp}?text=${text}`;
  // Product pages have their own "Написать в WhatsApp" button and a pinned buy
  // bar on phones; a floating bubble there only covered content (the SKU copy
  // icon, card edges), so on phones it is left out and shown from lg up.
  const onProductPage = /^\/catalog\/[^/]+/.test(pathname ?? "");

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("Написать в WhatsApp")}
      className={`fixed right-3 z-40 flex size-11 items-center justify-center rounded-full bg-whatsapp text-white shadow-lg transition-transform hover:scale-105 hover:bg-whatsapp-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp-hover md:bottom-6 md:right-6 md:size-14 ${
        onProductPage ? "hidden lg:bottom-6 lg:flex" : "bottom-4"
      }`}
    >
      <MessageCircle className="size-5 md:size-7" />
    </a>
  );
}
