import { z } from "zod";

import { clientIp } from "@/lib/security/client-ip";
import { rateLimit } from "@/lib/security/rate-limit";
import { pageGroup } from "@/lib/web-vitals";
import { webVitalsService } from "@/server/services/web-vitals-service";

/** Speed of a visit, sent by the visitor's browser when the page is hidden. */
export const dynamic = "force-dynamic";

const ms = z.number().finite().min(0).max(600_000).optional();
const body = z.object({
  path: z.string().max(500),
  phone: z.boolean(),
  values: z
    .object({ LCP: ms, INP: ms, TTFB: ms, CLS: z.number().finite().min(0).max(100).optional() })
    .strict(),
});

const ROBOT = /bot\b|crawl|spider|lighthouse|headless|pagespeed/i;

export async function POST(req: Request) {
  // The sender does not wait for an answer, so it is the same in every case.
  const done = new Response(null, { status: 204 });
  // Previews of pull requests work with the same database.
  if (process.env.VERCEL_ENV === "preview") return done;
  const from = req.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return done;
  if (ROBOT.test(req.headers.get("user-agent") ?? "")) return done;
  if (Number(req.headers.get("content-length") ?? 0) > 2000) return done;
  // In memory on purpose: a shared counter would cost as much as the measurement.
  if (!rateLimit(`vitals:${clientIp(req.headers)}`, 60, 60_000).ok) return done;

  const parsed = body.safeParse(await req.json().catch(() => null));
  const page = parsed.success ? pageGroup(parsed.data.path) : null;
  if (parsed.success && page)
    await webVitalsService.record(
      page,
      parsed.data.phone ? "phone" : "desktop",
      parsed.data.values
    );
  return done;
}
