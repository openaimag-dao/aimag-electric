import "server-only";

import { Prisma } from "@prisma/client";

import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { withQuoteColumns } from "@/server/repositories/quote-self-heal";

export const quoteRepository = {
  /**
   * Saves a request once per submission key: returns null when this very
   * request is already saved. The key is stored in the same transaction, so a
   * simultaneous repeat waits for the first one and a failed first attempt
   * doesn't block the next. Until the FormSubmission table is created,
   * requests are saved without the check.
   */
  async create(data: Prisma.QuoteCreateInput, submissionKey?: string | null) {
    const plain = () => withQuoteColumns(() => prisma.quote.create({ data }));
    if (!submissionKey) return plain();
    try {
      return await withQuoteColumns(() =>
        prisma.$transaction(
          async (tx) => {
            await tx.formSubmission.create({ data: { key: submissionKey } });
            return tx.quote.create({ data });
          },
          { maxWait: 15_000, timeout: 20_000 }
        )
      );
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError)) throw e;
      const model = e.meta?.modelName;
      if (e.code === "P2002" && model === "FormSubmission") return null;
      if (e.code === "P2021" && model === "FormSubmission") {
        logger.warn("quote.submission_table_missing");
        return plain();
      }
      throw e;
    }
  },
  findRecent(take = 50) {
    return withQuoteColumns(() =>
      prisma.quote.findMany({
        orderBy: { createdAt: "desc" },
        take,
        include: { items: true },
      })
    );
  },
  /** Public lookup for the /kp/[token] approval page — never exposes internal ids to the client. */
  findByToken(token: string) {
    return withQuoteColumns(() =>
      prisma.quote.findUnique({
        where: { approvalToken: token },
        include: { items: true },
      })
    );
  },
  /** Only transitions a quote that is currently SENT — returns false if it was already responded to (or never sent). */
  async respond(
    token: string,
    status: "WON" | "LOST" | "IN_PROGRESS",
    note: string | null
  ): Promise<boolean> {
    return withQuoteColumns(async () => {
      const result = await prisma.quote.updateMany({
        where: { approvalToken: token, status: "SENT" },
        data: { status, respondedAt: new Date(), responseNote: note },
      });
      return result.count > 0;
    });
  },
};
