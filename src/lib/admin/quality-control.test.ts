import { describe, expect, it } from "vitest";

import { checkProduct } from "@/lib/catalog-quality-rules";
import {
  catalogCheck,
  ciCheck,
  databaseCheck,
  importCheck,
  NOT_MEASURED,
  orderCheck,
  pullRequestLink,
  responseCheck,
  scheduledCheck,
  securityCheck,
  uptimeCheck,
  webVitalsCheck,
  type UptimeMonitor,
  type WorkflowRun,
} from "./quality-control";

const now = new Date("2026-12-30T12:00:00Z");
const run = (hoursAgo: number, conclusion = "success"): WorkflowRun => ({
  id: 1,
  conclusion,
  finishedAt: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(),
  url: "https://github.com/x/y/actions/runs/1",
  sha: "abc",
  title: "Fix the cart (#304)",
});
const meta = { id: "backup", title: "Копия", source: "GitHub", owner: "Владелец" } as const;

describe("scheduledCheck", () => {
  const check = (runs: WorkflowRun[] | null) => scheduledCheck(meta, runs, 36, now);

  it("is not checked without an answer or without runs", () => {
    expect(check(null)).toMatchObject({ status: "unknown", checkedAt: null });
    expect(check([])).toMatchObject({ status: "unknown", value: ["Запусков ещё не было"] });
  });
  it("trusts a recent success only", () => {
    expect(check([run(5)]).status).toBe("ok");
    expect(check([run(40)]).status).toBe("warn");
    expect(check([run(5, "failure"), run(29)]).status).toBe("fail");
    expect(check([run(5, "cancelled")]).status).toBe("fail");
  });
  it("counts earlier failures", () => {
    expect(check([run(5), run(29, "failure")]).value[1]).toBe("Последние 2 запуска: 1 сбой");
  });
});

describe("uptimeCheck", () => {
  const monitor = (over: Partial<UptimeMonitor> = {}): UptimeMonitor => ({
    name: "Каталог",
    state: 2,
    lastAnswerAt: "2026-12-30T11:56:00.000Z",
    createdAt: "2026-10-01T00:00:00.000Z",
    ratio: 99.987,
    outages: [],
    ...over,
  });

  it("is in order only with a fresh answer", () => {
    expect(uptimeCheck([monitor()], now)).toMatchObject({
      status: "ok",
      value: ["Каталог: работает, 99,99% времени за 30 дней", "Сбоев не было"],
      checkedAt: "2026-12-30T11:56:00.000Z",
    });
    expect(uptimeCheck([monitor({ lastAnswerAt: "2026-12-30T10:00:00.000Z" })], now).status).toBe(
      "warn"
    );
  });
  it("is not checked without an answer, monitors or a first check", () => {
    expect(uptimeCheck(null, now)).toMatchObject({ status: "unknown", checkedAt: null });
    expect(uptimeCheck([], now).status).toBe("unknown");
    expect(uptimeCheck([monitor({ state: 1, lastAnswerAt: null })], now).status).toBe("unknown");
  });
  it("fails when one page is down and warns when a monitor is paused", () => {
    expect(uptimeCheck([monitor(), monitor({ state: 9 })], now).status).toBe("fail");
    expect(uptimeCheck([monitor(), monitor({ state: 0 })], now).status).toBe("warn");
  });
  it("tells the last outage and since when a new monitor watches", () => {
    const { value } = uptimeCheck(
      [
        monitor({
          createdAt: "2026-12-28T06:00:00.000Z",
          outages: [{ startedAt: "2026-12-29T06:00:00.000Z", minutes: 5, code: "403" }],
        }),
      ],
      now
    );
    expect(value[0]).toContain("с 28 декабря");
    expect(value[1]).toBe("Сбоев: 1. Последний 29 декабря, Каталог, 5 минут, код 403");
  });
});

