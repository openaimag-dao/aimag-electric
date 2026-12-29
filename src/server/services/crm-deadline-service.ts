import "server-only";

import type { DealStage, Prisma } from "@prisma/client";

import { dealStageMeta, dealStageOrder } from "@/config/crm-meta";
import { daysSince, endOfDate, movedProbability, replyDeadline } from "@/lib/crm/deadlines";
import { prisma } from "@/lib/prisma";

/** Stage settings, stage history and everything staff must do by a date. */

export interface StageView {
  stage: string;
  label: string;
  className: string;
  probability: number | null;
  maxDays: number | null;
}

let ready = false;
let checkedAt = 0;

/** Whether the tables of migration 20261230000000 exist; without them, all works as before. */
export async function crmTablesReady(): Promise<boolean> {
  if (ready || Date.now() - checkedAt < 30_000) return ready;
  const [row] = await prisma.$queryRaw<{ ready: boolean }[]>`
    SELECT to_regclass('"DealStageChange"') IS NOT NULL
       AND to_regclass('"CrmSetting"') IS NOT NULL AS ready`;
  checkedAt = Date.now();
  ready = row.ready;
  return ready;
}

export async function dealStages(): Promise<StageView[]> {
  const rows = (await crmTablesReady()) ? await prisma.dealStageSetting.findMany() : [];
  const saved = new Map(rows.map((r) => [r.stage as string, r]));
  return dealStageOrder.map((stage) => ({
    stage,
    label: saved.get(stage)?.label ?? dealStageMeta[stage].label,
    className: dealStageMeta[stage].className,
    probability: saved.get(stage)?.probability ?? null,
    maxDays: saved.get(stage)?.maxDays ?? null,
  }));
}

/** Null = not set: a day by the clock. */
export async function replyHours(): Promise<number | null> {
  if (!(await crmTablesReady())) return null;
  const row = await prisma.crmSetting.findUnique({ where: { id: "default" } });
  return row?.replyHours ?? null;
}

type Actor = { email: string | null };

/** Creates a deal and starts its stage history. */
export async function createDealWithHistory(data: Prisma.DealCreateInput, actor: Actor) {
  const on = await crmTablesReady();
  return prisma.$transaction(async (tx) => {
    const deal = await tx.deal.create({ data });
    if (on) {
      await tx.dealStageChange.create({
        data: {
          dealId: deal.id,
          to: deal.stage,
          reason: deal.lostReason,
          actorEmail: actor.email,
        },
      });
    }
    return deal;
  });
}

/**
 * Updates a deal and records a change of its stage. "moved" = the stage is no
 * longer the one the user saw, so nothing was written.
 */
export async function updateDealWithHistory(
  id: string,
  data: Prisma.DealUpdateInput & { stage: DealStage },
  actor: Actor,
  { seenStage, suggestProbability = false }: { seenStage?: string; suggestProbability?: boolean }
): Promise<{ from: DealStage } | "missing" | "moved"> {
  const on = await crmTablesReady();
  const stages = suggestProbability ? await dealStages() : [];
  const chance = (stage: string) => stages.find((s) => s.stage === stage)?.probability;
  return prisma.$transaction(async (tx) => {
    const before = await tx.deal.findUnique({ where: { id } });
    if (!before) return "missing";
    const from = before.stage;
    if (seenStage && seenStage !== from) return "moved";
    if (from !== data.stage) {
      const { count } = await tx.deal.updateMany({
        where: { id, stage: from },
        data: { stage: data.stage },
      });
      if (count === 0) return "moved";
    }
    await tx.deal.update({
      where: { id },
      data: {
        ...data,
        ...(suggestProbability
          ? { probability: movedProbability(before.probability, chance(from), chance(data.stage)) }
          : {}),
      },
    });
    if (on && from !== data.stage) {
      await tx.dealStageChange.create({
        data: {
          dealId: id,
          from,
          to: data.stage,
          reason: typeof data.lostReason === "string" ? data.lostReason : null,
          actorEmail: actor.email,
        },
      });
    }
    return { from };
  });
}

/** Since when each deal is in its present stage; absent = before the history began. */
export async function stageSince(deals: { id: string; stage: string; createdAt: Date }[]) {
  const since = new Map<string, Date>();
  // A deal still in the first stage has most likely been there from the start.
  for (const d of deals) if (d.stage === "NEW") since.set(d.id, d.createdAt);
  if (deals.length > 0 && (await crmTablesReady())) {
    const last = await prisma.dealStageChange.findMany({
      where: { dealId: { in: deals.map((d) => d.id) } },
      orderBy: [{ dealId: "asc" }, { id: "desc" }],
      distinct: ["dealId"],
    });
    for (const change of last) since.set(change.dealId, change.createdAt);
  }
  return since;
}

/** Remembers when a request was first answered; later changes don't move it. */
export async function recordReply(quoteId: string, actor: Actor): Promise<void> {
  if (!(await crmTablesReady())) return;
  await prisma.quoteReply.createMany({
    data: [{ quoteId, actorEmail: actor.email }],
    skipDuplicates: true,
  });
}

