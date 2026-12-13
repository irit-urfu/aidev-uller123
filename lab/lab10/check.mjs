import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { preview } from 'vite';

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE_MODULE).href);
const release = JSON.parse(await readFile('public/data/routes.v1.json', 'utf8'));
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const card = (page) => page.locator('.route-card:visible');
const full = (page) => button(page, 'Показать все маршруты').click();
const nav = (page) => page.getByRole('link', { name: 'Избранное', exact: true }).click();
const detail = (page) => page.locator('main:visible h1, main h1:visible').filter({ visible: true }).last();
const partial = 'Общая сумма может быть неполной: часть цен неизвестна';
const temporary = 'Избранное работает временно и не сохранится после перезагрузки или закрытия вкладки';

async function openCard(page, index = 0) {
  const title = await card(page).nth(index).locator('h3').innerText();
  await card(page).nth(index).getByRole('link', { name: title, exact: true }).click();
  await page.getByRole('heading', { name: title, exact: true, level: 1 }).waitFor();
  return title;
}

async function route(page) {
  await page.goto(url);
  await button(page, 'Музеи').click();
  await page.getByRole('combobox').selectOption('descending');
  const id = await card(page).first().getAttribute('data-route-id');
  const chosen = release.routes.find(r => r.id === id);
  await openCard(page);
  assert(await page.locator('article').getByText('≈ ' + chosen.durationMinutes + ' мин', { exact: true }).isVisible());
  const stops = page.locator('ol > li:visible');
  assert.equal(await stops.count(), chosen.stops.length);
  for (const [i, stop] of chosen.stops.entries()) {
    const place = release.places.find(p => p.id === stop.placeId);
    const item = stops.nth(i);
    for (const text of [place.name, place.address, stop.description]) assert((await item.innerText()).includes(text));
    assert((await item.locator('img').getAttribute('src')).endsWith(stop.photoUrl));
    const map = item.getByRole('link', { name: 'Открыть в Яндекс Картах' });
    assert.equal(await map.getAttribute('href'), place.mapUrl);
    assert.equal(await map.getAttribute('target'), '_blank');
    const site = item.getByRole('link', { name: 'Сайт места' });
    assert.equal(await site.count(), place.websiteUrl ? 1 : 0);
    if (place.websiteUrl) assert.equal(await site.getAttribute('href'), place.websiteUrl);
  }
  await page.getByRole('link', { name: 'Вернуться в каталог' }).click();
  assert.equal(await button(page, 'Музеи').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('combobox').inputValue(), 'descending');
  assert.equal(await card(page).first().getAttribute('data-route-id'), id);
}

async function costs(page) {
  const examples = [[400, 50], [0, 0], [400, null], [0, null], [null, null], [0, 180]];
  const expected = ['450 ₽', 'Бесплатно', '400 ₽', '0 ₽', 'Общие расходы неизвестны', '180 ₽'];
  const doc = structuredClone(release);
  const known = rub => ({ kind: 'known', rub, sourceUrl: 'https://example.org/price', checkedOn: '2026-12-01' });
  for (let i = 0; i < examples.length; i++) {
    const r = doc.routes[i];
    r.distanceMeters = 1250;
    r.stops = examples[i].map((rub, j) => ({ ...r.stops[j], price: rub === null ? { kind: 'unknown' } : known(rub) }));
  }
  const long = doc.routes[6];
  long.stops = Array.from({ length: 10 }, (_, i) => structuredClone(long.stops[i % long.stops.length]));
  while (doc.routes.length < 30) doc.routes.push({ ...long, recommended: false, id: 'TEST-' + doc.routes.length, title: 'Тестовая прогулка ' + doc.routes.length });
  await page.route('**/data/routes.v1.json', req => req.fulfill({ json: doc }));
  await page.goto(url);
  await full(page);
  assert.equal(await card(page).count(), 30);
  for (const [i, r] of doc.routes.slice(0, 7).entries()) {
    await page.getByRole('link', { name: r.title, exact: true }).click();
    await page.getByRole('heading', { name: r.title, level: 1 }).waitFor();
    assert.equal(await page.locator('ol > li:visible').count(), i === 6 ? 10 : 2);
    if (i < 6) {
      const area = page.getByRole('region', { name: 'Расходы на одного человека' });
      assert((await area.innerText()).includes(expected[i]));
      assert.equal((await area.innerText()).includes(partial), i === 2 || i === 3);
      if (i === 1 || i === 4) assert(!(await area.innerText()).includes('₽'));
      assert(await page.getByText('1,3 км', { exact: true }).last().isVisible());
      for (const [j, value] of examples[i].entries()) {
        const row = page.locator('ol > li:visible').nth(j);
        assert((await row.innerText()).includes(value === null ? 'Цена неизвестна' : value === 0 ? 'Бесплатно' : value + ' ₽'));
        assert.equal(await row.getByRole('link', { name: 'Источник цены' }).count(), value === null ? 0 : 1);
        if (value !== null) {
          assert((await row.innerText()).includes('01.12.2026'));
          assert.equal(await row.getByRole('link', { name: 'Источник цены' }).getAttribute('target'), '_blank');
        }
      }
    }
    await page.getByRole('link', { name: 'Вернуться в каталог' }).click();
  }
}

