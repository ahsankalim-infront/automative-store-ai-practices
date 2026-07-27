import { ok, fail, unauthorized, forbidden, getAuthUser } from "@/lib/api/helpers";
import { ADMIN_ROLES } from "@/lib/data/config";
import {
  CACHE_GROUPS,
  clearAllApplicationCache,
  clearCacheGroup,
  type CacheGroupId,
} from "@/lib/cache/admin-cache";
import type { UserRole } from "@/types";

/**
 * Cache clear stays on Next.js (revalidateTag / revalidatePath).
 * Auth is JWT-only — no database access from the Next process.
 */
async function requirePortalAdmin(request: Request) {
  const user = await getAuthUser(request);
  if (!user) return unauthorized();
  if (!(ADMIN_ROLES as readonly UserRole[]).includes(user.role)) {
    return forbidden();
  }
  return user;
}

export async function GET(request: Request) {
  const auth = await requirePortalAdmin(request);
  if (auth instanceof Response) return auth;

  return ok(
    {
      groups: CACHE_GROUPS.map(({ id, label, description, tags }) => ({
        id,
        label,
        description,
        tags,
      })),
    },
    200,
    0
  );
}

export async function POST(request: Request) {
  const auth = await requirePortalAdmin(request);
  if (auth instanceof Response) return auth;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      scope?: "all" | CacheGroupId;
    };
    const scope = body.scope || "all";

    if (scope === "all") {
      const result = clearAllApplicationCache();
      return ok(
        {
          scope: "all" as const,
          clearedTags: result.tags,
          revalidatedPaths: result.paths,
        },
        200,
        0
      );
    }

    const groupIds = CACHE_GROUPS.map((g) => g.id);
    if (!groupIds.includes(scope as CacheGroupId)) {
      return fail(`Unknown cache scope. Use "all" or one of: ${groupIds.join(", ")}`, 400);
    }

    const result = clearCacheGroup(scope as CacheGroupId);
    return ok(
      {
        scope: result.groupId,
        clearedTags: result.tags,
      },
      200,
      0
    );
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Cache clear failed", 400);
  }
}
