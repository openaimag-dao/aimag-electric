"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { User, LogIn } from "lucide-react";

import { useT } from "@/i18n/use-t";

/** Header affordance: "Кабинет" when signed in, otherwise "Вход". */
export function AccountLink({ showLabel = true }: { showLabel?: boolean }) {
  const t = useT();
  const { status } = useSession();
  const signedIn = status === "authenticated";
  const label = signedIn ? t("Кабинет") : t("Вход");
  return (
    <Link
      href={signedIn ? "/account" : "/login"}
      aria-label={showLabel ? undefined : label}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-steel-700 transition-colors hover:text-signal-700"
    >
      {signedIn ? <User className="size-4" /> : <LogIn className="size-4" />}
      {showLabel && <span className="hidden sm:inline">{label}</span>}
    </Link>
  );
}
