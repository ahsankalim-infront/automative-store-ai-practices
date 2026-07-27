import { getSeoConfig } from "@/lib/seo/config";
import { ok } from "@/lib/api/helpers";

/** Public read of SEO config (sitemap, robots, metadata). */
export async function GET() {
  return ok(await getSeoConfig());
}
