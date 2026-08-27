import { fail, ok } from "@/lib/api/helpers";
import { clientKey, rateLimit } from "@/lib/ai/rate-limit";
import { isGeminiConfigured, runShopAssistant } from "@/lib/ai/shop-assistant";

export async function GET() {
  return ok({ enabled: isGeminiConfigured() }, 200, 0);
}

export async function POST(request: Request) {
  if (!isGeminiConfigured()) {
    return fail("AI shopping assistant is not configured", 503);
  }

  if (!rateLimit(`ai-shop:${clientKey(request)}`, 20, 10 * 60 * 1000)) {
    return fail("Too many questions. Please wait a few minutes.", 429);
  }

  try {
    const body = await request.json().catch(() => null);
    const messages = body && typeof body === "object" ? (body as { messages?: unknown }).messages : [];
    const result = await runShopAssistant(messages);
    return ok(result, 200, 0);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Assistant failed", 500);
  }
}
