import "server-only";

import { Prisma } from "@prisma/client";

import { BRAND_DIRECTORY } from "@/config/brand-directory";
import { siteConfig } from "@/config/site";
import { qualityWhere } from "@/lib/admin/product-quality";
import {
  catalogCheck,
  ciCheck,
  databaseCheck,
  importCheck,
  NOT_MEASURED,
  notifyCheck,
  orderCheck,
  responseCheck,
  scheduledCheck,
  securityCheck,
  uptimeCheck,
  webVitalsCheck,
  type CatalogFacts,
  type ImportFacts,
  type OrderFacts,
  type PageTiming,
  type QualityCheck,
  type UptimeMonitor,
  type WorkflowJob,
  type WorkflowRun,
} from "@/lib/admin/quality-control";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { cached } from "@/lib/cached";
import { checkProduct } from "@/lib/catalog-quality-rules";
import { logger } from "@/lib/logger";
import { notifyHealth } from "@/lib/notify/health";
import { prisma } from "@/lib/prisma";
import { securityHealth } from "@/lib/security/config-health";
import { sharedRateLimitReady } from "@/lib/security/shared-rate-limit";
import { importService } from "@/server/services/import-service";
import { pricingTablesReady } from "@/server/services/price-history";
import { VITALS_DAYS, webVitalsService } from "@/server/services/web-vitals-service";

const REPO = "openaimag-dao/aimag-electric";
const BACKUP_REPO = "openaimag-dao/aimag-backups";
const DAY = 24 * 3_600_000;

/** A failed measurement is "not checked", not a broken page. */
async function attempt<T>(name: string, load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (e) {
    logger.warn("quality.check_failed", { name, error: String(e) });
    return null;
  }
}

/* ---------- GitHub ---------- */

/**
 * Anonymous GitHub answers 60 requests an hour per address, free UptimeRobot
 * 10 a minute: reuse an answer for a while.
 */
const MEMO_MS = 5 * 60_000;
const memo = new Map<string, { until: number; data: Promise<unknown> }>();

function remembered<T>(key: string, load: () => Promise<T>): Promise<T> {
  const known = memo.get(key);
  if (known && known.until > Date.now()) return known.data as Promise<T>;
  const data = load();
  memo.set(key, { until: Date.now() + MEMO_MS, data });
  data.catch(() => memo.delete(key));
  return data;
}

