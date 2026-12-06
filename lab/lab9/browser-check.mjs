import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer as createViteServer } from 'vite';

const modulePath = process.env.PLAYWRIGHT_CORE_MODULE;
assert(modulePath, 'Укажите PLAYWRIGHT_CORE_MODULE.');
const { chromium } = await import(pathToFileURL(modulePath).href);
const channels = process.argv[2] ? process.argv[2].split(',') : ['chrome', 'msedge'];
const evidence = process.argv[3];
if (evidence) await mkdir(evidence, { recursive: true });

const documentName = 'routes.v1.json';
const endpointGlob = `**/data/${documentName}`;
const file = new URL(`../../public/data/${documentName}`, import.meta.url);
const real = JSON.parse(await readFile(file, 'utf8'));
const testData = real.routes.map((route) => {
  const topics = route.topics.filter((topic) => topic !== 'museums');
  return { ...route, topics: topics.length ? topics : ['calm'] };
});
const empty = {
  ...real,
  routes: testData.concat(Array.from({ length: 10 }, (_, index) => ({
    ...testData[index],
    id: `SYN-${index + 21}`,
    title: `Испытательный маршрут ${index + 21}`,
    topics: ['food'],
    recommended: false,
  }))),
};

const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0 }, clearScreen: false });
await vite.listen();
const dev = `http://127.0.0.1:${vite.httpServer.address().port}/`;
const built = resolve('dist');
const builtPrefix = '/nested/ekb/';
const mediaTypes = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
};
const bundle = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    assert(url.pathname.startsWith(builtPrefix));
    const file = resolve(built, decodeURIComponent(url.pathname.slice(builtPrefix.length)) || 'index.html');
    const subpath = relative(built, file);
    assert(!subpath.startsWith('..') && !subpath.includes(':'));
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': mediaTypes[extname(file)] ?? 'application/octet-stream' });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});
await new Promise((resolve) => bundle.listen(0, '127.0.0.1', resolve));
const production = `http://127.0.0.1:${bundle.address().port}${builtPrefix}`;

const firstStatus = 'Загружаем маршруты…';
const failedStatus = 'Не удалось загрузить маршруты';
const emptyStatus = 'По выбранным интересам маршрутов не найдено';
const status = (page) => page.locator('.catalog-status');
const cards = (page) => page.locator('.route-card');
const museum = (page) => page.getByRole('button', { name: 'Музеи', exact: true });
const sorter = (page) => page.getByRole('combobox', { name: 'Сортировка по длительности' });
const showAll = (page) => page.getByRole('button', { name: 'Показать все маршруты' });
const retry = (page) => page.getByRole('button', { name: 'Повторить', exact: true });

async function durations(page) {
  return cards(page).evaluateAll((items) => items.map((item) => Number(item.dataset.duration)));
}

function isSorted(numbers, descending) {
  return numbers.every((value, index) => index === 0 || (descending
    ? numbers[index - 1] >= value
    : numbers[index - 1] <= value));
}

async function initialAndBuilt(page) {
  const received = new Map();
  page.on('response', (response) => received.set(new URL(response.url()).pathname, response.status()));
  const started = performance.now();
  await page.goto(production, { waitUntil: 'domcontentloaded' });
  await cards(page).first().waitFor();
  console.log(`Локально, от начала навигации до первой карточки: ${Math.round(performance.now() - started)} мс.`);
  await page.waitForLoadState('networkidle');
  assert.equal(received.get(`${builtPrefix}data/${documentName}`), 200, 'В сборке загружается статический JSON в подпапке');
  assert.equal(await page.locator('#results-title').textContent(), 'Рекомендации');
  assert.equal(await cards(page).count(), 6);
  assert.equal(await sorter(page).inputValue(), 'ascending');
  assert(isSorted(await durations(page), false));
  assert.equal(await page.locator('.route-photo').evaluateAll((images) => images
    .filter((image) => image.complete).every((image) => image.naturalWidth > 0)), true);
  assert([...received].some(([path, code]) => path.startsWith(`${builtPrefix}images/`) && code === 200));
  assert.equal(await page.locator('.hero-image').evaluate((image) => image.naturalWidth > 0), true);
  await showAll(page).click();
  assert.equal(await cards(page).count(), 20);
  const covers = page.locator('.route-photo');
  assert.equal(await covers.count(), 20);
  for (const cover of await covers.all()) {
    await cover.scrollIntoViewIfNeeded();
    assert(await cover.evaluate(async (image) => {
      await image.decode();
      return image.naturalWidth > 0;
    }));
  }
  console.log('Декодированы обложки всех 20 маршрутов из сборки.');
}

