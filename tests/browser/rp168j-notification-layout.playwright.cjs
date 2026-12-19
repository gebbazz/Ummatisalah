const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = process.cwd();
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  const target = path.resolve(root, '.' + pathname);
  if (target !== root && !target.startsWith(root + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  const file = path.join(target, path.basename(target) === '' ? 'index.html' : '');
  const actual = fs.existsSync(target) && fs.statSync(target).isDirectory() ? path.join(target, 'index.html') : target;
  if (!fs.existsSync(actual) || !fs.statSync(actual).isFile()) {
    res.writeHead(404).end('Not found');
    return;
  }
  const ext = path.extname(actual);
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
  res.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream' });
  fs.createReadStream(actual).pipe(res);
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.on('pageerror', error => console.error('PAGE ERROR:', error.message));
  try {
    await page.goto('http://127.0.0.1:' + address.port + '/index.html', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    const section = page.locator('#view-notifications');
    if (!(await section.count())) throw new Error('Notifications tab not found');
    await section.evaluate(el => el.classList.remove('hidden'));
    for (const width of [1440, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.waitForTimeout(150);
      const launcherLayout = await page.locator('#rafiki-fab').evaluate(button => {
        const header = button.closest('header');
        const rect = button.getBoundingClientRect();
        const overlapsHeaderControl = Array.from(header.querySelectorAll('button,select'))
          .filter(other => other !== button)
          .some(other => {
            const r = other.getBoundingClientRect();
            return rect.left < r.right && rect.right > r.left && rect.top < r.bottom && rect.bottom > r.top;
          });
        return {
          inHeaderFlow: !!header && getComputedStyle(button).position !== 'fixed',
          overlapsHeaderControl
        };
      });
      assert.equal(launcherLayout.inHeaderFlow, true, 'Rafiki launcher must remain in normal header layout at ' + width);
      assert.equal(launcherLayout.overlapsHeaderControl, false, 'Rafiki launcher must not overlap header controls at ' + width);
      const result = await section.evaluate(el => {
        const grid = el.querySelector(':scope > .grid');
        const cards = Array.from(grid.children).slice(0, 2);
        return {
          sectionWidth: el.clientWidth,
          sectionScrollWidth: el.scrollWidth,
          documentWidth: document.documentElement.scrollWidth,
          gridColumns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
          cards: cards.map(card => ({
            width: card.clientWidth,
            scrollWidth: card.scrollWidth,
            left: card.getBoundingClientRect().left,
            right: card.getBoundingClientRect().right
          }))
        };
      });
      assert.equal(result.cards.length, 2, 'both notification cards must exist at ' + width);
      for (const card of result.cards) {
        assert.ok(card.scrollWidth <= card.width + 1, 'notification card overflow at ' + width + ': ' + JSON.stringify(card));
      }
      assert.ok(result.sectionScrollWidth <= result.sectionWidth + 1, 'notification section overflow at ' + width + ': ' + JSON.stringify(result));
      if (width >= 1024) assert.equal(result.gridColumns, 12, 'desktop grid should use 12 columns');
      else assert.equal(result.gridColumns, 1, 'tablet/mobile grid should stack');
      await page.screenshot({ path: 'rp168j-notifications-' + width + '.png', fullPage: false });
      console.log(JSON.stringify({ width, ...result }));
    }
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exit(1); });
