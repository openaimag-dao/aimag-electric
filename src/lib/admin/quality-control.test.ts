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
