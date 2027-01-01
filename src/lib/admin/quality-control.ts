import { securityWarnings, type SecurityHealth } from "@/lib/security/config-health";
import { PAGE_GROUPS, summarize, VITALS, type Vital, type VitalCount } from "@/lib/web-vitals";
import { notifyAtRisk, type NotifyHealth } from "@/lib/notify/health";

/**
 * AIMAG QUALITY CONTROL: turns measured facts into rows of /admin/quality.
 * Pure. Whatever was not measured is "unknown", never "ok".
 */
export type CheckStatus = "ok" | "warn" | "fail" | "unknown";

export const CHECK_STATUS_LABELS: Record<CheckStatus, string> = {
  ok: "В порядке",
  warn: "Внимание",
  fail: "Сбой",
  unknown: "Не проверено",
};

export interface CheckLink {
  label: string;
  href: string;
}

export interface QualityCheck {
  id: string;
  title: string;
  status: CheckStatus;
  /** The fact itself, one line per item. */
  value: string[];
  /** ISO time of the measurement; null = never measured. */
  checkedAt: string | null;
  source: string;
  owner: "Разработчик" | "Владелец" | "Менеджер каталога" | "Менеджер продаж";
  links: CheckLink[];
}

const HOUR = 3_600_000;
const hoursBetween = (from: string, to: Date) => (to.getTime() - Date.parse(from)) / HOUR;

/** "1 запуск", "3 запуска", "8 запусков". */
export function count(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  const word =
    mod10 === 1 && mod100 !== 11
      ? one
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? few
        : many;
  return `${n.toLocaleString("ru-RU")} ${word}`;
}

function ago(from: string, now: Date): string {
  const hours = Math.floor(hoursBetween(from, now));
  if (hours < 1) return "меньше часа назад";
  return hours < 48
    ? `${count(hours, "час", "часа", "часов")} назад`
    : `${count(Math.floor(hours / 24), "день", "дня", "дней")} назад`;
}

/* ---------- GitHub Actions ---------- */

export interface WorkflowRun {
  id: number;
  conclusion: string | null;
  finishedAt: string;
  url: string;
  sha: string;
  /** First line of the commit message. */
  title: string;
}

export interface WorkflowJob {
  name: string;
  conclusion: string | null;
}

