"use client";

import * as React from "react";
import { Search } from "lucide-react";

import { NativeSelect } from "@/components/admin/form-fields";
import { filterProductOptions, type ProductOption } from "@/lib/admin/product-options";

type SelectProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children" | "value">;

/**
 * Product picker for admin forms. A plain <select> with all ~3000 products
 * could only be searched by the first letters of a title; a search box above
 * it narrows the list by any words of the title or the SKU. The <select>
 * itself stays the form field (react-hook-form `register`), labelled "Товар".
 */
export const ProductSelect = React.forwardRef<
  HTMLSelectElement,
  SelectProps & { products: ProductOption[]; initialId?: string }
>(({ products, initialId = "", onChange, id, ...props }, ref) => {
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState(initialId);
  const { options, matched } = filterProductOptions(products, query, selected);
  const hidden = matched - options.filter((o) => o.id !== selected).length;

  return (
    <div className="grid gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Найти по названию или артикулу…"
          aria-label="Найти товар"
          aria-controls={id}
          className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <NativeSelect
        ref={ref}
        id={id}
        {...props}
        onChange={(e) => {
          setSelected(e.target.value);
          onChange?.(e);
        }}
      >
        <option value="">
          {query && matched === 0 ? "— ничего не найдено —" : "— выберите —"}
        </option>
        {options.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </NativeSelect>
      {hidden > 0 && (
        <p className="text-xs text-muted-foreground">
          Показаны первые {options.length} из {matched} — уточните поиск.
        </p>
      )}
    </div>
  );
});
ProductSelect.displayName = "ProductSelect";
