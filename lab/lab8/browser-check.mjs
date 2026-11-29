import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const baseUrl = process.argv[2];
const evidence = process.argv[3];
const modulePath = process.env.PLAYWRIGHT_CORE_MODULE;
assert(modulePath && baseUrl, 'Укажите PLAYWRIGHT_CORE_MODULE и URL dev-сервера.');
const { chromium } = await import(pathToFileURL(modulePath).href);
const dimensions = [[360, 800], [390, 844], [768, 1024], [1366, 768], [1920, 1080]];
if (evidence) await mkdir(evidence, { recursive: true });

function ordered(values, descending = false) {
  return values.every((value, index) => index === 0 || (descending
    ? values[index - 1] >= value
    : values[index - 1] <= value));
}

async function visible(locator, label) {
  await locator.waitFor({ state: 'visible' });
  assert.equal(await locator.isVisible(), true, label);
}

for (const channel of ['chrome', 'msedge']) {
  const browser = await chromium.launch({ channel, headless: true });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  try {
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    const grid = page.locator('.route-grid li');
    const durations = () => grid.evaluateAll((cards) => cards.map((card) => Number(card.dataset.duration)));
    const ids = () => grid.evaluateAll((cards) => cards.map((card) => card.dataset.routeId));
    const groups = page.getByRole('group', { name: 'Темы прогулок' });
    const theme = (text) => groups.locator('button').filter({ hasText: new RegExp(`^${text}$`) });
    const museums = theme('Музеи');
    const architecture = theme('Архитектура');
    const sort = page.getByRole('combobox', { name: 'Сортировка по длительности' });
    const showAll = page.getByRole('button', { name: 'Показать все маршруты' });

    console.log(`Браузер: ${channel} ${browser.version()}`);
    await visible(page.getByRole('heading', { name: 'Рекомендации' }), 'Начальные рекомендации');
    assert.equal(await grid.count(), 6);
    assert.equal(await sort.inputValue(), 'ascending');
    assert(ordered(await durations()));
    assert.deepEqual(await groups.locator('button').allTextContents(),
      ['Архитектура', 'Необычные места', 'Еда', 'Спокойная прогулка', 'Музеи']);
    assert.equal(await page.locator('.hero-image').evaluate((image) => image.naturalWidth > 0), true);
    if (channel === 'chrome' && evidence) {
      await page.setViewportSize({ width: 1366, height: 920 });
      await page.screenshot({ path: join(evidence, 'catalog-desktop.png') });
      await page.setViewportSize({ width: 1366, height: 768 });
    }

    await museums.click();
    assert.equal(await groups.getByRole('button', { name: 'Музеи', exact: true }).count(), 1);
    assert.equal(await museums.getAttribute('aria-pressed'), 'true');
    assert.equal(await grid.count(), 7);
    await architecture.click();
    const matching = await ids();
    assert(matching.length > 7 && matching.length < 20);
    assert.equal(matching.length, new Set(matching).size);
    await sort.selectOption('descending');
    assert(ordered(await durations(), true));
    await showAll.click();
    assert.equal(await grid.count(), 20);
    assert.equal(await museums.getAttribute('aria-pressed'), 'true');
    assert.equal(await architecture.getAttribute('aria-pressed'), 'true');
    assert.equal(await sort.inputValue(), 'descending');
    await visible(page.getByText('Показаны все маршруты, фильтр по интересам выключен'), 'Отключение фильтра');
    await architecture.click();
    assert.equal(await grid.count(), 7);
    await showAll.click();
    await museums.click();
    assert.equal(await grid.count(), 6);
    assert(ordered(await durations(), true));
    console.log('Демо: 6 рекомендаций, 7 музеев, объединение без дублей, 20 во всей выдаче, сортировка и возврат сохраняются.');

    for (const [width, height] of dimensions) {
      await page.setViewportSize({ width, height });
      const layout = await page.evaluate(() => {
        const controls = [...document.querySelectorAll('.filters button, .filters select')];
        return {
          width: document.documentElement.scrollWidth,
          controls: controls.map((element) => {
            const rect = element.getBoundingClientRect();
            return { left: rect.left, right: rect.right, width: rect.width, height: rect.height };
          }),
        };
      });
      assert.equal(layout.width, width);
      assert(layout.controls.every((rect) => rect.left >= 0 && rect.right <= width));
      if (width <= 390) assert(layout.controls.every((rect) => rect.width >= 44 && rect.height >= 44));
    }
    console.log('Компоновка: 360×800, 390×844, 768×1024, 1366×768, 1920×1080. Контролы в пределах окна, на мобильных ≥44×44 px.');

    await page.reload({ waitUntil: 'networkidle' });
    await page.keyboard.press('Tab');
    assert.equal(await architecture.evaluate((element) => document.activeElement === element), true);
    assert.equal(await architecture.evaluate((element) => getComputedStyle(element).outlineWidth), '3px');
    await page.keyboard.press('Space');
    assert.equal(await architecture.getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    assert.equal(await architecture.evaluate((element) => document.activeElement === element), true);
    for (let index = 0; index < 5; index += 1) await page.keyboard.press('Tab');
    assert.equal(await sort.evaluate((element) => document.activeElement === element), true);
    await page.keyboard.press('End');
    assert.equal(await sort.inputValue(), 'descending');
    await page.keyboard.press('Tab');
    assert.equal(await showAll.evaluate((element) => document.activeElement === element), true);
    await page.keyboard.press('Enter');
    assert.equal(await grid.count(), 20);
    console.log('Клавиатура: Tab/Shift+Tab, видимый фокус, Space выбирает тему, End меняет сортировку, Enter показывает все маршруты.');

    const minimum = await page.evaluate(() => {
      const selectors = ['.brand', '.hero h1', '.hero p', '.topic', '.topic[aria-pressed=true]',
        '.sort-control', '.show-all', '.results-heading h2', '.results-count', '.route-card h3',
        '.route-topics', '.route-description', '.route-metrics'];
      function rgb(text) { return text.match(/[\d.]+/g).map(Number); }
      function luminance([r, g, b]) {
        const linear = [r, g, b].map((value) => {
          const channel = value / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
      }
      return Math.min(...selectors.map((selector) => {
        const text = document.querySelector(selector);
        const foreground = luminance(rgb(getComputedStyle(text).color));
        let element = text;
        let background = rgb(getComputedStyle(element).backgroundColor);
        while (background[3] === 0) {
          element = element.parentElement;
          background = rgb(getComputedStyle(element).backgroundColor);
        }
        const backdrop = luminance(background);
        return (Math.max(foreground, backdrop) + 0.05) / (Math.min(foreground, backdrop) + 0.05);
      }));
    });
    assert(minimum >= 4.5);
    console.log(`Контраст выборки видимых текстов и элементов фильтра: минимум ${minimum.toFixed(2)}:1.`);

    await page.setViewportSize({ width: 390, height: 844 });
    await museums.click();
    if (channel === 'chrome' && evidence) {
      await page.setViewportSize({ width: 390, height: 1060 });
      await page.screenshot({ path: join(evidence, 'catalog-mobile.png') });
    }
    await page.setViewportSize({ width: 1366, height: 768 });
    const zoom = await page.evaluate(() => {
      document.documentElement.style.zoom = '200%';
      const controls = [...document.querySelectorAll('.filters button, .filters select')];
      const right = Math.max(...controls.map((element) => element.getBoundingClientRect().right));
      return { content: document.documentElement.scrollWidth, width: window.innerWidth, right };
    });
    assert(zoom.content <= zoom.width && zoom.right <= zoom.width);
    await page.evaluate(() => { document.documentElement.style.zoom = ''; });
    console.log('Эмуляция 200% через CSS zoom: фильтры укладываются по ширине.');

    await page.evaluate(async () => {
      const { mountCatalog } = await import('/src/app/catalog-view.ts');
      const { synEmpty } = await import('/tests/catalog/fixtures.ts');
      mountCatalog(document.querySelector('#catalog'), synEmpty);
    });
    await museums.click();
    await visible(page.getByText('По выбранным интересам маршрутов не найдено'), 'Пустая выдача');
    assert.equal(await grid.count(), 0);
    await theme('Еда').click();
    assert.equal(await grid.count(), 25);
    await theme('Еда').click();
    assert.equal(await grid.count(), 0);
    await showAll.click();
    assert.equal(await grid.count(), 30);
    assert.equal(await museums.getAttribute('aria-pressed'), 'true');
    console.log('SYN-EMPTY: точный текст пустой выдачи, восстановление через тему и через весь каталог (30).');
    assert.deepEqual(errors, []);
    console.log('Ошибок JavaScript в браузере: 0.');
  } finally {
    await browser.close();
  }
}
