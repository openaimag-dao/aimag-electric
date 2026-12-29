import { readdirSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const queryRaw = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({ prisma: { $queryRaw: queryRaw } }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn() } }));

type Cached = typeof import("./cached").cached;
let cached: Cached;

/** Lets the version check before the load finish. */
const tick = () => new Promise((r) => setTimeout(r, 5));

const CONTEXT = Symbol.for("@vercel/request-context");
const holder = globalThis as unknown as Record<symbol, unknown>;

describe("cached", () => {
  beforeEach(async () => {
    vi.resetModules();
    // Runs the loader directly, as a background refresh does.
    vi.doMock("next/cache", () => ({ unstable_cache: (load: unknown) => load }));
    queryRaw.mockReset().mockResolvedValue([{ version: "1-1-0" }]);
    ({ cached } = await import("./cached"));
  });

  afterEach(() => {
    delete holder[CONTEXT];
    vi.useRealTimers();
  });

  it("Vercel ждёт конца обновления, а не только ответа", async () => {
    const waits: Promise<unknown>[] = [];
    holder[CONTEXT] = { get: () => ({ waitUntil: (p: Promise<unknown>) => waits.push(p) }) };
    let finish = (_: string) => {};
    const load = cached(() => new Promise<string>((r) => (finish = r)), ["k"], {});
    const result = load();
    await tick();
    expect(waits).toHaveLength(2); // the version, then the data
    let over = false;
    void waits[1].then(() => (over = true));
    await new Promise((r) => setTimeout(r, 20));
    expect(over).toBe(false);
    finish("готово");
    expect(await result).toBe("готово");
    await waits[1];
    expect(over).toBe(true);
  });

  it("ошибка доходит до вызывающего и не роняет ожидание", async () => {
    const waits: Promise<unknown>[] = [];
    holder[CONTEXT] = { get: () => ({ waitUntil: (p: Promise<unknown>) => waits.push(p) }) };
    const load = cached(() => Promise.reject(new Error("нет базы")), ["k"], {});
    await expect(load()).rejects.toThrow("нет базы");
    await expect(waits[1]).resolves.toBeUndefined();
  });

  it("вне Vercel работает как обычно", async () => {
    expect(await cached(async (n: number) => n + 1, ["k"], {})(1)).toBe(2);
  });

  /** A cache that keeps values by key, like the real one. */
  async function withStore(): Promise<Cached> {
    const values = new Map<string, unknown>();
    vi.resetModules();
    vi.doMock("next/cache", () => ({
      unstable_cache:
        (load: (...a: unknown[]) => Promise<unknown>, key: string[]) =>
        async (...args: unknown[]) => {
          const k = JSON.stringify([key, args]);
          // The version is asked again each time here: its 10 minutes are over.
          if (key[0] === "catalog-version-v1") return load(...args);
          if (!values.has(k)) values.set(k, await load(...args));
          return values.get(k);
        },
    }));
    return (await import("./cached")).cached;
  }

  it("пока каталог не менялся, база не читается; после изменения — один раз", async () => {
    const cachedStore = await withStore();
    vi.useFakeTimers({ toFake: ["Date"] });
    const load = vi.fn(async (slug: string) => slug);
    const read = cachedStore(load, ["k"], {});
    await read("a");
    vi.setSystemTime(Date.now() + 5 * 3600_000);
    await read("a");
    expect(load).toHaveBeenCalledTimes(1);
    queryRaw.mockResolvedValue([{ version: "2-1-0" }]);
    vi.setSystemTime(Date.now() + 3600_000);
    await read("a");
    await read("a");
    expect(load).toHaveBeenCalledTimes(2);
    expect(load).toHaveBeenLastCalledWith("a");
  });

  it("версию не удалось узнать — данные обновляются каждые 10 минут", async () => {
    const cachedStore = await withStore();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-30T00:00:00Z"));
    queryRaw.mockRejectedValue(new Error("нет прав"));
    const load = vi.fn(async () => 1);
    const read = cachedStore(load, ["k"], {});
    await read();
    vi.setSystemTime(new Date("2026-12-30T00:09:00Z"));
    await read();
    expect(load).toHaveBeenCalledTimes(1);
    vi.setSystemTime(new Date("2026-12-30T00:11:00Z"));
    await read();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("одновременные запросы загружают данные один раз, после ошибки — заново", async () => {
    const load = vi.fn(async (n: number) => {
      await tick();
      if (load.mock.calls.length === 1) throw new Error("сбой");
      return n;
    });
    const read = cached(load, ["k"], {});
    const failed = await Promise.allSettled([read(1), read(1), read(1)]);
    expect(failed.every((r) => r.status === "rejected")).toBe(true);
    expect(load).toHaveBeenCalledTimes(1);
    expect(await Promise.all([read(1), read(1), read(2)])).toEqual([1, 1, 2]);
    expect(load).toHaveBeenCalledTimes(3);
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
