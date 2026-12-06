import { send, type Subscription } from "jsr:@daaku/webpush@0.2.0";
import { createClient } from "npm:@supabase/supabase-js@2";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function adminClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const secretMap = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
  const key = secretMap.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY");
  if (!url || !key) throw new Error("Supabase server credentials are missing.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const expectedSecret = Deno.env.get("PUSH_DISPATCH_SECRET") || "";
  const suppliedSecret = request.headers.get("x-dispatch-secret") || "";
  if (expectedSecret.length < 32 || !constantTimeEqual(suppliedSecret, expectedSecret)) {
    return json({ error: "Unauthorized" }, 401);
  }

  try {
    const privateKeyText = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    const subscriber = Deno.env.get("VAPID_SUBJECT") || "";
    if (!privateKeyText || !/^(mailto:|https:\/\/)/.test(subscriber)) {
      return json({ error: "VAPID server configuration is incomplete" }, 503);
    }
    const vapid = JSON.parse(privateKeyText);
    if (!vapid || typeof vapid !== "object" || typeof vapid.d !== "string") {
      return json({ error: "VAPID private key must be a server-side JWK" }, 503);
    }

    const admin = adminClient();
    const nowIso = new Date().toISOString();
    const { error: expiredError } = await admin.from("prayer_push_jobs")
      .update({ status: "expired", last_error: "Reminder expired before delivery", locked_at: null })
      .in("status", ["pending", "processing"])
      .lt("scheduled_at", new Date(Date.now() - 10 * 60 * 1000).toISOString());
    if (expiredError) throw expiredError;

    const { data: jobs, error: claimError } = await admin.rpc("claim_due_prayer_push_jobs", { p_limit: 25 });
    if (claimError) throw claimError;

    let sent = 0;
    let failed = 0;
    let removed = 0;
    for (const job of jobs || []) {
      const subscription: Subscription = {
        endpoint: job.endpoint,
        keys: { p256dh: job.p256dh, auth: job.auth_secret },
      };
      const payload = JSON.stringify({
        title: `UmmahSalah — ${job.prayer_name}`,
        body: "A prayer-time reminder is ready.",
        url: "./index.html?tab=prayers",
        tag: `prayer-${job.job_id}`,
      });

      try {
        await send(subscription, payload, {
          vapid,
          subscriber,
          ttl: 1800,
          urgency: "high",
          topic: String(job.job_id).replaceAll("-", "").slice(0, 32),
        });
        const { error } = await admin.from("prayer_push_jobs").update({
          status: "sent",
          sent_at: nowIso,
          locked_at: null,
          last_error: null,
        }).eq("id", job.job_id).eq("status", "processing");
        if (error) throw error;
        sent++;
      } catch (error) {
        const pushError = error as { statusCode?: number; permanent?: boolean; message?: string };
        if (pushError.statusCode === 404 || pushError.statusCode === 410 || pushError.permanent === true) {
          const { error: deleteError } = await admin.from("push_installations")
            .delete().eq("id", job.installation_id);
          if (deleteError) throw deleteError;
          removed++;
          continue;
        }

        const exhausted = Number(job.attempt_count) >= 3;
        const { error: updateError } = await admin.from("prayer_push_jobs").update({
          status: exhausted ? "failed" : "pending",
          locked_at: null,
          last_error: String(pushError.message || "Push delivery failed").slice(0, 400),
        }).eq("id", job.job_id).eq("status", "processing");
        if (updateError) throw updateError;
        failed++;
      }
    }

    return json({ ok: true, claimed: (jobs || []).length, sent, failed, removed });
  } catch (error) {
    console.error("dispatch-prayer-push failed", error instanceof Error ? error.message : "unknown");
    return json({ error: "Push dispatch could not be completed" }, 500);
  }
});
