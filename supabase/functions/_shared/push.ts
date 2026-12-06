export const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Vary": "Origin",
};

export function corsHeaders(request: Request): Headers {
  const origin = request.headers.get("Origin") || "";
  const allowedOrigin = Deno.env.get("APP_ORIGIN") || "";
  const headers = new Headers(jsonHeaders);
  if (allowedOrigin && origin === allowedOrigin) {
    headers.set("Access-Control-Allow-Origin", allowedOrigin);
    headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "authorization, apikey, content-type, x-installation-token");
    headers.set("Access-Control-Max-Age", "600");
  }
  return headers;
}

export function jsonResponse(request: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(request) });
}

export function assertOrigin(request: Request): boolean {
  const allowedOrigin = Deno.env.get("APP_ORIGIN") || "";
  return !!allowedOrigin && request.headers.get("Origin") === allowedOrigin;
}

export function isOptions(request: Request): boolean {
  return request.method === "OPTIONS";
}

export function isValidToken(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{40,100}$/.test(token);
}

export async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function createAdminClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const secretMap = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
  const serviceKey = secretMap.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY");
  if (!url || !serviceKey) throw new Error("Supabase server credentials are not configured.");
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

import { createClient } from "npm:@supabase/supabase-js@2";