async function retryScenario(page, channel) {
  let releaseFirst;
  const hold = new Promise((resolve) => { releaseFirst = resolve; });
  let releaseRetry;
  const holdRetry = new Promise((resolve) => { releaseRetry = resolve; });
  let attempts = 0;
  await page.route(endpointGlob, async (intercepted) => {
    attempts += 1;
    if (attempts === 1) await hold;
    if (attempts === 2) await holdRetry;
    if (attempts <= 2) await intercepted.fulfill({ status: 503, body: 'test outage' });
    else await intercepted.continue();
  });
  try {
    await page.goto(dev, { waitUntil: 'domcontentloaded' });
    await museum(page).waitFor();
    assert.equal(await status(page).textContent(), firstStatus);
    assert.equal(await page.locator('.route-skeleton').count(), 3);
    assert.equal(await museum(page).isEnabled(), true);
    await museum(page).click();
    await sorter(page).selectOption('descending');
    await showAll(page).click();

    releaseFirst();
    await page.getByText(failedStatus, { exact: true }).waitFor();
    assert.equal(await retry(page).isEnabled(), true);
    assert.equal(await cards(page).count(), 0);
    assert.equal(await status(page).textContent(), failedStatus);
    assert.equal(await page.getByText(emptyStatus, { exact: true }).count(), 0);

    if (channel === 'chrome' && evidence) await page.screenshot({ path: join(evidence, 'catalog-error.png') });
    await retry(page).focus();
    await page.keyboard.press('Enter');
    await page.getByText(firstStatus, { exact: true }).waitFor();
    releaseRetry();
    await page.getByText(failedStatus, { exact: true }).waitFor();
    assert.equal(attempts, 2);
    assert.equal(await retry(page).evaluate((element) => document.activeElement === element), true);
    assert.equal(await museum(page).getAttribute('aria-pressed'), 'true');
    assert.equal(await sorter(page).inputValue(), 'descending');

    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'Все маршруты', exact: true }).waitFor();
    assert.equal(await retry(page).isVisible(), false);
    assert.equal(await museum(page).getAttribute('aria-pressed'), 'true');
    assert.equal(await sorter(page).inputValue(), 'descending');
    assert.equal(await cards(page).count(), 20);
    assert(isSorted(await durations(page), true));
    assert.equal(await page.locator('#results-title').evaluate((element) => document.activeElement === element), true);
    assert.equal(attempts, 3);
  } finally {
    releaseFirst();
    releaseRetry();
  }
}

async function noMatchingRoutes(page) {
  await page.route(endpointGlob, (intercepted) => intercepted.fulfill({ status: 200, json: empty }));
  await page.goto(dev, { waitUntil: 'networkidle' });
  await museum(page).click();
  assert.equal(await status(page).textContent(), emptyStatus);
  assert.equal(await cards(page).count(), 0);
  assert.equal(await retry(page).isVisible(), false);
  await showAll(page).click();
  assert.equal(await cards(page).count(), 30);
  assert.equal(await museum(page).getAttribute('aria-pressed'), 'true');
}

function synthesizeCatalog(fixture) {
  const places = Array.from({ length: 10 }, (_, index) => {
    const id = `place-${index + 1}`;
    return {
      id, name: `Синтетическое место ${index + 1}`, address: 'Тестовый адрес',
      mapUrl: `https://test.example/${id}`, websiteUrl: null,
    };
  });
  return {
    version: 1,
    places,
    routes: [...fixture.routes].reverse().map((route) => {
      const count = route.id === 'R03' ? 10 : route.id === 'R05' ? 3 : 2;
      return {
        ...route,
        description: 'Маршрут только для синтетической проверки',
        coverUrl: 'images/square-verified.jpg',
        distanceMeters: 1000,
        stops: places.slice(0, count).map((place) => ({
          placeId: place.id,
          description: 'Синтетическая остановка',
          photoUrl: 'images/square-verified.jpg',
          price: { kind: 'unknown' },
        })),
      };
    }),
  };
}

