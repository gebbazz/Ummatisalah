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
  MASJIDI_API_KEY?: string;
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
const API_RATE_LIMIT_WINDOW_MS = 60_000;
const API_RATE_LIMITS = {
  masjidSearch: 20,
  masjidTimes: 30,
  pushConfig: 60,
  pushSubscriptions: 20,
  scheduleReminders: 30,
} as const;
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


async function hmacSha256(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function enforceRateLimit(
  request: Request,
  env: Env,
  bucket: string,
  limit: number,
): Promise<Response | null> {
  // Cloudflare supplies CF-Connecting-IP at the edge. Do not trust caller-supplied
  // forwarding headers. Store only a keyed HMAC, never the raw client address.
  const clientIp = request.headers.get("CF-Connecting-IP") || "";
  if (!clientIp || clientIp.length > 64 || !env.VAPID_PRIVATE_KEY) {
    return json(request, env, {
      error: "API protection is temporarily unavailable.",
      code: "RATE_LIMIT_IDENTITY_UNAVAILABLE",
    }, 503);
  }

  try {
    const bucketKey = await hmacSha256(`${bucket}:${clientIp}`, env.VAPID_PRIVATE_KEY);
    const now = Date.now();
    const windowStart = Math.floor(now / API_RATE_LIMIT_WINDOW_MS) * API_RATE_LIMIT_WINDOW_MS;
    const row = await env.DB.prepare(
      `INSERT INTO api_rate_limits (bucket_key, window_start, request_count, expires_at)
       VALUES (?, ?, 1, ?)
       ON CONFLICT(bucket_key) DO UPDATE SET
         request_count = CASE
           WHEN api_rate_limits.window_start = excluded.window_start
             THEN api_rate_limits.request_count + 1
           ELSE 1
         END,
         window_start = excluded.window_start,
         expires_at = excluded.expires_at
       RETURNING request_count`,
    ).bind(bucketKey, windowStart, windowStart + 2 * API_RATE_LIMIT_WINDOW_MS)
      .first<{ request_count: number }>();

    if (!row) throw new Error("Rate-limit counter did not return a row.");
    if (Number(row.request_count) <= limit) return null;

    const response = json(request, env, {
      error: "Too many requests. Please wait before trying again.",
      code: "RATE_LIMIT_EXCEEDED",
    }, 429);
    response.headers.set("Retry-After", String(Math.max(1, Math.ceil((windowStart + API_RATE_LIMIT_WINDOW_MS - now) / 1000))));
    response.headers.set("X-RateLimit-Limit", String(limit));
    response.headers.set("X-RateLimit-Remaining", "0");
    return response;
  } catch {
    // Fail closed: if D1 cannot enforce the limit, do not expose a provider or write route.
    return json(request, env, {
      error: "API protection is temporarily unavailable.",
      code: "RATE_LIMIT_UNAVAILABLE",
    }, 503);
  }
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


const MASJIDI_BASE_URL = "https://api.masjidiapp.cc/v2";
const MASJIDI_MAX_RESPONSE_BYTES = 512_000;
const MASJIDI_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validMasjidId(value: string): boolean {
  return /^\d{1,10}$/.test(value) && Number(value) > 0;
}

function validIsoDate(value: string): boolean {
  if (!MASJIDI_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

async function masjidiFetch(
  request: Request,
  env: Env,
  upstreamPath: string,
  query?: URLSearchParams,
): Promise<Response> {
  if (!env.MASJIDI_API_KEY) {
    return json(request, env, {
      error: "Mosque directory synchronization is not configured yet.",
      code: "MASJIDI_NOT_CONFIGURED",
    }, 503);
  }

  const url = new URL(`${MASJIDI_BASE_URL}${upstreamPath}`);
  if (query) query.forEach((value, key) => url.searchParams.set(key, value));

  try {
    const upstream = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        apikey: env.MASJIDI_API_KEY,
      },
      signal: AbortSignal.timeout(8_000),
    });
    if (!upstream.ok) {
      // Do not forward provider response bodies; they may contain diagnostic data.
      const status = upstream.status === 404 ? 404 :
        upstream.status === 429 ? 503 :
        upstream.status >= 500 ? 502 : 502;
      return json(request, env, {
        error: status === 404 ? "Mosque record was not found." : "Mosque data provider is temporarily unavailable.",
        code: status === 404 ? "MASJID_NOT_FOUND" : "MASJIDI_UPSTREAM_ERROR",
      }, status);
    }

    const raw = await upstream.text();
    if (new TextEncoder().encode(raw).byteLength > MASJIDI_MAX_RESPONSE_BYTES) {
      return json(request, env, { error: "Provider response exceeded the permitted size.", code: "MASJIDI_RESPONSE_TOO_LARGE" }, 502);
    }
    let payload: unknown;
    try {
      payload = JSON.parse(raw);
    } catch {
      return json(request, env, { error: "Provider returned an invalid response.", code: "MASJIDI_INVALID_RESPONSE" }, 502);
    }
    if (!payload || typeof payload !== "object") {
      return json(request, env, { error: "Provider returned an unexpected response.", code: "MASJIDI_INVALID_RESPONSE" }, 502);
    }
    const headers = corsHeaders(request, env);
    headers.set("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
    headers.set("X-UmmahSalah-Data-Source", "masjidi");
    return new Response(JSON.stringify(payload), { status: 200, headers });
  } catch {
    return json(request, env, { error: "Mosque data provider could not be reached.", code: "MASJIDI_NETWORK_ERROR" }, 502);
  }
}

async function handleMasjidSearch(request: Request, env: Env): Promise<Response> {
  if (request.method !== "GET") return json(request, env, { error: "Method not allowed" }, 405);
  const limited = await enforceRateLimit(request, env, "masjid-search", API_RATE_LIMITS.masjidSearch);
  if (limited) return limited;
  const incoming = new URL(request.url);
  const query = new URLSearchParams();
  const searchKey = (incoming.searchParams.get("searchKey") || "").trim();
  const masjidName = (incoming.searchParams.get("masjidname") || "").trim();
  const lat = incoming.searchParams.get("lat");
  const long = incoming.searchParams.get("long");
  const dist = incoming.searchParams.get("dist");

  if (searchKey || masjidName) {
    const term = searchKey || masjidName;
    if (term.length < 2 || term.length > 100) {
      return json(request, env, { error: "Search term must contain 2 to 100 characters." }, 400);
    }
    query.set(searchKey ? "searchKey" : "masjidname", term);
  } else if (lat !== null || long !== null || dist !== null) {
    const latitude = Number(lat);
    const longitude = Number(long);
    const distance = dist === null ? 15 : Number(dist);
    if (lat === null || long === null || !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) || latitude < -90 || latitude > 90 ||
        longitude < -180 || longitude > 180 || !Number.isFinite(distance) ||
        distance <= 0 || distance > 100) {
      return json(request, env, { error: "Provide valid latitude, longitude and a radius up to 100 miles." }, 400);
    }
    query.set("lat", String(latitude));
    query.set("long", String(longitude));
    query.set("dist", String(distance));
  } else {
    return json(request, env, { error: "Provide a mosque name or geographic coordinates." }, 400);
  }
  return masjidiFetch(request, env, "/masjids", query);
}

async function handleMasjidDay(request: Request, env: Env, masjidId: string, date: string): Promise<Response> {
  if (request.method !== "GET") return json(request, env, { error: "Method not allowed" }, 405);
  const limited = await enforceRateLimit(request, env, "masjid-times", API_RATE_LIMITS.masjidTimes);
  if (limited) return limited;
  if (!validMasjidId(masjidId) || !validIsoDate(date)) {
    return json(request, env, { error: "Invalid mosque ID or date. Use a numeric ID and YYYY-MM-DD." }, 400);
  }
  return masjidiFetch(
    request,
    env,
    `/masjids/${masjidId}/salahandiqamatimes/day/${date}`,
  );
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

    if (url.pathname === "/api/masjids" && request.method === "GET") {
      return handleMasjidSearch(request, env);
    }
    const masjidDayMatch = url.pathname.match(/^\/api\/masjids\/([^/]+)\/times\/day\/([^/]+)$/);
    if (masjidDayMatch) {
      return handleMasjidDay(request, env, masjidDayMatch[1], masjidDayMatch[2]);
    }
    if (url.pathname === "/api/push-config" && request.method === "GET") {
      const limited = await enforceRateLimit(request, env, "push-config", API_RATE_LIMITS.pushConfig);
      if (limited) return limited;
      if (!env.VAPID_PUBLIC_KEY) return json(request, env, { error: "Push is not configured" }, 503);
      return json(request, env, { vapidPublicKey: env.VAPID_PUBLIC_KEY });
    }
    if (url.pathname === "/api/push-subscriptions") {
      const limited = await enforceRateLimit(request, env, "push-subscriptions", API_RATE_LIMITS.pushSubscriptions);
      if (limited) return limited;
      return handleSubscription(request, env);
    }
    if (url.pathname === "/api/schedule-prayer-reminders") {
      const limited = await enforceRateLimit(request, env, "schedule-reminders", API_RATE_LIMITS.scheduleReminders);
      if (limited) return limited;
      return handleSchedule(request, env);
    }
    return json(request, env, { error: "Not found" }, 404);
  },

  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    // Expire short-lived HMAC buckets; no raw client IP address is stored.
    await env.DB.prepare("DELETE FROM api_rate_limits WHERE expires_at <= ?").bind(Date.now()).run();
    // One dispatch per minute is deliberately conservative for the Free
    // 10 ms CPU budget. Monitor backlog before increasing this batch size.
    await dispatchOne(env);
  },
};
