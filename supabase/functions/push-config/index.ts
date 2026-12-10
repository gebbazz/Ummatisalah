import { vapidPublicKey } from "jsr:@daaku/webpush@0.2.0";
import { assertOrigin, isOptions, jsonResponse } from "../_shared/push.ts";

Deno.serve(async (request) => {
  if (isOptions(request)) {
    if (!assertOrigin(request)) return new Response("Origin not allowed", { status: 403 });
    return jsonResponse(request, { ok: true });
  }
  if (request.method !== "GET" || !assertOrigin(request)) {
    return jsonResponse(request, { error: "Not allowed" }, 403);
  }

  try {
    const privateKeyText = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    if (!privateKeyText) return jsonResponse(request, { error: "Push is not configured" }, 503);
    const privateJwk = JSON.parse(privateKeyText);
    if (!privateJwk || typeof privateJwk !== "object" || typeof privateJwk.d !== "string") {
      return jsonResponse(request, { error: "Push is not configured" }, 503);
    }
    const publicKey = await vapidPublicKey(privateJwk);
    return jsonResponse(request, { ok: true, vapidPublicKey: publicKey });
  } catch (error) {
    console.error("push-config failed", error instanceof Error ? error.message : "unknown");
    return jsonResponse(request, { error: "Push configuration is unavailable" }, 503);
  }
});
