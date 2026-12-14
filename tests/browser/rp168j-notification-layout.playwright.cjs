const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.on('pageerror', error => console.error('PAGE ERROR:', error.message));
  try {
    await page.goto('file://' + path.resolve('index.html'), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    const section = page.locator('#view-notifications');
    if (!(await section.count())) throw new Error('Notifications tab not found');
    await section.evaluate(el => el.classList.remove('hidden'));
    for (const width of [1440, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.waitForTimeout(150);
      const result = await section.evaluate(el => {
        const grid = el.querySelector(':scope > .grid');
        const cards = Array.from(grid.children).slice(0, 2);
        return {
          sectionWidth: el.clientWidth,
          sectionScrollWidth: el.scrollWidth,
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
  }
})().catch(error => { console.error(error); process.exit(1); });
