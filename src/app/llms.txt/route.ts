import { liveFocusGroups } from "@/config/focus-groups";
import { mergedCategorySlugs } from "@/config/category-merges";
import { buildLlmsText } from "@/lib/llms-text";
import { catalogService, landingService } from "@/server/services";

export const dynamic = "force-dynamic";

/** /llms.txt built from the live catalog, so counts and pages never go stale. */
export async function GET() {
  const [landings, categories] = await Promise.all([
    landingService.live().catch(() => []),
    catalogService.loadCategories().catch(() => []),
  ]);
  const text = buildLlmsText({
    focus: liveFocusGroups(landings.map((l) => l.slug)),
    landings,
    categories: categories.filter((c) => !(c.slug in mergedCategorySlugs)),
  });
  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
