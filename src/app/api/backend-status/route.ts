import { getBackendUrl } from "@/lib/api/backend";

export const dynamic = "force-dynamic";

/** Verify which Express API the local Next.js app is using. */
export async function GET() {
  const backendUrl = getBackendUrl();

  try {
    const res = await fetch(`${backendUrl}/health`, { cache: "no-store" });
    const json = (await res.json()) as {
      success?: boolean;
      data?: { dataSource?: string; mysqlOk?: boolean; status?: string };
    };

    return Response.json({
      success: true,
      data: {
        backendUrl,
        connected: json.success === true && res.ok,
        dataSource: json.data?.dataSource ?? null,
        mysqlOk: json.data?.mysqlOk ?? null,
        hint: "Store /api/* requests are proxied to backendUrl",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backend unreachable";
    return Response.json(
      {
        success: false,
        data: { backendUrl, connected: false },
        error: message,
      },
      { status: 502 }
    );
  }
}
