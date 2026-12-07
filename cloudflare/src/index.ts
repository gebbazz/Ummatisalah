import {
  buildPushPayload,
  type PushSubscription,
  type VapidKeys,
} from "@block65/webcrypto-web-push";

interface Env {
  DB: D1Database;
  APP_ORIGIN: string;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  VAPID_SUBJECT: string;
}

interface ReminderInput {
  prayer_name: string;
  scheduled_at: string;
  timezone: string;
}

interface DueJob {
  id: string;
  installation_id: string;
  prayer_name: string;
  endpoint: string;
  p256dh: string;
  auth_secret: string;
  attempt_count: number;
}

const ALLOWED_PRAYERS = new Set([
  "Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha", "Jumuah",
]);
const MAX_REMINDERS = 48;
const MAX_HORIZON_MS = 8 * 24 * 60 * 60 * 1000;
const ALLOWED_PUSH_HOSTS = new Set([
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "web.push.apple.com",
  "notify.windows.com",
]);

function corsHeaders(request: Request, env: Env): Headers {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  });
  const origin = request.headers.get("Origin") || "";
  if (origin && origin === env.APP_ORIGIN) {
    headers.set("Access-Control-Allow-Origin", env.APP_ORIGIN);
    headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "content-type, x-installation-token");
    headers.set("Access-Control-Max-Age", "600");
  }
  return headers;
}

function json(request: Request, env: Env, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(request, env) });
}

function originAllowed(request: Request, env: Env): boolean {
  return !!env.APP_ORIGIN && request.headers.get("Origin") === env.APP_ORIGIN;
}

function validToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{40,100}$/.test(value);
}

function validEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      (ALLOWED_PUSH_HOSTS.has(url.hostname) ||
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

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > 16_384) return null;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 16_384) return null;
    const body: unknown = JSON.parse(raw);
    return body && typeof body === "object" && !Array.isArray(body)
      ? body as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

function validTimezone(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 80) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

async function handleSubscription(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json(request, env, { error: "Method not allowed" }, 405);
  const body = await readJson(request);
  if (!body) return json(request, env, { error: "Invalid request body" }, 400);
  const token = request.headers.get("x-installation-token") || body.installationToken;
  if (!validToken(token)) return json(request, env, { error: "Invalid installation token" }, 400);
  const tokenHash = await sha256(token);
  const now = Date.now();

  if (body.action === "unsubscribe") {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM prayer_push_jobs WHERE installation_id IN (SELECT id FROM push_installations WHERE installation_token_hash = ?)").bind(tokenHash),
      env.DB.prepare("DELETE FROM push_installations WHERE installation_token_hash = ?").bind(tokenHash),
    ]);
    return json(request, env, { ok: true, subscribed: false });
  }

  if (body.action !== "subscribe") return json(request, env, { error: "Unsupported action" }, 400);
  const sub = body.subscription as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  } | undefined;
  if (!sub || !validEndpoint(sub.endpoint) || !sub.keys ||
      !validP256dh(sub.keys.p256dh) || !validAuthSecret(sub.keys.auth)) {
    return json(request, env, { error: "Invalid push subscription" }, 400);
  }
  const timezone = validTimezone(body.timezone) ? body.timezone : "UTC";
  const endpointHash = await sha256(sub.endpoint);
  const installationId = crypto.randomUUID();

  // D1 batch is transactional: remove an endpoint's former owner and upsert
  // the current installation together, avoiding half-rotated subscriptions.
  await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM push_installations WHERE endpoint_hash = ? AND installation_token_hash <> ?",
    ).bind(endpointHash, tokenHash),
    env.DB.prepare(
      `INSERT INTO push_installations
       (id, endpoint, endpoint_hash, p256dh, auth_secret, installation_token_hash, timezone, enabled, created_at, updated_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
       ON CONFLICT(installation_token_hash) DO UPDATE SET
       endpoint = excluded.endpoint, endpoint_hash = excluded.endpoint_hash,
       p256dh = excluded.p256dh, auth_secret = excluded.auth_secret,
       timezone = excluded.timezone, enabled = 1,
       updated_at = excluded.updated_at, last_seen_at = excluded.last_seen_at`,
    ).bind(installationId, sub.endpoint, endpointHash, sub.keys.p256dh, sub.keys.auth, tokenHash, timezone, now, now, now),
  ]);
  return json(request, env, { ok: true, subscribed: true });
}

async function handleSchedule(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json(request, env, { error: "Method not allowed" }, 405);
  const body = await readJson(request);
  if (!body || !validToken(body.installationToken) ||
      !Array.isArray(body.reminders) || body.reminders.length > MAX_REMINDERS) {
    return json(request, env, { error: "Invalid schedule request" }, 400);
  }

  const tokenHash = await sha256(body.installationToken);
  const installation = await env.DB.prepare(
    "SELECT id FROM push_installations WHERE installation_token_hash = ? AND enabled = 1",
  ).bind(tokenHash).first<{ id: string }>();
  if (!installation) return json(request, env, { error: "Installation is not subscribed" }, 404);

  const now = Date.now();
  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      "DELETE FROM prayer_push_jobs WHERE installation_id = ? AND status = 'pending' AND scheduled_at > ?",
    ).bind(installation.id, now + 30_000),
  ];

  for (const item of body.reminders as ReminderInput[]) {
    if (!item || !ALLOWED_PRAYERS.has(item.prayer_name) ||
        typeof item.scheduled_at !== "string" || !validTimezone(item.timezone)) {
      return json(request, env, { error: "Invalid reminder entry" }, 400);
    }
    const scheduledAt = Date.parse(item.scheduled_at);
    if (!Number.isFinite(scheduledAt) || scheduledAt < now - 60_000 || scheduledAt > now + MAX_HORIZON_MS) {
      return json(request, env, { error: "Reminder time is outside the permitted window" }, 400);
    }
    statements.push(env.DB.prepare(
      `INSERT OR IGNORE INTO prayer_push_jobs
       (id, installation_id, prayer_name, scheduled_at, timezone, status, attempt_count, created_at)
       VALUES (?, ?, ?, ?, ?, 'pending', 0, ?)`,
    ).bind(crypto.randomUUID(), installation.id, item.prayer_name, scheduledAt, item.timezone, now));
  }

  await env.DB.batch(statements);
  return json(request, env, { ok: true, scheduled: body.reminders.length });
}

