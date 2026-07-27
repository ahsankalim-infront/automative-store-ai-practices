import { getHomeLayout } from "@/lib/home-layout/config";
import { ok } from "@/lib/api/helpers";

/** Public read of homepage section layout (used by Next.js RSC). */
export async function GET() {
  return ok(await getHomeLayout());
}
