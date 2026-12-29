import { describe, expect, it } from "vitest";

import { blobHost } from "@/lib/blob";
import { documentFormSchema, productImageFormSchema } from "@/lib/validations/admin";
import { clientIp } from "./client-ip";
import { securityHealth, securityWarnings } from "./config-health";
import { isPublishedPassword, passwordProblem } from "./passwords";
import { isSafeLink, safeCallbackPath } from "./safe-url";
import { turnstileMode } from "./turnstile-config";

describe("пароли", () => {
  it("опубликованный пароль не принимается ни для кого", () => {
    expect(isPublishedPassword("aimag123")).toBe(true);
    expect(passwordProblem("aimag123", "CUSTOMER")).toBeTruthy();
    expect(passwordProblem("AIMAG123", "ADMIN")).toBeTruthy();
  });
  it("сотрудникам нужен более длинный", () => {
    expect(passwordProblem("elevenchars", "MANAGER")).toBeTruthy();
    expect(passwordProblem("elevenchars", "CUSTOMER")).toBeNull();
    expect(passwordProblem("twelve-chars", "ADMIN")).toBeNull();
  });
});

describe("ссылки", () => {
  it("пропускает http(s) и пути сайта, но не исполняемые адреса", () => {
    expect(isSafeLink("https://a.kz/x.pdf")).toBe(true);
    expect(isSafeLink("/docs/x.pdf")).toBe(true);
    for (const bad of [
      "javascript:alert(1)",
      " JavaScript:alert(1)",
      "data:text/html,x",
      "//evil.kz",
      "/\\evil.kz",
      "x.pdf",
    ]) {
      expect(isSafeLink(bad), bad).toBe(false);
    }
  });
  it("формы админки отклоняют javascript:", () => {
    const base = { productId: "p", title: "Паспорт", url: "javascript:alert(1)" };
    expect(documentFormSchema.safeParse(base).success).toBe(false);
    expect(productImageFormSchema.safeParse(base).success).toBe(false);
  });
  it("после входа ведёт только на свой сайт", () => {
    expect(safeCallbackPath("/admin/quotes?x=1", "/account")).toBe("/admin/quotes?x=1");
    for (const bad of [
      "https://evil.kz",
      "//evil.kz",
      "/\\evil.kz",
      "javascript:alert(1)",
      "",
      null,
    ]) {
      expect(safeCallbackPath(bad, "/account"), String(bad)).toBe("/account");
    }
  });
});

describe("настройки", () => {
  it("Turnstile включён только с обоими ключами", () => {
    expect(turnstileMode({})).toBe("off");
    expect(turnstileMode({ TURNSTILE_SECRET_KEY: "x" })).toBe("partial");
    expect(turnstileMode({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: "x" })).toBe("partial");
    expect(turnstileMode({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: "x", TURNSTILE_SECRET_KEY: "y" })).toBe(
      "on"
    );
  });
  it("о неполной защите сотрудники видят предупреждение без значений ключей", () => {
    expect(securityWarnings(securityHealth({}, false, false, false))).toHaveLength(4);
    const partial = securityWarnings(
      securityHealth({ TURNSTILE_SECRET_KEY: "s3cret" }, true, true, true)
    );
    expect(partial).toHaveLength(1);
    expect(partial.join()).not.toContain("s3cret");
  });
  it("адрес хранилища берётся из токена", () => {
    expect(blobHost("vercel_blob_rw_AbC123_secret")).toBe("abc123.public.blob.vercel-storage.com");
    expect(blobHost(undefined)).toBeNull();
  });
  it("IP — первый адрес из x-forwarded-for", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2" }))).toBe("1.1.1.1");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
