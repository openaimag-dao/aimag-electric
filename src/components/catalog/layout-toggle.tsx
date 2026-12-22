"use client";

import { LayoutGrid, List } from "lucide-react";

import type { CatalogLayout } from "@/hooks/use-catalog-layout";
import { cn } from "@/lib/utils";

const options = [
  { value: "grid", label: "Плиткой", icon: LayoutGrid },
  { value: "list", label: "Списком", icon: List },
] as const;

/** Tile/list switch. Hidden on phones, where cards are always compact rows. */
export function LayoutToggle({
  value,
  onChange,
}: {
  value: CatalogLayout;
  onChange: (next: CatalogLayout) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Вид каталога"
      className="hidden h-10 shrink-0 overflow-hidden rounded-md border border-input sm:flex"
    >
      {options.map(({ value: v, label, icon: Icon }) => (
        <button
          key={v}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "flex w-10 items-center justify-center transition-colors",
            value === v
              ? "bg-primary text-primary-foreground"
              : "bg-card text-steel-600 hover:bg-secondary"
          )}
        >
          <Icon className="size-4" />
        </button>
      ))}
    </div>
  );
}