describe("webVitalsCheck", () => {
  const row = (bucket: number, over = {}) => ({
    page: "product",
    device: "phone",
    metric: "LCP",
    bucket,
    count: 60,
    ...over,
  });
  const check = (rows: ReturnType<typeof row>[], lastDay: string | null = "2026-12-30") =>
    webVitalsCheck({ rows, lastDay }, 28, now);

  it("does not judge without visits or with a few", () => {
    expect(webVitalsCheck(null, 28, now).status).toBe("unknown");
    expect(check([], null)).toMatchObject({ status: "unknown", value: ["Замеров ещё нет"] });
    expect(check([row(5000, { count: 49 })])).toMatchObject({
      status: "unknown",
      value: [
        "Телефоны, 49 визитов: мало данных для вывода",
        "Компьютеры, 0 визитов: мало данных для вывода",
      ],
    });
  });
  it("is in order within Google's limits and names slow pages", () => {
    expect(check([row(1000)]).status).toBe("ok");
    const slow = check([row(3000), row(1000, { page: "home" })]);
    expect(slow.status).toBe("warn");
    expect(slow.value.at(-1)).toBe("Медленно на телефоне: Карточка товара 3,4 с");
  });
  it("warns when measurements have stopped", () => {
    expect(check([row(1000)], "2026-12-20").status).toBe("warn");
  });
});

describe("ciCheck", () => {
  const names = { quality: "Код", e2e: "Сценарии" };
  const check = (quality: string | null, e2e: string | null, deployed?: string) =>
    ciCheck(
      { id: "tests", title: "Тесты" },
      names,
      {
        run: run(1),
        jobs: [
          { name: "quality", conclusion: quality },
          { name: "e2e", conclusion: e2e },
        ],
        repo: "x/y",
      },
      deployed
    );

  it("needs every job to pass", () => {
    expect(check("success", "success", "abc").status).toBe("ok");
    expect(check("success", "failure", "abc").status).toBe("fail");
    expect(check("success", "skipped", "abc").status).toBe("unknown");
  });
  it("says when another version is on the site", () => {
    expect(check("success", "success", "def").status).toBe("warn");
  });
  it("links the run and its pull request", () => {
    expect(check("success", "success").links[1]).toEqual({
      label: "PR 304",
      href: "https://github.com/x/y/pull/304",
    });
    expect(pullRequestLink("No number here", "x/y")).toEqual([]);
  });
});

describe("rows about the site", () => {
  const facts = {
    published: 10,
    noImage: 0,
    noPrice: 3,
    noSpecs: 0,
    noDescription: 5,
    openFlags: 0,
    contradictions: [],
  };

  it("nothing to check is not the same as in order", () => {
    const orders = { total: 0, empty: 0, stuck: 0, late: 0 };
    expect(orderCheck(orders, now).status).toBe("unknown");
    expect(orderCheck({ ...orders, total: 2 }, now).status).toBe("ok");
    expect(orderCheck({ ...orders, total: 2, late: 1 }, now).status).toBe("warn");
    const imports = { runs: 0, failedRows: 0, interrupted: 0, lastAt: null };
    expect(importCheck(imports).status).toBe("unknown");
    expect(importCheck({ ...imports, runs: 1, failedRows: 2 }).status).toBe("warn");
  });
  it("a failed measurement is never in order", () => {
    expect(databaseCheck(null, now).status).toBe("fail");
    expect(catalogCheck(null, now).status).toBe("unknown");
    expect(responseCheck(null, now).status).toBe("unknown");
    expect(responseCheck([{ label: "Главная", ms: null }], now).status).toBe("fail");
    const health = {
      turnstile: "on",
      sharedRateLimit: true,
      journalTables: true,
      pricingTables: true,
    } as const;
    expect(securityCheck(health, 0, now).status).toBe("ok");
    expect(securityCheck(health, null, now).status).toBe("warn");
    expect(NOT_MEASURED.every((c) => c.status === "unknown" && c.checkedAt === null)).toBe(true);
  });
  it("shows what contradicts the name", () => {
    expect(catalogCheck(facts, now).status).toBe("ok");
    const wrong = catalogCheck(
      { ...facts, contradictions: [{ sku: "A-1", message: "В названии 4 жил" }] },
      now
    );
    expect(wrong.status).toBe("warn");
    expect(wrong.value).toContain("A-1: В названии 4 жил");
  });
});

describe("cores and section rules", () => {
  const cable = (title: string, cores: number, crossSection: number) =>
    checkProduct({
      sku: "1",
      title,
      categorySlug: "kabel-provod",
      brand: "",
      cores,
      crossSection,
    }).map((i) => i.rule);

  it("counts the smaller core of a 3+1 cable", () => {
    expect(cable("Кабель АВБбШв 3х35+1х16", 4, 35)).toEqual([]);
    expect(cable("Кабель АВБбШв 3х35+1х16", 3, 35)).toEqual(["title-cores"]);
    expect(cable("Кабель ВВГ 3х2,5", 3, 25)).toEqual(["title-section"]);
  });
});
