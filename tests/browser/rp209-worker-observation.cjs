'use strict';
const { setTimeout: delay } = require('node:timers/promises');
const { performance } = require('node:perf_hooks');

// Executed in the browser. One by-value string contains one simultaneous
// registration/controller/title observation; slow lookups are bounded.
async function observe(expectedScript) {
  let timer;
  const registration = await Promise.race([
    navigator.serviceWorker.getRegistration(location.href),
    new Promise(resolve => { timer = setTimeout(() => resolve(null), 1000); })
  ]).finally(() => clearTimeout(timer));
  const workerReady = !!registration?.active && registration.active.state === 'activated' &&
    registration.active.scriptURL === expectedScript;
  const controller = navigator.serviceWorker.controller?.scriptURL === expectedScript;
  return JSON.stringify({ workerReady, controller, title: document.title });
}
async function waitForControlledSnapshot(page, expectedScript, { timeout = 20000, interval = 250 } = {}) {
  const deadline = performance.now() + timeout;
  const expired = () => new Error('Offline worker readiness deadline exceeded');
  while (performance.now() < deadline) {
    let timer;
    try {
      const raw = await Promise.race([
        page.evaluate(observe, expectedScript),
        new Promise((_, reject) => { timer = setTimeout(() => reject(expired()), Math.max(0, deadline - performance.now())); })
      ]);
      let snapshot;
      if (typeof raw === 'string') {
        try { snapshot = JSON.parse(raw); } catch { /* incomplete observation */ }
      }
      if (snapshot?.workerReady === true && snapshot.controller === true &&
          typeof snapshot.title === 'string' && /UmmahSalah/i.test(snapshot.title) &&
          performance.now() < deadline) return snapshot;
    } catch (error) {
      if (!/execution context was destroyed|cannot find context|context destroyed/i.test(String(error))) throw error;
    } finally { clearTimeout(timer); }
    await delay(Math.max(0, Math.min(interval, deadline - performance.now())));
  }
  throw expired();
}
module.exports = { waitForControlledSnapshot, observe };
