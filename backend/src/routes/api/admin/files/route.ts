import { listUploadedFiles, uploadFile } from "@/lib/uploads/storage";
import { ok, fail, requireAdmin } from "@/lib/api/helpers";
import { logActivityFromRequest, actorFromJwt } from "@/lib/activity-log";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  return ok(await listUploadedFiles(), 200, 0);
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;

  try {
    const form = await request.formData();
    const file = form.get("file");

    // Node FormData may yield File or Blob; accept both.
    if (!(file instanceof Blob) || file.size === 0) {
      return fail("No file provided", 400);
    }
    const uploadable = {
      name: file instanceof File && file.name ? file.name : "upload.bin",
      type: file.type || "application/octet-stream",
      size: file.size,
      arrayBuffer: () => file.arrayBuffer(),
    };

    const resize = form.get("resize") === "true";
    const maxWidth = Number(form.get("maxWidth")) || undefined;
    const maxHeight = Number(form.get("maxHeight")) || undefined;
    const quality = Number(form.get("quality")) || undefined;

    const record = await uploadFile(uploadable, {
      resize,
      maxWidth: maxWidth && maxWidth > 0 ? maxWidth : undefined,
      maxHeight: maxHeight && maxHeight > 0 ? maxHeight : undefined,
      quality,
    });

    await logActivityFromRequest(request, {
      action: "media.upload",
      category: "media",
      message: `Uploaded file: ${record.originalName}`,
      ...actorFromJwt(auth),
      entityType: "file",
      entityId: record.id,
      metadata: {
        fileName: record.originalName,
        mimeType: record.mimeType,
        size: record.size,
      },
    });

    return ok(record, 201, 0);
  } catch (e) {
    await logActivityFromRequest(request, {
      action: "media.upload",
      category: "media",
      status: "failure",
      message: "File upload failed",
      ...actorFromJwt(auth),
      entityType: "file",
    });
    return fail(e instanceof Error ? e.message : "Upload failed", 400);
  }
}
