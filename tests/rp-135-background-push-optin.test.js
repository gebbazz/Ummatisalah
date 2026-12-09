'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const config = fs.readFileSync(path.join(root, 'supabase/config.toml'), 'utf8');
const pushConfig = fs.readFileSync(path.join(root, 'supabase/functions/push-config/index.ts'), 'utf8');
const scheduling = fs.readFileSync(path.join(root, 'supabase/functions/schedule-prayer-reminders/index.ts'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20261206000300_allow_jumuah_reminders.sql'), 'utf8');

test('RP-146 connects the verified backend while keeping push opt-in until explicit user action', () => {
  assert.match(app, /PUSH_BACKEND_BASE_URL = 'https:\/\/ummahsalah-push-api\.gebbaz\.workers\.dev\/api'/);
  assert.doesNotMatch(app, /YOUR_WORKER\.YOUR_SUBDOMAIN\.workers\.dev/);
  assert.match(app, /function isPushBackendConfigured\(\)/);
  assert.match(app, /url\.hostname\.endsWith\('\.workers\.dev'\)/);
  assert.match(app, /url\.hostname\) && url\.pathname === '\/functions\/v1'/);
  assert.match(app, /Background Prayer Push/);
  assert.match(app, /Backend setup is pending\. No background push service is connected yet\./);
  assert.match(app, /enableButton\.disabled = true/);
  assert.doesNotMatch(app, /SUPABASE_SERVICE_ROLE_KEY|VAPID_PRIVATE_KEY|PUSH_DISPATCH_SECRET/);
});

test('RP-135 notification permission is requested only inside the explicit enable action', () => {
  const start = app.indexOf('async function enableBackgroundPushAlerts()');
  const end = app.indexOf('async function disableBackgroundPushAlerts()', start);
  assert.ok(start >= 0 && end > start);
  const enableFlow = app.slice(start, end);
  assert.match(enableFlow, /Notification\.requestPermission\(\)/);
  assert.match(app, /enable-background-push-btn.*addEventListener/);
  assert.match(app, /navigator\.serviceWorker\.ready/);
  assert.match(app, /registration\.pushManager\.subscribe/);
});

test('RP-135 installation token is random, local to the browser and never stored in plaintext server-side', () => {
  assert.match(app, /crypto\.getRandomValues\(new Uint8Array\(32\)\)/);
  assert.match(app, /PUSH_INSTALL_TOKEN_KEY = 'ummahsalah_push_installation_token_v1'/);
  assert.match(app, /localStorage\.setItem\(PUSH_INSTALL_TOKEN_KEY, token\)/);
  assert.match(app, /action: 'unsubscribe'/);
  assert.match(app, /localStorage\.removeItem\(PUSH_INSTALL_TOKEN_KEY\)/);
  assert.match(app, /schedule-prayer-reminders/);
});

test('RP-135 schedule uses the selected mosque timezone and DST-aware conversion', () => {
  assert.match(app, /function localPrayerDateTimeToUtc/);
  assert.match(app, /new Intl\.DateTimeFormat\('en-GB', \{[\s\S]*?timeZone: timezone/);
  assert.match(app, /for \(let day = 0; day < 7; day\+\+\)/);
  assert.match(app, /const dailyPrayers = \['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'\]/);
  assert.match(app, /mosque\.scheduleVerified !== false/);
  assert.match(app, /prayer_name: 'Jumuah'/);
  assert.match(scheduling, /Jumuah/);
  assert.match(migration, /'Jumuah'/);
});

test('RP-135 public push config exposes only VAPID public key and enforces exact app origin', () => {
  assert.match(pushConfig, /assertOrigin\(request\)/);
  assert.match(pushConfig, /vapidPublicKey\(privateJwk\)/);
  assert.match(pushConfig, /vapidPublicKey: publicKey/);
  assert.doesNotMatch(pushConfig, /jsonResponse\(request, \{[^}]*privateJwk/i);
  assert.match(config, /\[functions\.push-config\][\s\S]*?verify_jwt = false/);
});

test('RP-135 local browser reminders remain separate and existing notification control is preserved', () => {
  assert.match(app, /id="enable-browser-notif-btn"/);
  assert.match(app, /These are local browser reminders while UmmahSalah is open—not remote push alerts/);
  assert.match(app, /id="enable-background-push-btn"/);
  assert.match(app, /id="disable-background-push-btn"/);
});
