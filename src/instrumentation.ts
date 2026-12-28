import type { Instrumentation } from "next";

import { logger } from "@/lib/logger";

/**
 * Every unhandled server error as one structured log line. `digest` is the
 * code the visitor sees on the error page, so a report can be matched to it.
 * Only the route pattern is logged: a real address can hold a КП link token.
 */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  const e = error as Error & { digest?: string };
  logger.error("request.failed", {
    digest: e.digest,
    error: e.message,
    method: request.method,
    route: context.routePath,
    type: context.routeType,
    stack: e.stack?.split("\n").slice(1, 6).join("\n"),
  });
};