async function catalogRegression(page) {
  const { syn30, synTie } = await import('../../tests/catalog/fixtures.ts');
  let servedCatalog = synthesizeCatalog(syn30);
  await page.route(endpointGlob, (intercepted) => intercepted.fulfill({ status: 200, json: servedCatalog }));
  const ids = () => cards(page).evaluateAll((items) => items.map((item) => item.dataset.routeId));
  const architecture = page.getByRole('button', { name: 'Архитектура', exact: true });

  await page.goto(dev, { waitUntil: 'networkidle' });
  assert.deepEqual(await ids(), ['R02', 'R01', 'R05', 'R03', 'R06']);
  await sorter(page).selectOption('descending');
  assert.deepEqual(await ids(), ['R06', 'R03', 'R01', 'R05', 'R02']);
  await museum(page).click();
  await architecture.click();
  assert.deepEqual(await ids(), ['R06', 'R01', 'R05']);
  assert.equal(await architecture.getAttribute('aria-pressed'), 'true');
  assert.equal(await museum(page).getAttribute('aria-pressed'), 'true');
  await sorter(page).selectOption('ascending');
  assert.deepEqual(await ids(), ['R01', 'R05', 'R06']);
  await architecture.click();
  assert.deepEqual(await ids(), ['R01', 'R06']);
  await showAll(page).click();
  assert.equal(await cards(page).count(), 30);
  assert(isSorted(await durations(page), false));
  await sorter(page).selectOption('descending');
  assert(isSorted(await durations(page), true));
  assert((await ids()).indexOf('R01') < (await ids()).indexOf('R05'));
  await museum(page).click();
  assert.deepEqual(await ids(), ['R06', 'R03', 'R01', 'R05', 'R02']);

  servedCatalog = synthesizeCatalog(synTie);
  await page.reload({ waitUntil: 'networkidle' });
  await showAll(page).click();
  assert((await ids()).indexOf('R01') < (await ids()).indexOf('R05'));
  await sorter(page).selectOption('descending');
  assert((await ids()).indexOf('R01') < (await ids()).indexOf('R05'));
}


async function mobileLayout(page) {
  await page.route(endpointGlob, (intercepted) => intercepted.fulfill({ status: 503, body: 'test outage' }));
  await page.goto(dev, { waitUntil: 'networkidle' });
  assert.equal(await status(page).textContent(), failedStatus);
  for (const [width, height] of [[360, 800], [390, 844], [768, 1024], [1366, 768], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    const bounds = await retry(page).boundingBox();
    assert(bounds && bounds.x >= 0 && bounds.width + bounds.x <= width);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    if (width <= 390) assert(bounds.width >= 44 && bounds.height >= 44);
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  assert(await page.evaluate(() => {
    document.documentElement.style.zoom = '200%';
    const control = document.querySelector('.retry');
    return control.getBoundingClientRect().right <= window.innerWidth;
  }));
  const contrast = await page.locator('.catalog-status.is-error').evaluate((element) => {
    function luminance(css) {
      const rgb = css.match(/\d+/g).slice(0, 3).map((value) => Number(value) / 255)
        .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    }
    const { color, backgroundColor } = getComputedStyle(element);
    const values = [luminance(color), luminance(backgroundColor)].sort((a, b) => b - a);
    return (values[0] + 0.05) / (values[1] + 0.05);
  });
  assert(contrast >= 4.5);
  console.log(`Контраст текста ошибки: ${contrast.toFixed(2)}:1, масштаб проверен через CSS zoom.`);
}

const activeChecks = [
  ['Штатный запуск из подпапки и полный каталог', initialAndBuilt],
  ['Две ошибки и успешный повтор с сохранённым контекстом', retryScenario],
  ['Успешная загрузка SYN-EMPTY и восстановление выдачи на 30 маршрутах', noMatchingRoutes],
  ['SYN-30 и SYN-TIE через HTTP: мультивыбор и сортировка во всех режимах', catalogRegression],
];
const activeFailures = [];
try {
  for (const channel of channels) {
    const browser = await chromium.launch({ channel, headless: true });
    try {
      console.log(`Windows, ${channel} ${browser.version()}, Playwright Core 1.65.1.`);
      for (const [name, check] of [...activeChecks, ['Мобильная компоновка и доступность ошибки', mobileLayout]]) {
        const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
        page.setDefaultTimeout(4500);
        const uncaught = [];
        page.on('pageerror', (error) => uncaught.push(error.message));
        try {
          await check(page, channel);
          assert.deepEqual(uncaught, []);
          console.log(`PASS: ${name}`);
        } catch (error) {
          activeFailures.push(`${channel}: ${name}`);
          console.log(`FAIL: ${name}. ${error.name}: ${error.message}`);
        } finally {
          await page.close();
        }
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  await vite.close();
  await new Promise((resolve) => bundle.close(resolve));
}
assert.deepEqual(activeFailures, [], 'Браузерные проверки');
