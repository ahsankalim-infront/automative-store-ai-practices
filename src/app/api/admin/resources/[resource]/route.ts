import { getAdminResource, ADMIN_RESOURCE_KEYS } from "@/lib/admin/resource-registry";
import { revalidateEntityCache } from "@/lib/cache/entity-cache";
import { ok, fail, notFound, requireAdminPermission } from "@/lib/api/helpers";
import { logAdminResourceAction } from "@/lib/activity-log/admin-crud";

export async function GET(_: Request, { params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  if (!ADMIN_RESOURCE_KEYS.includes(resource as never)) return notFound("Unknown resource");

  const auth = await requireAdminPermission(_, { resource });
  if (auth instanceof Response) return auth;

  const ops = getAdminResource(resource);
  if (!ops) return notFound("Unknown resource");

  const items = await ops.list();
  return ok(items, 200, 0);
}

export async function POST(request: Request, { params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  const auth = await requireAdminPermission(request, { resource });
  if (auth instanceof Response) return auth;

  const ops = getAdminResource(resource);
  if (!ops?.create) return fail("Create not allowed for this resource", 405);

  try {
    const body = await request.json();
    const item = await ops.create(body);
    revalidateEntityCache(resource);
    const entityId = typeof item === "object" && item && "id" in item ? String(item.id) : undefined;
    await logAdminResourceAction(request, auth, resource, "create", entityId);
    return ok(item, 201, 0);
  } catch (e) {
    await logAdminResourceAction(request, auth, resource, "create", undefined, "failure");
    return fail(e instanceof Error ? e.message : "Create failed", 400);
  }
}