function github<T>(path: string, token?: string): Promise<T> {
  return remembered(path, async () => {
    const res = await fetch(`https://api.github.com/repos/${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    return (await res.json()) as T;
  });
}

interface RunsAnswer {
  workflow_runs: {
    id: number;
    conclusion: string | null;
    updated_at: string;
    html_url: string;
    head_sha: string;
    display_title: string;
  }[];
}

async function runs(repo: string, workflow: string, query: string, token?: string) {
  const answer = await github<RunsAnswer>(
    `${repo}/actions/workflows/${workflow}/runs?status=completed&${query}`,
    token
  );
  return answer.workflow_runs.map((r): WorkflowRun => ({
    id: r.id,
    conclusion: r.conclusion,
    finishedAt: r.updated_at,
    url: r.html_url,
    sha: r.head_sha,
    title: r.display_title,
  }));
}

async function lastCi() {
  // Only pushes: a pull request from someone's fork may also call its branch "main".
  const [run] = await runs(REPO, "ci.yml", "branch=main&event=push&per_page=1");
  if (!run) return null;
  const { jobs } = await github<{ jobs: WorkflowJob[] }>(`${REPO}/actions/runs/${run.id}/jobs`);
  return { run, jobs, repo: REPO };
}

/* ---------- Database ---------- */

async function databaseFacts() {
  const startedAt = Date.now();
  await prisma.$queryRaw`SELECT 1`;
  const ms = Date.now() - startedAt;
  const [row] = await prisma.$queryRaw<{ bytes: bigint; version: string }[]>`
    SELECT pg_database_size(current_database()) AS bytes,
           current_setting('server_version') AS version`;
  return { ms, bytes: Number(row.bytes), version: row.version.split(" ")[0] };
}

/** Read again only after the catalog has changed: this is the one heavier query here. */
const contradictions = cached(
  async (): Promise<CatalogFacts["contradictions"]> => {
    const keys = ["material", "cores", "crossSection", "voltage"];
    const [cables, brands] = await Promise.all([
      prisma.product.findMany({
        where: {
          published: true,
          category: { slug: "kabel-provod" },
          values: { some: { attribute: { key: { in: keys } } } },
        },
        orderBy: { sku: "asc" },
        select: {
          sku: true,
          title: true,
          values: {
            where: { attribute: { key: { in: keys } } },
            select: { valueString: true, valueNumber: true, attribute: { select: { key: true } } },
          },
        },
      }),
      prisma.brand.findMany({
        where: { products: { some: { published: true } } },
        select: { name: true },
      }),
    ]);
    const directory = new Set(BRAND_DIRECTORY);
    return [
      ...cables.flatMap((p) => {
        const attr = (key: string) => p.values.find((v) => v.attribute.key === key);
        return checkProduct({
          sku: p.sku,
          title: p.title,
          categorySlug: "kabel-provod",
          brand: "",
          material: attr("material")?.valueString ?? null,
          cores: attr("cores")?.valueNumber ?? null,
          crossSection: attr("crossSection")?.valueNumber ?? null,
          voltage: attr("voltage")?.valueNumber ?? null,
        }).map((i) => ({ sku: p.sku, message: i.message }));
      }),
      ...brands.flatMap((b) =>
        checkProduct({ sku: "", title: "", categorySlug: "", brand: b.name }, directory).map(
          (i) => ({ sku: "Бренд", message: i.message })
        )
      ),
    ];
  },
  ["quality-contradictions-v1"],
  { tags: [CACHE_TAGS.products, CACHE_TAGS.brands] }
);

async function catalogFacts(): Promise<CatalogFacts> {
  const lacking = (filter: Parameters<typeof qualityWhere>[0]) =>
    prisma.product.count({ where: { published: true, ...qualityWhere(filter) } });
  const [published, noImage, noPrice, noSpecs, noDescription, openFlags, wrong] = await Promise.all(
    [
      prisma.product.count({ where: { published: true } }),
      lacking("no-image"),
      lacking("no-price"),
      lacking("no-specs"),
      lacking("no-description"),
      prisma.productReviewFlag.count({ where: { resolvedAt: null } }),
      contradictions(),
    ]
  );
  return {
    published,
    noImage,
    noPrice,
    noSpecs,
    noDescription,
    openFlags,
    contradictions: wrong,
  };
}

async function importFacts(now: Date): Promise<ImportFacts> {
  const recent = { createdAt: { gte: new Date(now.getTime() - 30 * DAY) } };
  const [all, interrupted] = await Promise.all([
    prisma.importRun.aggregate({
      where: recent,
      _count: true,
      _sum: { failed: true },
      _max: { createdAt: true },
    }),
    prisma.importRun.count({
      where: {
        status: "RUNNING",
        createdAt: { ...recent.createdAt, lt: new Date(now.getTime() - 3_600_000) },
      },
    }),
  ]);
  return {
    runs: all._count,
    failedRows: all._sum.failed ?? 0,
    interrupted,
    lastAt: all._max.createdAt?.toISOString() ?? null,
  };
}

async function orderFacts(now: Date): Promise<OrderFacts> {
  const [total, empty, stuck, late] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { status: { not: "CANCELLED" }, items: { none: {} } } }),
    prisma.order.count({
      where: { status: "NEW", createdAt: { lt: new Date(now.getTime() - 2 * DAY) } },
    }),
    prisma.order.count({
      where: {
        status: { notIn: ["DELIVERED", "CANCELLED"] },
        // A delivery promised for today is not late yet.
        estimatedDelivery: { lt: new Date(now.getTime() - DAY) },
      },
    }),
  ]);
  return { total, empty, stuck, late };
}

/** A null result means the journal could not be read: the number must not become 0. */
const failedLogins = (now: Date) =>
  prisma.auditLog.count({
    where: {
      action: "LOGIN",
      createdAt: { gte: new Date(now.getTime() - DAY) },
      meta: { path: ["result"], equals: "failed" } satisfies Prisma.JsonFilter,
    },
  });

/* ---------- UptimeRobot ---------- */

interface MonitorsAnswer {
  stat: string;
  /** Minutes the account is ahead of UTC, "+300". */
  timezone?: string;
  monitors?: {
    friendly_name: string;
    url: string;
    status: number;
    create_datetime: number;
    custom_uptime_ratio?: string;
    /** type 1 = down */
    logs?: {
      type: number;
      datetime: number;
      duration: number;
      reason?: { code?: string | number };
    }[];
    response_times?: { datetime: number }[];
  }[];
}

const isoTime = (seconds: number) => new Date(seconds * 1000).toISOString();

async function uptimeMonitors(key: string): Promise<UptimeMonitor[]> {
  const answer = await remembered("uptimerobot", async () => {
    const res = await fetch("https://api.uptimerobot.com/v2/getMonitors", {
      method: "POST",
      body: new URLSearchParams({
        api_key: key,
        format: "json",
        custom_uptime_ratios: "30",
        logs: "1",
        logs_limit: "50",
        response_times: "1",
        response_times_limit: "1",
        timezone: "1",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const data = res.ok ? ((await res.json()) as MonitorsAnswer) : null;
    // The status only: the answer to a wrong key may repeat it.
    if (data?.stat !== "ok") throw new Error(`UptimeRobot answered ${res.status}`);
    return data;
  });
  const site = new URL(siteConfig.url).hostname.replace(/^www\./, "");
  const monthAgo = new Date(Date.now() - 30 * DAY).toISOString();
  // Creation and log times come in the account's time zone, answers in UTC.
  const ahead = (Number(answer.timezone) || 0) * 60;
  return (answer.monitors ?? [])
    .filter((m) => URL.parse(m.url)?.hostname.replace(/^www\./, "") === site)
    .map((m) => {
      const ratio = Number.parseFloat(m.custom_uptime_ratio ?? "");
      const answeredAt = m.response_times?.[0]?.datetime;
      return {
        name: m.friendly_name,
        state: m.status,
        createdAt: isoTime(m.create_datetime - ahead),
        lastAnswerAt: answeredAt ? isoTime(answeredAt) : null,
        ratio: Number.isFinite(ratio) ? ratio : null,
        outages: (m.logs ?? [])
          .filter((log) => log.type === 1 && isoTime(log.datetime - ahead) >= monthAgo)
          .map((log) => ({
            startedAt: isoTime(log.datetime - ahead),
            minutes: Math.max(1, Math.round(log.duration / 60)),
            code: log.reason?.code ? String(log.reason.code) : null,
          })),
      };
    });
}

/* ---------- The site ---------- */

async function pageTimings(): Promise<PageTiming[]> {
  const pages = { Главная: "/", Каталог: "/catalog" };
  return Promise.all(
    Object.entries(pages).map(async ([label, path]) => {
      const startedAt = Date.now();
      try {
        const res = await fetch(siteConfig.url + path, {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        await res.arrayBuffer();
        return { label, ms: res.ok ? Date.now() - startedAt : null };
      } catch {
        return { label, ms: null };
      }
    })
  );
}

export async function qualityChecks(): Promise<QualityCheck[]> {
  const now = new Date();
  // Outside Vercel (a developer's computer, CI) the live site is somebody else's.
  const live = Boolean(process.env.VERCEL);
  const outside = <T>(name: string, load: () => Promise<T>) =>
    live ? attempt(name, load) : Promise.resolve(null);
  const backupToken = process.env.BACKUP_STATUS_TOKEN;
  const uptimeKey = process.env.UPTIMEROBOT_API_KEY;
  // Alone and first, or it would measure the queue of the queries below.
  const database = await attempt("database", databaseFacts);
  const [
    ci,
    uptimeRuns,
    monitors,
    indexnow,
    backups,
    pages,
    catalog,
    imports,
    orders,
    logins,
    vitals,
    health,
  ] = await Promise.all([
    outside("ci", lastCi),
    uptimeKey ? null : outside("uptime", () => runs(REPO, "uptime.yml", "per_page=20")),
    uptimeKey ? outside("uptimerobot", () => uptimeMonitors(uptimeKey)) : null,
    outside("indexnow", () => runs(REPO, "indexnow.yml", "per_page=20")),
    backupToken
      ? outside("backup", () => runs(BACKUP_REPO, "backup.yml", "per_page=20", backupToken))
      : null,
    outside("pages", pageTimings),
    attempt("catalog", catalogFacts),
    attempt("import", () => importFacts(now)),
    attempt("orders", () => orderFacts(now)),
    attempt("logins", () => failedLogins(now)),
    attempt("web-vitals", webVitalsService.lastWeeks),
    Promise.all([sharedRateLimitReady(), importService.tablesReady(), pricingTablesReady()]),
  ]);

  const deployed = process.env.VERCEL_GIT_COMMIT_SHA;
  const [oneC] = NOT_MEASURED;
  return [
    securityCheck(securityHealth(process.env, ...health), logins, now),
    ciCheck(
      { id: "tests", title: "Тесты" },
      { quality: "Код и модульные тесты", e2e: "Сценарии в браузере" },
      ci,
      deployed
    ),
    ciCheck({ id: "build", title: "Сборка" }, { build: "Сборка сайта" }, ci, deployed),
    databaseCheck(database, now),
    scheduledCheck(
      {
        id: "backup",
        title: "Резервная копия базы",
        source: "GitHub Actions, aimag-backups",
        owner: "Владелец",
      },
      backups,
      36,
      now,
      backupToken
        ? "GitHub не ответил или не принял ключ"
        : "Сайту не дан ключ для чтения aimag-backups"
    ),
    uptimeKey
      ? uptimeCheck(monitors, now)
      : scheduledCheck(
          {
            id: "uptime",
            title: "Доступность сайта",
            source: "GitHub Actions, проверка снаружи",
            owner: "Разработчик",
          },
          uptimeRuns,
          2,
          now
        ),
    responseCheck(pages, now),
    webVitalsCheck(vitals, VITALS_DAYS, now),
    catalogCheck(catalog, now),
    importCheck(imports),
    orderCheck(orders, now),
    notifyCheck(notifyHealth(process.env), now),
    scheduledCheck(
      {
        id: "sync",
        title: "Синхронизация с поисковиками",
        source: "GitHub Actions, IndexNow",
        owner: "Разработчик",
      },
      indexnow,
      48,
      now
    ),
    oneC,
  ];
}
