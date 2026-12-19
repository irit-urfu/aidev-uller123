import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { preview } from 'vite';
const { default: puppeteer } = await import(pathToFileURL(process.env.PUPPETEER_CORE_MODULE).href);
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const base = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
const profile = await mkdtemp(join(tmpdir(), 'ekb-firefox-'));
const select = '.route-card .save-walk';
async function open(run) {
  const browser = await puppeteer.launch({browser:'firefox', executablePath:process.env.FIREFOX_TEST_EXE, userDataDir:profile, headless:true});
  try {
    const [page] = await browser.pages();
    await page.goto(base);
    await page.waitForSelector(select, {visible:true});
    await run(page, browser);
  } finally { await browser.close(); }
}
try {
  await open(async (page, browser) => {
    console.log(await browser.version());
    assert.equal((await page.$$('.route-card')).length, 6);
    await page.click('.topic');
    assert.equal(await page.$eval('.topic', node => node.getAttribute('aria-pressed')), 'true');
    await page.select('select', 'descending');
    await page.click('.show-all');
    assert.equal((await page.$$('.route-card')).length, 20);
    const id = await page.$eval('.route-card', node => node.dataset.routeId);
    await page.click('.route-card h3 a');
    await page.waitForSelector('article .place-links a', {visible:true});
    assert.equal(await page.$eval('article .place-links a', node => node.target), '_blank');
    assert((await page.$eval('article h2', node => node.textContent)).includes('Расходы'));
    await page.click('article .save-walk');
    await page.click('nav a[href="#favorites"]');
    await page.waitForSelector('#walk-screen .route-card', {visible:true});
    assert.equal(await page.$eval('#walk-screen .route-card', node => node.dataset.routeId), id);
    await page.click('#walk-screen .save-walk');
    await page.waitForFunction(() => document.querySelector('#walk-screen').textContent.includes('Здесь пока нет сохранённых прогулок'));
  });
  console.log('PASS Firefox catalog, route, costs, favorites');
  const pressed = page => page.$eval(select, node => node.getAttribute('aria-pressed'));
  for (let i = 0; i < 5; i++) {
    await open(async page => {
      assert.equal(await pressed(page), 'false');
      await page.click(select); await page.reload(); await page.waitForSelector(select);
      assert.equal(await pressed(page), 'true');
    });
    await open(async page => {
      assert.equal(await pressed(page), 'true'); await page.click(select);
      assert.equal(await pressed(page), 'false');
    });
  }
  await open(async page => assert.equal(await pressed(page), 'false'));
  console.log('PASS Firefox 5 persistent browser cycles');
} finally { await server.close(); }