/** Requests nobody answered in time. */
export async function overdueReplies(): Promise<number> {
  const [hours, waiting] = await Promise.all([
    replyHours(),
    prisma.quote.findMany({ where: { status: "NEW" }, select: { createdAt: true } }),
  ]);
  const now = new Date();
  return waiting.filter((q) => replyDeadline(q.createdAt, hours) <= now).length;
}

export function overdueTasks(): Promise<number> {
  return prisma.activity.count({
    where: { type: "TASK", done: false, dueAt: { lte: new Date() } },
  });
}

/** Answered in the last 30 days, and how many of them in time. */
export async function replyStats(): Promise<{ replied: number; inTime: number } | null> {
  if (!(await crmTablesReady())) return null;
  const [hours, rows] = await Promise.all([
    replyHours(),
    prisma.quoteReply.findMany({
      where: { repliedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
      select: { repliedAt: true, quote: { select: { createdAt: true } } },
    }),
  ]);
  const inTime = rows.filter((r) => r.repliedAt <= replyDeadline(r.quote.createdAt, hours));
  return { replied: rows.length, inTime: inTime.length };
}

export interface WorkItem {
  key: string;
  kind: "quote" | "task" | "deal";
  title: string;
  /** Customer, or what is wrong with the deal. */
  detail: string;
  href: string;
  dueAt: string | null;
  overdue: boolean;
  responsible: string | null;
  mine: boolean;
  /** Set on a task: it can be ticked off in the list. */
  taskId: string | null;
}

const person = { select: { id: true, name: true, email: true } } as const;
type Person = { id: string; name: string | null; email: string } | null | undefined;

/** Unanswered requests, open tasks and deals that need attention, the most urgent first. */
export async function workList(userId: string): Promise<WorkItem[]> {
  const now = new Date();
  const [hours, stages, quotes, tasks, deals] = await Promise.all([
    replyHours(),
    dealStages(),
    prisma.quote.findMany({
      where: { status: "NEW" },
      select: {
        id: true,
        company: true,
        name: true,
        createdAt: true,
        customer: { select: { owner: person } },
      },
    }),
    prisma.activity.findMany({
      where: { type: "TASK", done: false },
      include: {
        author: person,
        customer: { select: { id: true, company: true, owner: person } },
        deal: {
          select: {
            id: true,
            title: true,
            owner: person,
            customer: { select: { company: true } },
          },
        },
      },
    }),
    prisma.deal.findMany({
      where: { stage: { notIn: ["WON", "LOST"] } },
      include: { owner: person, customer: { select: { company: true, owner: person } } },
    }),
  ]);
  const who = (p: Person) => ({
    responsible: p ? (p.name ?? p.email) : null,
    mine: p?.id === userId,
  });

  const items: WorkItem[] = quotes.map((q) => {
    const due = replyDeadline(q.createdAt, hours);
    return {
      key: `quote-${q.id}`,
      kind: "quote",
      title: `Ответить на заявку: ${q.company}`,
      detail: q.name,
      href: `/admin/quotes?quote=${q.id}`,
      dueAt: due.toISOString(),
      overdue: due <= now,
      taskId: null,
      ...who(q.customer?.owner),
    };
  });

  for (const t of tasks) {
    items.push({
      key: `task-${t.id}`,
      kind: "task",
      title: t.subject,
      detail: t.deal ? `${t.deal.customer.company} · ${t.deal.title}` : (t.customer?.company ?? ""),
      href: t.deal
        ? `/admin/crm/deals?deal=${t.deal.id}`
        : `/admin/crm/customers/${t.customer?.id ?? ""}`,
      dueAt: t.dueAt?.toISOString() ?? null,
      overdue: t.dueAt !== null && t.dueAt <= now,
      taskId: t.id,
      ...who(t.author ?? t.deal?.owner ?? t.customer?.owner),
    });
  }

  const since = await stageSince(deals);
  const limits = new Map(stages.map((s) => [s.stage, s]));
  for (const d of deals) {
    const stage = limits.get(d.stage);
    const entered = since.get(d.id);
    const days = entered ? daysSince(entered, now) : null;
    const stuck = stage?.maxDays != null && days !== null && days > stage.maxDays;
    const closing = d.expectedAt ? endOfDate(d.expectedAt) : null;
    const late = closing !== null && closing <= now;
    if (!stuck && !late) continue;
    items.push({
      key: `deal-${d.id}`,
      kind: "deal",
      title: d.title,
      detail: [
        d.customer.company,
        late && "прошла дата закрытия",
        stuck && `на стадии «${stage.label}» дней: ${days}, норма ${stage.maxDays}`,
      ]
        .filter(Boolean)
        .join(" · "),
      href: `/admin/crm/deals?deal=${d.id}`,
      dueAt: late ? closing.toISOString() : null,
      overdue: true,
      taskId: null,
      ...who(d.owner ?? d.customer.owner),
    });
  }

  const time = (i: WorkItem) => (i.dueAt ? Date.parse(i.dueAt) : Infinity);
  return items.sort((a, b) => {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    return time(a) === time(b) ? 0 : time(a) - time(b);
  });
}
