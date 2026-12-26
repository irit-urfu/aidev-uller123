import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { preview } from 'vite';

const { launch } = await import(pathToFileURL(process.env.PUPPETEER_CORE_MODULE).href);
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  browser = await launch({ executablePath: process.env.CHROME_BIN });
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
  const save = await page.waitForSelector('#catalog .save-walk');
  await save.click();
  await page.click('nav a[href="#favorites"]');
  const previewControl = '#walk-screen .stop-preview summary';
  await page.waitForSelector(previewControl);
  await page.click(previewControl);

  for (const [width, height] of [[360, 800], [390, 844], [768, 1024], [1366, 768], [1920, 1080]]) {
    await page.setViewport({ width, height });
    const result = await page.$eval(previewControl, summary => ({
      size: Math.min(summary.getBoundingClientRect().width, summary.getBoundingClientRect().height),
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
    }));
    assert.ok(result.size >= 44 && !result.horizontalOverflow);
    console.log(`${width} × ${height}: область ${result.size.toFixed(1)} px, горизонтальной прокрутки нет`);
  }

  await page.setViewport({ width: 1366, height: 768 });
  const result = await page.$eval(previewControl, async summary => {
    function luminance(color) {
      return color.match(/\d+(?:\.\d+)?/g).slice(0, 3).map(Number)
        .map(channel => channel / 255)
        .map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4)
        .reduce((sum, channel, index) => sum + channel * [.2126, .7152, .0722][index], 0);
    }

    document.body.style.zoom = '200%';
    const list = summary.parentElement.querySelector('ol');
    const fits = document.documentElement.scrollWidth <= innerWidth && list.scrollWidth <= list.clientWidth;
    document.body.style.zoom = '';
    const foreground = luminance(getComputedStyle(summary).color);
    const background = luminance(getComputedStyle(summary.closest('.route-card')).backgroundColor);
    const times = [];
    for (let index = 0; index < 20; index++) {
      const start = performance.now();
      const wasOpen = summary.parentElement.open;
      summary.click();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (summary.parentElement.open === wasOpen) throw new Error('Состояние не переключилось');
      times.push(performance.now() - start);
    }
    return { fits, contrast: (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05), times };
  });
  assert.ok(result.fits);
  assert.ok(result.contrast >= 4.5);
  assert.ok(result.times.filter(time => time <= 500).length >= 19);
  console.log(`Масштаб CSS 200%: список помещается. Контраст ${result.contrast.toFixed(2)}:1.`);
  console.log(`Реакция ${result.times.filter(time => time <= 500).length}/20 за 500 мс, максимум ${Math.max(...result.times).toFixed(1)} мс.`);
  console.log(await browser.version());
} finally {
  await browser?.close();
  await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
}