/** "Fix the cart (#304)" → the pull request it came from. */
export function pullRequestLink(title: string, repo: string): CheckLink[] {
  const number = /\(#(\d+)\)\s*$/.exec(title)?.[1];
  return number
    ? [{ label: `PR ${number}`, href: `https://github.com/${repo}/pull/${number}` }]
    : [];
}

export function ciCheck(
  meta: Pick<QualityCheck, "id" | "title">,
  /** Which jobs of ci.yml, with their names for people. */
  jobNames: Record<string, string>,
  data: { run: WorkflowRun; jobs: WorkflowJob[]; repo: string } | null,
  deployedSha: string | undefined
): QualityCheck {
  const base = { ...meta, source: "GitHub Actions, CI", owner: "Разработчик" as const };
  if (!data) {
    return {
      ...base,
      status: "unknown",
      value: ["GitHub не ответил"],
      checkedAt: null,
      links: [],
    };
  }
  const { run, jobs, repo } = data;
  const links = [{ label: "Запуск", href: run.url }, ...pullRequestLink(run.title, repo)];
  const wanted = Object.entries(jobNames).map(([name, label]) => ({
    label,
    conclusion: jobs.find((j) => j.name === name)?.conclusion ?? null,
  }));
  const value = wanted.map(
    ({ label, conclusion }) =>
      `${label}: ${conclusion === "success" ? "пройдено" : conclusion === "failure" ? "ошибка" : "не выполнялось"}`
  );
  const sameVersion = !deployedSha || deployedSha === run.sha;
  if (!sameVersion) value.push("Проверена не та версия, что сейчас на сайте");
  const status: CheckStatus = wanted.some((j) => j.conclusion === "failure")
    ? "fail"
    : wanted.some((j) => j.conclusion !== "success")
      ? "unknown"
      : sameVersion
        ? "ok"
        : "warn";
  return { ...base, status, value, checkedAt: run.finishedAt, links };
}

/**
 * A job that must run by itself. Old success is not success: a schedule that
 * stopped sends no error, so the age decides too.
 */
export function scheduledCheck(
  meta: Pick<QualityCheck, "id" | "title" | "source" | "owner">,
  runs: WorkflowRun[] | null,
  maxAgeHours: number,
  now: Date,
  missing = "GitHub не ответил"
): QualityCheck {
  const last = runs?.[0];
  if (!last) {
    return {
      ...meta,
      status: "unknown",
      value: [runs ? "Запусков ещё не было" : missing],
      checkedAt: null,
      links: [],
    };
  }
  const failed = runs.filter((r) => r.conclusion !== "success").length;
  const late = hoursBetween(last.finishedAt, now) > maxAgeHours;
  const value = [
    `${last.conclusion === "success" ? "Успешно" : "Сбой"}, ${ago(last.finishedAt, now)}`,
    `Последние ${count(runs.length, "запуск", "запуска", "запусков")}: ${failed === 0 ? "без сбоев" : count(failed, "сбой", "сбоя", "сбоев")}`,
  ];
  if (late)
    value.push(
      `Должно выполняться не реже чем раз в ${count(maxAgeHours, "час", "часа", "часов")}`
    );
  return {
    ...meta,
    status: last.conclusion !== "success" ? "fail" : late ? "warn" : "ok",
    value,
    checkedAt: last.finishedAt,
    links: [{ label: "Запуск", href: last.url }],
  };
}

/* ---------- UptimeRobot ---------- */

export interface UptimeMonitor {
  name: string;
  /** 0 paused, 1 not checked yet, 2 up, 8 seems down, 9 down. */
  state: number;
  /** ISO time of the last answer; null = no answer recorded yet. */
  lastAnswerAt: string | null;
  createdAt: string;
  /** Percent over 30 days, or since the monitor was created. */
  ratio: number | null;
  /** Outages of the last 30 days, newest first. */
  outages: { startedAt: string; minutes: number; code: string | null }[];
}

const MONITOR_STATE: Record<number, string> = {
  0: "проверка остановлена",
  1: "ещё не проверялся",
  2: "работает",
  8: "похоже, не отвечает",
  9: "не отвечает",
};
/** Every 5 minutes; half an hour of silence means that nobody checks. */
const MONITOR_SILENCE_HOURS = 0.5;

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("ru-RU", {
    timeZone: "Asia/Almaty",
    day: "numeric",
    month: "long",
  });

export function uptimeCheck(monitors: UptimeMonitor[] | null, now: Date): QualityCheck {
  const base = {
    id: "uptime",
    title: "Доступность сайта",
    source: "UptimeRobot, проверка снаружи каждые 5 минут",
    owner: "Разработчик" as const,
    links: [{ label: "UptimeRobot", href: "https://dashboard.uptimerobot.com/monitors" }],
  };
  if (!monitors || monitors.length === 0) {
    return {
      ...base,
      status: "unknown",
      value: [
        monitors ? "В UptimeRobot нет проверок сайта" : "UptimeRobot не ответил или не принял ключ",
      ],
      checkedAt: null,
    };
  }
  const silent = (m: UptimeMonitor) =>
    !m.lastAnswerAt || hoursBetween(m.lastAnswerAt, now) > MONITOR_SILENCE_HOURS;
  const down = monitors.some((m) => m.state === 8 || m.state === 9);
  const unproven = monitors.filter((m) => m.state === 2 && silent(m));
  const outages = monitors
    .flatMap((m) => m.outages.map((outage) => ({ ...outage, name: m.name })))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const [last] = outages;

  const value = monitors.map((m) => {
    const month = hoursBetween(m.createdAt, now) >= 30 * 24;
    const share =
      m.ratio === null
        ? ""
        : `, ${m.ratio.toLocaleString("ru-RU", { maximumFractionDigits: 2 })}% времени ${month ? "за 30 дней" : `с ${day(m.createdAt)}`}`;
    return `${m.name}: ${MONITOR_STATE[m.state] ?? "состояние неизвестно"}${share}`;
  });
  value.push(
    last
      ? `Сбоев: ${outages.length}. Последний ${day(last.startedAt)}, ${last.name}, ${count(last.minutes, "минута", "минуты", "минут")}${last.code ? `, код ${last.code}` : ""}`
      : "Сбоев не было"
  );
  if (!down && unproven.length > 0)
    value.push(`Нет свежих ответов: ${unproven.map((m) => m.name).join(", ")}`);

  const answers = monitors.flatMap((m) => m.lastAnswerAt ?? []).sort();
  return {
    ...base,
    status: down
      ? "fail"
      : answers.length === 0
        ? "unknown"
        : unproven.length > 0 || monitors.some((m) => m.state !== 2)
          ? "warn"
          : "ok",
    value,
    checkedAt: answers.at(-1) ?? null,
  };
}

/* ---------- The site itself ---------- */

export function securityCheck(
  health: SecurityHealth,
  /** null = the journal could not be read. */
  failedLogins: number | null,
  now: Date
): QualityCheck {
  const warnings = securityWarnings(health);
  return {
    id: "security",
    title: "Безопасность",
    status: warnings.length > 0 || failedLogins === null || failedLogins >= 20 ? "warn" : "ok",
    value: [
      ...(warnings.length > 0 ? warnings : ["Все настройки защиты включены"]),
      `Неудачных входов за сутки: ${failedLogins ?? "не удалось посчитать"}`,
    ],
    checkedAt: now.toISOString(),
    source: "Настройки сайта и журнал действий",
    owner: "Владелец",
    links: [{ label: "Журнал", href: "/admin/audit-log" }],
  };
}

export function notifyCheck(health: NotifyHealth, now: Date): QualityCheck {
  const email = !health.email
    ? "не настроена"
    : health.emailSandboxSender
      ? "только на адрес владельца аккаунта Resend"
      : "настроена";
  return {
    id: "notify",
    title: "Уведомления о заявках",
    // Settings are seen here, a delivered message is not: at best "configured".
    status: notifyAtRisk(health) ? "warn" : "ok",
    value: [
      `Telegram: ${health.telegram ? "настроен" : "не настроен"}`,
      `Почта: ${email}`,
      "Проверены только настройки, не доставка",
    ],
    checkedAt: now.toISOString(),
    source: "Настройки сайта",
    owner: "Владелец",
    links: [],
  };
}

export function databaseCheck(
  data: { ms: number; bytes: number; version: string } | null,
  now: Date
): QualityCheck {
  return {
    id: "database",
    title: "База данных",
    status: !data ? "fail" : data.ms > 1000 ? "warn" : "ok",
    value: data
      ? [
          `Ответ за ${data.ms} мс`,
          `Размер ${Math.round(data.bytes / 1024 / 1024)} МБ`,
          `PostgreSQL ${data.version}`,
        ]
      : ["База не ответила"],
    checkedAt: now.toISOString(),
    source: "Запрос к рабочей базе",
    owner: "Разработчик",
    links: [],
  };
}

export interface CatalogFacts {
  published: number;
  noImage: number;
  noPrice: number;
  noSpecs: number;
  noDescription: number;
  openFlags: number;
  /** Characteristics that contradict the product's own name. */
  contradictions: { sku: string; message: string }[];
}

export function catalogCheck(f: CatalogFacts | null, now: Date): QualityCheck {
  const base = {
    id: "catalog",
    title: "Каталог",
    source: "Рабочая база, правила качества",
    owner: "Менеджер каталога" as const,
  };
  if (!f)
    return {
      ...base,
      status: "unknown",
      value: ["Не удалось прочитать каталог"],
      checkedAt: null,
      links: [],
    };
  const wrong = f.contradictions.length;
  return {
    ...base,
    status: wrong + f.noImage + f.noSpecs + f.openFlags > 0 ? "warn" : "ok",
    value: [
      `Опубликовано: ${f.published.toLocaleString("ru-RU")}`,
      `Противоречия в характеристиках и брендах: ${wrong}`,
      ...f.contradictions.slice(0, 3).map((c) => `${c.sku}: ${c.message}`),
      `На ручной проверке: ${f.openFlags}`,
      `Без фото: ${f.noImage}, без характеристик: ${f.noSpecs}`,
      `Без цены (показаны «по запросу»): ${f.noPrice.toLocaleString("ru-RU")}`,
      `Без своего описания (текст собирается из характеристик): ${f.noDescription.toLocaleString("ru-RU")}`,
    ],
    checkedAt: now.toISOString(),
    links: [
      { label: "На проверке", href: "/admin/search" },
      { label: "Без фото", href: "/admin/products?quality=no-image" },
      { label: "Без цены", href: "/admin/products?quality=no-price" },
    ],
  };
}

export interface ImportFacts {
  runs: number;
  failedRows: number;
  /** Left unfinished for more than an hour. */
  interrupted: number;
  lastAt: string | null;
}

export function importCheck(f: ImportFacts | null): QualityCheck {
  const base = {
    id: "import",
    title: "Импорт (30 дней)",
    source: "Журнал импорта",
    owner: "Менеджер каталога" as const,
    links: [{ label: "Импорт", href: "/admin/import" }],
  };
  if (!f || f.runs === 0) {
    return {
      ...base,
      status: "unknown",
      value: [f ? "Файлы не загружали, проверять нечего" : "Не удалось прочитать журнал импорта"],
      checkedAt: null,
    };
  }
  return {
    ...base,
    status: f.failedRows + f.interrupted > 0 ? "warn" : "ok",
    value: [
      `Загружено файлов: ${f.runs}`,
      `Строк с ошибкой: ${f.failedRows}`,
      `Прервано: ${f.interrupted}`,
    ],
    checkedAt: f.lastAt,
  };
}

export interface OrderFacts {
  total: number;
  /** Open orders without a single item. */
  empty: number;
  /** Still "new" after two days. */
  stuck: number;
  /** Promised delivery date has passed, not delivered. */
  late: number;
}

export function orderCheck(f: OrderFacts | null, now: Date): QualityCheck {
  const base = {
    id: "orders",
    title: "Заказы",
    source: "Рабочая база",
    owner: "Менеджер продаж" as const,
    links: [{ label: "Заказы", href: "/admin/orders" }],
  };
  if (!f || f.total === 0) {
    return {
      ...base,
      status: "unknown",
      value: [f ? "Заказов ещё нет, проверять нечего" : "Не удалось прочитать заказы"],
      checkedAt: null,
    };
  }
  return {
    ...base,
    status: f.empty + f.stuck + f.late > 0 ? "warn" : "ok",
    value: [
      `Всего: ${f.total}`,
      `Без позиций: ${f.empty}`,
      `Новые больше двух дней: ${f.stuck}`,
      `Просрочена доставка: ${f.late}`,
    ],
    checkedAt: now.toISOString(),
  };
}

export interface PageTiming {
  label: string;
  /** null = no answer or an error page. */
  ms: number | null;
}

export function responseCheck(pages: PageTiming[] | null, now: Date): QualityCheck {
  const base = {
    id: "response",
    title: "Ответ страниц",
    source: "Замер с сервера сайта, без интернета и телефона клиента",
    owner: "Разработчик" as const,
    links: [],
  };
  if (!pages)
    return {
      ...base,
      status: "unknown",
      value: ["Замер работает только на Vercel"],
      checkedAt: null,
    };
  return {
    ...base,
    status: pages.some((p) => p.ms === null)
      ? "fail"
      : pages.some((p) => (p.ms ?? 0) > 1500)
        ? "warn"
        : "ok",
    value: pages.map((p) => `${p.label}: ${p.ms === null ? "нет ответа" : `${p.ms} мс`}`),
    checkedAt: now.toISOString(),
  };
}

/* ---------- Real visits ---------- */

/** Fewer visits say more about one slow phone than about the site. */
const ENOUGH_VISITS = 50;

const seconds = (ms: number) =>
  `${(ms / 1000).toLocaleString("ru-RU", { maximumFractionDigits: 1 })} с`;
const VITAL_TEXT: Record<Vital, (p75: number) => string> = {
  LCP: (v) => `главное на экране за ${seconds(v)}`,
  INP: (v) => `ответ на нажатие ${Math.round(v)} мс`,
  CLS: (v) => `сдвиг ${(v / 1000).toLocaleString("ru-RU", { maximumFractionDigits: 2 })}`,
  TTFB: (v) => `ответ сервера ${seconds(v)}`,
};
const JUDGED = ["LCP", "INP", "CLS"] as const;

export function webVitalsCheck(
  data: { rows: VitalCount[]; lastDay: string | null } | null,
  days: number,
  now: Date
): QualityCheck {
  const base = {
    id: "web-vitals",
    title: "Скорость у посетителей",
    source: `Браузеры посетителей за ${days} дней, три визита из четырёх не медленнее`,
    owner: "Разработчик" as const,
    links: [],
  };
  if (!data || !data.lastDay) {
    return {
      ...base,
      status: "unknown",
      value: [data ? "Замеров ещё нет" : "Не удалось прочитать замеры"],
      checkedAt: null,
    };
  }
  const value: string[] = [];
  let judged = 0;
  let slow = false;
  for (const [device, label] of [
    ["phone", "Телефоны"],
    ["desktop", "Компьютеры"],
  ]) {
    const rows = data.rows.filter((r) => r.device === device);
    const visits = Math.max(0, ...JUDGED.map((m) => summarize(rows, m)?.visits ?? 0));
    const parts = ([...JUDGED, "TTFB"] as const).flatMap((metric) => {
      const sum = summarize(rows, metric);
      if (!sum || sum.visits < ENOUGH_VISITS) return [];
      if (metric !== "TTFB") {
        judged++;
        if (sum.p75 > VITALS[metric].good) slow = true;
      }
      return VITAL_TEXT[metric](sum.p75);
    });
    value.push(
      `${label}, ${count(visits, "визит", "визита", "визитов")}: ${parts.join(", ") || "мало данных для вывода"}`
    );
  }
  const slowPages = Object.entries(PAGE_GROUPS)
    .flatMap(([page, label]) => {
      const sum = summarize(
        data.rows.filter((r) => r.page === page && r.device === "phone"),
        "LCP"
      );
      return sum && sum.visits >= ENOUGH_VISITS && sum.p75 > VITALS.LCP.good
        ? [{ label, p75: sum.p75 }]
        : [];
    })
    .sort((a, b) => b.p75 - a.p75);
  if (slowPages.length > 0)
    value.push(
      `Медленно на телефоне: ${slowPages.map((p) => `${p.label} ${seconds(p.p75)}`).join(", ")}`
    );
  const stopped = hoursBetween(data.lastDay, now) > 4 * 24;
  if (stopped) value.push(`Новых замеров нет с ${day(data.lastDay)}`);
  return {
    ...base,
    status: slow || slowPages.length > 0 || stopped ? "warn" : judged > 0 ? "ok" : "unknown",
    value,
    checkedAt: now.toISOString(),
  };
}

/** Rows nobody measures yet. They stay visible so that the gap is not forgotten. */
export const NOT_MEASURED: QualityCheck[] = [
  {
    id: "one-c",
    title: "Интеграция с 1С",
    status: "unknown",
    value: ["Не подключена, этап отложен"],
    checkedAt: null,
    source: "Источника пока нет",
    owner: "Владелец",
    links: [],
  },
];
