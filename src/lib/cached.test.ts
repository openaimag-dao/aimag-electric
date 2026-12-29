import { readdirSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
// Runs the loader directly, as a background refresh does.
vi.mock("next/cache", () => ({ unstable_cache: (load: unknown) => load }));

import { cached } from "./cached";

const CONTEXT = Symbol.for("@vercel/request-context");
const holder = globalThis as unknown as Record<symbol, unknown>;

describe("cached", () => {
  afterEach(() => {
    delete holder[CONTEXT];
  });

  it("Vercel ждёт конца обновления, а не только ответа", async () => {
    const waits: Promise<unknown>[] = [];
    holder[CONTEXT] = { get: () => ({ waitUntil: (p: Promise<unknown>) => waits.push(p) }) };
    let finish = (_: string) => {};
    const load = cached(() => new Promise<string>((r) => (finish = r)), ["k"], {});
    const result = load();
    expect(waits).toHaveLength(1);
    let over = false;
    void waits[0].then(() => (over = true));
    await new Promise((r) => setTimeout(r, 20));
    expect(over).toBe(false);
    finish("готово");
    expect(await result).toBe("готово");
    await waits[0];
    expect(over).toBe(true);
  });

  it("ошибка доходит до вызывающего и не роняет ожидание", async () => {
    const waits: Promise<unknown>[] = [];
    holder[CONTEXT] = { get: () => ({ waitUntil: (p: Promise<unknown>) => waits.push(p) }) };
    const load = cached(() => Promise.reject(new Error("нет базы")), ["k"], {});
    await expect(load()).rejects.toThrow("нет базы");
    await expect(waits[0]).resolves.toBeUndefined();
  });

  it("вне Vercel работает как обычно", async () => {
    expect(await cached(async (n: number) => n + 1, ["k"], {})(1)).toBe(2);
  });

  it("у каждого кеша свой ключ, и все идут через cached", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" })
      .filter((f) => /\.tsx?$/.test(f) && !f.includes("lib/cached"))
      .map((f) => ({ f, text: readFileSync(`src/${f}`, "utf8") }));
    expect(files.filter((x) => x.text.includes("unstable_cache(")).map((x) => x.f)).toEqual([]);
    const users = files.filter((x) => x.text.includes('from "@/lib/cached"'));
    const keys = users.flatMap((x) =>
      [...x.text.matchAll(/^\s+\["([\w-]+)"\],$/gm)].map((m) => m[1])
    );
    expect(keys.length).toBeGreaterThan(10);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
