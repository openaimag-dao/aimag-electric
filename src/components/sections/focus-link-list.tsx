"use client";

import * as React from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** On phones only the first links show, the rest behind "Ещё N" — all stay in the HTML. */
const PHONE_VISIBLE = 3;

export function FocusLinkList({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = React.useState(false);
  const hidden = links.length - PHONE_VISIBLE;

  return (
    <>
      <ul className="mt-1">
        {links.map((link, i) => (
          <li key={link.href} className={cn(!open && i >= PHONE_VISIBLE && "max-sm:hidden")}>
            <Link
              href={link.href}
              prefetch={false}
              className="inline-block py-1.5 text-sm text-signal-700 underline-offset-2 hover:underline"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
      {hidden > 0 && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-2 hover:underline sm:hidden"
        >
          Ещё {hidden}
        </button>
      )}
    </>
  );
}
