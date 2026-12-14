const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const output = path.resolve('rp168k-artifacts');
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  try {
    await page.goto('file://' + path.resolve('index.html'), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    const widths = [1440, 1024, 768, 430, 414, 390, 375, 360, 320];
    const report = {
      candidate: 'RP-168K diagnostic on complete RP-168J source',
      widths: [],
      pageErrors
    };
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(200);
      const metrics = await page.evaluate(() => {
        const root = document.documentElement;
        const body = document.body;
        const vw = root.clientWidth;
        const visible = el => {
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) !== 0 && r.width > 0 && r.height > 0;
        };
        const clipChain = el => {
          const chain = [];
          for (let p = el.parentElement; p && p !== body; p = p.parentElement) {
            const cs = getComputedStyle(p);
            if (/(auto|scroll|hidden|clip)/.test(cs.overflowX)) {
              chain.push({ tag:p.tagName.toLowerCase(), id:p.id || null, cls:(typeof p.className === 'string' ? p.className : '').slice(0,100), overflowX:cs.overflowX });
            }
          }
          return chain;
        };
        const offenders = [...body.querySelectorAll('*')].filter(visible).map(el => {
          const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
          const clips = clipChain(el);
          return {
            tag: el.tagName.toLowerCase(), id: el.id || null,
            cls: (typeof el.className === 'string' ? el.className : '').slice(0,160),
            text: (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g,' ').slice(0,90),
            left: +r.left.toFixed(1), right: +r.right.toFixed(1),
            width: +r.width.toFixed(1), scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth, position: cs.position,
            overflowX: cs.overflowX, clipAncestors: clips
          };
        }).filter(x => x.left < -1 || x.right > vw + 1)
          .sort((a,b) => Math.max(b.right-vw,-b.left) - Math.max(a.right-vw,-a.left));
        return {
          viewport: vw,
          documentScrollWidth: root.scrollWidth,
          bodyScrollWidth: body.scrollWidth,
          documentClientWidth: root.clientWidth,
          rootOverflow: root.scrollWidth - root.clientWidth,
          uncontainedCandidates: offenders.filter(x => x.clipAncestors.length === 0).slice(0,50),
          containedCandidates: offenders.filter(x => x.clipAncestors.length > 0).slice(0,20)
        };
      });
      report.widths.push(metrics);
      await page.screenshot({ path: path.join(output, 'viewport-' + width + '.png'), fullPage: true });
      console.log('RP168K_OVERFLOW_REPORT ' + JSON.stringify(metrics));
    }
    report.pageErrors = pageErrors;
    fs.writeFileSync(path.join(output, 'overflow-report.json'), JSON.stringify(report, null, 2));
    const overflowing = report.widths.filter(item => item.rootOverflow > 1);
    if (overflowing.length) throw new Error('Page-level horizontal overflow detected: ' + overflowing.map(item => item.viewport + 'px viewport => ' + item.documentScrollWidth + 'px document').join('; '));
    if (pageErrors.length) throw new Error('Page errors occurred: ' + pageErrors.join(' | '));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