async function dispatchOne(env: Env): Promise<void> {
  const now = Date.now();
  await env.DB.prepare(
    "UPDATE prayer_push_jobs SET status = 'expired', last_error = 'Reminder expired before delivery', claim_token = NULL, locked_at = NULL WHERE status IN ('pending', 'processing') AND scheduled_at < ?",
  ).bind(now - 10 * 60_000).run();
  await env.DB.prepare(
    "UPDATE prayer_push_jobs SET status = 'pending', claim_token = NULL, locked_at = NULL WHERE status = 'processing' AND locked_at < ?",
  ).bind(now - 5 * 60_000).run();

  const claimToken = crypto.randomUUID();
  await env.DB.prepare(
    `UPDATE prayer_push_jobs SET status = 'processing', claim_token = ?, locked_at = ?
     WHERE id = (
       SELECT id FROM prayer_push_jobs
       WHERE status = 'pending' AND COALESCE(retry_at, scheduled_at) <= ?
       ORDER BY scheduled_at LIMIT 1
     ) AND status = 'pending'`,
  ).bind(claimToken, now, now).run();

  const job = await env.DB.prepare(
    `SELECT j.id, j.installation_id, j.prayer_name, j.attempt_count,
            p.endpoint, p.p256dh, p.auth_secret
     FROM prayer_push_jobs j
     JOIN push_installations p ON p.id = j.installation_id
     WHERE j.claim_token = ? AND j.status = 'processing' AND p.enabled = 1
     LIMIT 1`,
  ).bind(claimToken).first<DueJob>();

  if (!job) return;
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY ||
      !/^(mailto:|https:\/\/)/.test(env.VAPID_SUBJECT || "")) {
    throw new Error("VAPID secrets are not configured.");
  }

  const subscription: PushSubscription = {
    endpoint: job.endpoint,
    expirationTime: null,
    keys: { p256dh: job.p256dh, auth: job.auth_secret },
  };
  const vapid: VapidKeys = {
    subject: env.VAPID_SUBJECT,
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
  };
  const payload = {
    title: `UmmahSalah — ${job.prayer_name}`,
    body: "A prayer-time reminder is ready.",
    url: "/index.html?tab=prayers",
    tag: `prayer-${job.id}`,
  };

  try {
    const init = await buildPushPayload({
      data: JSON.stringify(payload),
      options: { ttl: 1800, urgency: "high" },
    }, subscription, vapid);
    const response = await fetch(job.endpoint, init);
    if (response.status === 404 || response.status === 410) {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM prayer_push_jobs WHERE installation_id = ?").bind(job.installation_id),
        env.DB.prepare("DELETE FROM push_installations WHERE id = ?").bind(job.installation_id),
      ]);
      return;
    }
    if (!response.ok) throw new Error(`Push service returned HTTP ${response.status}`);
    await env.DB.prepare(
      "UPDATE prayer_push_jobs SET status = 'sent', sent_at = ?, claim_token = NULL, locked_at = NULL, last_error = NULL WHERE id = ? AND claim_token = ?",
    ).bind(Date.now(), job.id, claimToken).run();
  } catch (error) {
    const attempt = Number(job.attempt_count) + 1;
    const terminal = attempt >= 3;
    await env.DB.prepare(
      "UPDATE prayer_push_jobs SET status = ?, attempt_count = ?, retry_at = ?, claim_token = NULL, locked_at = NULL, last_error = ? WHERE id = ? AND claim_token = ?",
    ).bind(
      terminal ? "failed" : "pending",
      attempt,
      terminal ? null : Date.now() + 60_000 * attempt,
      String(error instanceof Error ? error.message : "Push failed").slice(0, 300),
      job.id,
      claimToken,
    ).run();
    if (!terminal) throw error;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      if (!originAllowed(request, env)) return new Response("Origin not allowed", { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    // Public liveness probe: allow direct browser/monitor requests without an Origin header.
    if (url.pathname === "/health" && request.method === "GET") {
      return json(request, env, { ok: true });
    }

    if (!originAllowed(request, env)) return json(request, env, { error: "Origin not allowed" }, 403);

    if (url.pathname === "/api/push-config" && request.method === "GET") {
      if (!env.VAPID_PUBLIC_KEY) return json(request, env, { error: "Push is not configured" }, 503);
      return json(request, env, { vapidPublicKey: env.VAPID_PUBLIC_KEY });
    }
    if (url.pathname === "/api/push-subscriptions") return handleSubscription(request, env);
    if (url.pathname === "/api/schedule-prayer-reminders") return handleSchedule(request, env);
    return json(request, env, { error: "Not found" }, 404);
  },

  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    // One dispatch per minute is deliberately conservative for the Free
    // 10 ms CPU budget. Monitor backlog before increasing this batch size.
    await dispatchOne(env);
  },
};