async function retry(page) {
  const chosen = release.routes[0];
  let failures = 2;
  await page.route('**/data/routes.v1.json', req => failures-- > 0 ? req.fulfill({ status: 503 }) : req.fulfill({ json: release }));
  await page.goto(url + '#route/' + encodeURIComponent(chosen.id));
  const failed = page.getByText('Не удалось открыть маршрут', { exact: true });
  await failed.waitFor();
  await button(page, 'Повторить').click();
  await failed.waitFor();
  await button(page, 'Повторить').click();
  await page.getByRole('heading', { name: chosen.title, level: 1 }).waitFor();
  await page.goto(url + '#route/missing');
  await failed.waitFor();
  await page.getByRole('link', { name: 'Вернуться в каталог' }).click();
  await card(page).first().waitFor();
}

async function favorites(page, blocked) {
  if (blocked) await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('Test quota', 'QuotaExceededError'); }; });
  await page.goto(url);
  await full(page);
  const first = card(page).first();
  const title = await first.locator('h3').innerText();
  await first.getByRole('button', { name: /избранное/i }).click();
  await openCard(page, 1);
  const second = await detail(page).innerText();
  await page.getByRole('button', { name: /в избранное/i }).click();
  if (blocked) await page.getByText(temporary, { exact: true }).waitFor();
  await nav(page);
  assert.deepEqual(await card(page).locator('h3').allTextContents(), [second, title]);
  await openCard(page);
  await page.getByRole('link', { name: 'Вернуться в избранное' }).click();
  await card(page).first().getByRole('button', { name: /из избранного/i }).click();
  assert.deepEqual(await card(page).locator('h3').allTextContents(), [title]);
  await page.reload();
  await page.getByRole('heading', { name: 'Избранное', level: 1 }).waitFor();
  if (!blocked) {
    await card(page).first().waitFor();
    assert.deepEqual(await card(page).locator('h3').allTextContents(), [title]);
    await card(page).first().getByRole('button', { name: /из избранного/i }).click();
  }
  await page.getByText('Здесь пока нет сохранённых прогулок', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Выбрать маршрут' }).click();
  await card(page).first().waitFor();
  assert.equal(await card(page).count(), 6);
}

try {
  for (const channel of (process.argv[2] || 'chrome,msedge').split(',')) {
    const browser = await chromium.launch({ channel });
    try {
      for (const [name, run] of Object.entries({route, costs, retry, favorites: p => favorites(p, false), temporary: p => favorites(p, true)})) {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
        page.setDefaultTimeout(3500);
        try {
          await run(page);
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          console.log('PASS', channel, browser.version(), name);
        } catch (error) {
          console.error('FAIL', channel, name, error.message);
          process.exitCode = 1;
        } finally { await page.context().close(); }
      }
    } finally { await browser.close(); }
  }
} finally { await server.close(); }

