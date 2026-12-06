import {
  assertOrigin,
  createAdminClient,
  isOptions,
  isValidToken,
  jsonResponse,
  sha256,
} from "../_shared/push.ts";

const allowedHosts = [
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "web.push.apple.com",
  "notify.windows.com",
];

function validEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      (allowedHosts.includes(url.hostname) ||
       url.hostname.endsWith(".push.apple.com") ||
       url.hostname.endsWith(".notify.windows.com"));
  } catch {
    return false;
  }
}

function validP256dh(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{80,100}$/.test(value);
}

function validAuthSecret(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(value);
}

Deno.serve(async (request) => {
  if (isOptions(request)) {
    if (!assertOrigin(request)) return new Response("Origin not allowed", { status: 403 });
    return jsonResponse(request, { ok: true });
  }
  if (request.method !== "POST" || !assertOrigin(request)) {
    return jsonResponse(request, { error: "Not allowed" }, 403);
  }

  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse(request, { error: "Invalid request body" }, 400);
    }
    const token = request.headers.get("x-installation-token") || body.installationToken;
    if (!isValidToken(token)) return jsonResponse(request, { error: "Invalid installation token" }, 400);
    const tokenHash = await sha256(token);
    const admin = createAdminClient();

    if (body.action === "unsubscribe") {
      const { error } = await admin.from("push_installations").delete().eq("installation_token_hash", tokenHash);
      if (error) throw error;
      return jsonResponse(request, { ok: true, subscribed: false });
    }

    if (body.action !== "subscribe") return jsonResponse(request, { error: "Unsupported action" }, 400);
    const sub = body.subscription;
    if (!sub || !validEndpoint(sub.endpoint) || !sub.keys ||
        !validP256dh(sub.keys.p256dh) || !validAuthSecret(sub.keys.auth)) {
      return jsonResponse(request, { error: "Invalid push subscription" }, 400);
    }

    const timezone = typeof body.timezone === "string" && body.timezone.length <= 80
      ? body.timezone
      : "UTC";
    try {
      new Intl.DateTimeFormat("en", { timeZone: timezone });
    } catch {
      return jsonResponse(request, { error: "Invalid timezone" }, 400);
    }

    const endpointHash = await sha256(sub.endpoint);
    const { error } = await admin.from("push_installations").upsert({
      endpoint: sub.endpoint,
      endpoint_hash: endpointHash,
      p256dh: sub.keys.p256dh,
      auth_secret: sub.keys.auth,
      installation_token_hash: tokenHash,
      timezone,
      enabled: true,
      updated_at: new Date().toISOString(),
      last_seen_at: new Date().toISOString(),
    }, { onConflict: "endpoint_hash" });
    if (error) throw error;
    return jsonResponse(request, { ok: true, subscribed: true });
  } catch (error) {
    console.error("push-subscriptions failed", error instanceof Error ? error.message : "unknown");
    return jsonResponse(request, { error: "Subscription request could not be completed" }, 500);
  }
});
