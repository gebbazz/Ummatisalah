import {
  assertOrigin,
  createAdminClient,
  isOptions,
  isValidToken,
  jsonResponse,
  sha256,
} from "../_shared/push.ts";

const allowedPrayers = new Set(["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha", "Jumuah"]);
const MAX_HORIZON_MS = 8 * 24 * 60 * 60 * 1000;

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
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        !isValidToken(body.installationToken) ||
        !Array.isArray(body.reminders) || body.reminders.length > 48) {
      return jsonResponse(request, { error: "Invalid schedule request" }, 400);
    }

    const admin = createAdminClient();
    const tokenHash = await sha256(body.installationToken);
    const { data: installation, error: lookupError } = await admin
      .from("push_installations")
      .select("id, enabled")
      .eq("installation_token_hash", tokenHash)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!installation?.enabled) return jsonResponse(request, { error: "Installation is not subscribed" }, 404);

    const now = Date.now();
    const rows = [];
    for (const reminder of body.reminders) {
      if (!reminder || !allowedPrayers.has(reminder.prayer_name) ||
          typeof reminder.scheduled_at !== "string" ||
          typeof reminder.timezone !== "string" || reminder.timezone.length > 80) {
        return jsonResponse(request, { error: "Invalid reminder entry" }, 400);
      }
      const scheduledAt = Date.parse(reminder.scheduled_at);
      if (!Number.isFinite(scheduledAt) || scheduledAt < now - 60_000 || scheduledAt > now + MAX_HORIZON_MS) {
        return jsonResponse(request, { error: "Reminder time is outside the permitted window" }, 400);
      }
      try {
        new Intl.DateTimeFormat("en", { timeZone: reminder.timezone });
      } catch {
        return jsonResponse(request, { error: "Invalid reminder timezone" }, 400);
      }
      rows.push({
        installation_id: installation.id,
        prayer_name: reminder.prayer_name,
        scheduled_at: new Date(scheduledAt).toISOString(),
        timezone: reminder.timezone,
        status: "pending",
      });
    }

    // Replace only future pending jobs for this installation; sent history is retained.
    const { error: deleteError } = await admin.from("prayer_push_jobs")
      .delete()
      .eq("installation_id", installation.id)
      .eq("status", "pending")
      .gt("scheduled_at", new Date(Date.now() + 30_000).toISOString());
    if (deleteError) throw deleteError;

    if (rows.length) {
      const { error: insertError } = await admin.from("prayer_push_jobs")
        .upsert(rows, { onConflict: "installation_id,prayer_name,scheduled_at", ignoreDuplicates: true });
      if (insertError) throw insertError;
    }
    return jsonResponse(request, { ok: true, scheduled: rows.length });
  } catch (error) {
    console.error("schedule-prayer-reminders failed", error instanceof Error ? error.message : "unknown");
    return jsonResponse(request, { error: "Prayer reminders could not be scheduled" }, 500);
  }
});
