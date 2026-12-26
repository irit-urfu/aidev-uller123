import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const baseUrl = new URL(process.env.BASE_URL ?? 'http://127.0.0.1:4192');
const timeout = 8_000;
const addLabel = 'Добавить в избранное';
const removeLabel = 'Убрать из избранного';
const previewLabel = 'Остановки';
const emptyMessage = 'Здесь пока нет сохранённых прогулок';

async function eventually(check, message) {
  const deadline = Date.now() + timeout;
  let lastError;
  do {
    try {
      const result = await check();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await delay(50);
  } while (Date.now() < deadline);
  throw new Error(message, { cause: lastError });
}

function findBrowser() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  const directories = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
  const paths = directories.flatMap(directory => [
    join(directory, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    join(directory, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ]);
  return paths.find(existsSync) ?? 'google-chrome';
}

async function connect(debuggerUrl) {
  const socket = new WebSocket(debuggerUrl);
  const opened = new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', () => reject(new Error('Не удалось подключиться к Chrome DevTools')), { once: true });
  });
  let sequence = 0;
  const pending = new Map();
  socket.addEventListener('message', ({ data }) => {
    const response = JSON.parse(data);
    const complete = pending.get(response.id);
    if (complete) complete(response);
  });
  await opened;

  return {
    close: () => socket.close(),
    send(method, params = {}) {
      const id = ++sequence;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`Chrome DevTools не ответил на ${method}`));
        }, timeout);
        pending.set(id, response => {
          clearTimeout(timer);
          pending.delete(id);
          if (response.error) reject(new Error(`${method}: ${response.error.message}`));
          else resolve(response.result);
        });
        socket.send(JSON.stringify({ id, method, params }));
      });
    },
  };
}

// Operate on rendered elements and the public links and controls that a user sees.
function inspectUi(operation, { routeId, href, actionLabel, previewLabel, emptyMessage, title } = {}) {
  const normalize = value => String(value ?? '').replace(/\s+/gu, ' ').trim();
  const visible = element => Boolean(element?.getClientRects().length) && element.checkVisibility({
    checkOpacity: true,
    checkVisibilityCSS: true,
  });
  const controls = 'button, input[type="button"], [role="button"]';
  const name = element => normalize(element.getAttribute('aria-label') || element.innerText || element.value);
  const actionsIn = (area, label) => [...area.querySelectorAll(controls)].filter(control => visible(control) && name(control) === label);
  const linksIn = area => [...area.querySelectorAll('a[href]')].filter(visible);

  function routeIdOf(link) {
    const match = new URL(link.href).hash.match(/^#route\/([^/]+)(?:\/favorites)?$/u);
    return match ? decodeURIComponent(match[1]) : null;
  }

  function cardAround(link) {
    const candidate = link.closest('article, li, [role="article"], [role="listitem"]');
    if (candidate && actionsIn(candidate, actionLabel).length === 1) return candidate;
    let card = null;
    for (let area = link.parentElement; area && !area.matches('main, [role="main"], body'); area = area.parentElement) {
      const count = actionsIn(area, actionLabel).length;
      if (count > 1) break;
      if (count === 1) card = area;
    }
    return card;
  }

  const previewIn = card => [...(card?.querySelectorAll('summary, button, input[type="button"], [role], [aria-expanded]') ?? [])]
    .find(control => visible(control) && normalize(control.innerText || control.value) === previewLabel);

  if (operation === 'catalog') {
    return actionsIn(document, actionLabel).flatMap(action => {
      for (let area = action.parentElement; area && !area.matches('main, [role="main"], body'); area = area.parentElement) {
        const links = linksIn(area).map(link => ({ routeId: routeIdOf(link), title: normalize(link.innerText) }));
        const routeLinks = links.filter(link => link.routeId && link.title);
        if (routeLinks.length) return routeLinks;
      }
      return [];
    });
  }
  if (operation === 'nav') {
    return linksIn(document).find(link => new URL(link.href).hash === '#favorites' && name(link) === 'Избранное') ?? null;
  }
  if (operation === 'empty') {
    return normalize(document.body?.innerText).includes(emptyMessage) && actionsIn(document, actionLabel).length === 0;
  }
  if (operation === 'choose-route' || operation === 'return-favorites') {
    const label = operation === 'choose-route' ? 'Выбрать маршрут' : 'Вернуться в избранное';
    return [...document.querySelectorAll(`a[href], ${controls}`)]
      .find(control => visible(control) && name(control).includes(label)) ?? null;
  }
  if (operation === 'detail') {
    return location.href === href && [...document.querySelectorAll('main h1, main h2, main [role="heading"], h1')]
      .some(heading => visible(heading) && normalize(heading.innerText) === title);
  }

  const link = linksIn(document).find(candidate => routeIdOf(candidate) === routeId && cardAround(candidate));
  if (operation === 'route-link') return link ?? null;
  const card = link && cardAround(link);
  if (operation === 'action') return card ? actionsIn(card, actionLabel)[0] : null;
  const preview = previewIn(card);
  if (operation === 'preview') return preview ?? null;
  if (operation === 'focused') return document.activeElement === preview;

  const controlsId = preview?.getAttribute('aria-controls');
  const associated = controlsId ? document.getElementById(controlsId) : preview?.closest('details');
  const area = card?.contains(associated) ? associated : card;
  const listSelector = 'ol, [role="list"]';
  const lists = area?.matches(listSelector) ? [area] : [...(area?.querySelectorAll(listSelector) ?? [])];
  return lists.filter(visible).map(list => [...list.querySelectorAll('li, [role="listitem"]')]
    .filter(item => item.closest(listSelector) === list && visible(item))
    .map(item => normalize(item.innerText)));
}

async function evaluate(cdp, fn, args, returnByValue = true) {
  const expression = `(${fn})(${args.map(arg => JSON.stringify(arg)).join(',')})`;
  const result = await cdp.send('Runtime.evaluate', { expression, returnByValue, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return returnByValue ? result.result.value : result.result.objectId;
}

function ui(cdp, operation, options = {}, returnByValue = true) {
  return evaluate(cdp, inspectUi, [operation, { previewLabel, emptyMessage, actionLabel: removeLabel, ...options }], returnByValue);
}

async function onElement(cdp, objectId, fn) {
  const { result, exceptionDetails } = await cdp.send('Runtime.callFunctionOn', {
    objectId,
    functionDeclaration: fn.toString(),
    returnByValue: true,
  });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  return result.value;
}

async function click(cdp, operation, options) {
  const objectId = await eventually(() => ui(cdp, operation, options, false), `Элемент ${operation} недоступен`);
  const { x, y, href } = await onElement(cdp, objectId, function () {
    this.scrollIntoView({ block: 'center', inline: 'nearest' });
    const bounds = this.getBoundingClientRect();
    return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2, href: this.href };
  });
  for (const type of ['mousePressed', 'mouseReleased']) {
    await cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
  return href;
}

async function press(cdp, code) {
  const keys = {
    Tab: { key: 'Tab', windowsVirtualKeyCode: 9 },
    Enter: { key: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
    Space: { key: ' ', windowsVirtualKeyCode: 32, text: ' ' },
  };
  const { text, ...key } = keys[code];
  await cdp.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', code, ...key, ...(text && { text }) });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code, ...key });
}

async function assertPreview(cdp, walk, expanded) {
  const objectId = await eventually(
    () => ui(cdp, 'preview', walk, false),
    `В карточке «${walk.title}» нет видимого элемента «${previewLabel}»`,
  );
  await eventually(async () => {
    const { node } = await cdp.send('DOM.describeNode', { objectId });
    const { nodes } = await cdp.send('Accessibility.getPartialAXTree', {
      backendNodeId: node.backendNodeId,
      fetchRelatives: false,
    });
    const accessible = nodes.find(item => item.backendDOMNodeId === node.backendNodeId && !item.ignored);
    assert.equal(accessible?.name?.value?.trim(), previewLabel, 'Доступное имя элемента');
    assert.equal(accessible.properties?.find(property => property.name === 'expanded')?.value?.value, expanded, 'Состояние раскрытия в дереве доступности');
    assert.deepEqual(await ui(cdp, 'lists', walk), expanded ? [walk.stops] : [], 'Видимые названия и порядок остановок');
    return true;
  }, `Неверное состояние предпросмотра «${walk.title}» (${expanded ? 'раскрыт' : 'свёрнут'})`);
}

async function assertKeyboardFocusIsVisible(cdp, walk) {
  const objectId = await ui(cdp, 'preview', walk, false);
  assert.ok(objectId, 'Элемент предпросмотра доступен');
  const clip = await onElement(cdp, objectId, function () {
    if (this !== document.activeElement || !this.matches(':focus-visible')) return null;
    const bounds = this.getBoundingClientRect();
    const x = Math.max(0, Math.floor(bounds.x + scrollX - 6));
    const y = Math.max(0, Math.floor(bounds.y + scrollY - 6));
    const width = Math.min(document.documentElement.scrollWidth - x, Math.ceil(bounds.right + scrollX + 6) - x);
    const height = Math.min(document.documentElement.scrollHeight - y, Math.ceil(bounds.bottom + scrollY + 6) - y);
    return { x, y, width, height, scale: 1 };
  });
  assert.ok(clip, 'Ввод с клавиатуры устанавливает фокус на «Остановки»');
  const screenshot = () => cdp.send('Page.captureScreenshot', { clip, captureBeyondViewport: true });
  const focused = await screenshot();
  await onElement(cdp, objectId, function () { this.blur(); });
  await delay(200);
  const blurred = await screenshot();
  assert.notEqual(focused.data, blurred.data, 'Область элемента визуально меняется при получении фокуса');
}

async function openCatalog(cdp) {
  const response = await cdp.send('Page.navigate', { url: baseUrl.href });
  assert.ifError(response.errorText);
}

async function openFavorites(cdp, operation = 'nav') {
  await click(cdp, operation);
  await eventually(() => evaluate(cdp, () => location.hash === '#favorites', []), 'Избранное не открылось');
}

async function assertEmpty(cdp) {
  await eventually(() => ui(cdp, 'empty'), `Пустое избранное не показывает «${emptyMessage}»`);
  await eventually(() => ui(cdp, 'choose-route', {}, false), 'В пустом избранном нет действия «Выбрать маршрут»');
}

function selectWalks(catalogLinks, { routes, places }) {
  assert.ok(Array.isArray(routes) && Array.isArray(places), 'Публичный JSON должен содержать массивы routes и places');
  const placeNames = new Map(places.map(place => [place.id, place.name]));
  const walks = routes.flatMap(route => {
    const link = catalogLinks.find(({ routeId }) => routeId === String(route.id));
    if (!link || !Array.isArray(route.stops)) return [];
    const stops = route.stops.map(stop => placeNames.get(stop.placeId)?.replace(/\s+/gu, ' ').trim());
    if (new Set(stops).size < 2 || !stops.every(Boolean)) return [];
    return [{ ...link, stops }];
  });
  const first = walks[0];
  const second = walks.find(walk => walk.routeId !== first.routeId && JSON.stringify(walk.stops) !== JSON.stringify(first.stops));
  assert.ok(first && second, 'Нужны два доступных в каталоге маршрута с разными последовательностями остановок');
  return [first, second];
}

async function test(cdp) {
  await openCatalog(cdp);
  const catalogLinks = await eventually(async () => {
    const links = await ui(cdp, 'catalog', { actionLabel: addLabel });
    return links.length >= 2 && links;
  }, 'В каталоге нужны две карточки с кнопками добавления в избранное');
  const data = await evaluate(cdp, async () => {
    const response = await fetch('/data/routes.v1.json');
    if (!response.ok) throw new Error(`Публичный каталог недоступен: HTTP ${response.status}`);
    return response.json();
  }, []);
  const [first, second] = selectWalks(catalogLinks, data);
  for (const walk of catalogLinks) {
    assert.equal(await ui(cdp, 'preview', { ...walk, actionLabel: addLabel }, false), undefined, `В каталоге у «${walk.title}» появился предпросмотр`);
  }
  console.log('OK: карточки каталога без предпросмотра');

  await openFavorites(cdp);
  await assertEmpty(cdp);
  console.log('OK: пустое избранное');

  await openCatalog(cdp);
  await click(cdp, 'action', { ...first, actionLabel: addLabel });
  await openFavorites(cdp);
  await assertPreview(cdp, first, false);
  await click(cdp, 'preview', first);
  await assertPreview(cdp, first, true);
  await click(cdp, 'preview', first);
  await assertPreview(cdp, first, false);
  console.log('OK: один маршрут, порядок остановок, повторное сворачивание');

  await openCatalog(cdp);
  await click(cdp, 'action', { ...second, actionLabel: addLabel });
  await openFavorites(cdp);
  await assertPreview(cdp, first, false);
  await assertPreview(cdp, second, false);
  await click(cdp, 'preview', second);
  await assertPreview(cdp, second, true);
  await assertPreview(cdp, first, false);
  await click(cdp, 'preview', first);
  await assertPreview(cdp, first, true);
  await assertPreview(cdp, second, true);
  await click(cdp, 'preview', second);
  await assertPreview(cdp, second, false);
  await assertPreview(cdp, first, true);
  await click(cdp, 'preview', first);
  await assertPreview(cdp, first, false);
  console.log('OK: карточки раскрываются и сворачиваются независимо');

  const nav = await ui(cdp, 'nav', {}, false);
  await onElement(cdp, nav, function () { this.focus(); });
  for (let count = 0; count < 60 && !(await ui(cdp, 'focused', first)); count += 1) await press(cdp, 'Tab');
  assert.ok(await ui(cdp, 'focused', first), 'Tab переводит фокус на «Остановки»');
  await press(cdp, 'Enter');
  await assertPreview(cdp, first, true);
  await press(cdp, 'Space');
  await assertPreview(cdp, first, false);
  await assertPreview(cdp, second, false);
  await assertKeyboardFocusIsVisible(cdp, first);
  console.log('OK: Tab, Enter, пробел, видимый фокус и состояние в дереве доступности');

  await click(cdp, 'preview', first);
  await assertPreview(cdp, first, true);
  const favoriteHref = await click(cdp, 'route-link', first);
  await eventually(() => ui(cdp, 'detail', { ...first, href: favoriteHref }), `Полная страница «${first.title}» не открылась`);
  await openFavorites(cdp, 'return-favorites');
  await assertPreview(cdp, first, false);
  await assertPreview(cdp, second, false);
  console.log('OK: полная страница и возврат в избранное со свёрнутыми списками');
  await click(cdp, 'action', first);
  await eventually(async () => !(await ui(cdp, 'route-link', first, false)), `Маршрут «${first.title}» не удалён`);
  assert.ok(await ui(cdp, 'route-link', second, false), `Маршрут «${second.title}» должен остаться`);
  await click(cdp, 'action', second);
  await assertEmpty(cdp);
  console.log('OK: удаление из избранного');
}

async function main() {
  const tempDirectory = resolve(tmpdir());
  const profilePrefix = 'lab12-acceptance-';
  const profile = resolve(await mkdtemp(join(tempDirectory, profilePrefix)));
  assert.ok(dirname(profile) === tempDirectory && basename(profile).startsWith(profilePrefix), 'Ожидался отдельный временный профиль');
  let browser;
  let cdp;
  try {
    browser = spawn(findBrowser(), [
      '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
      '--disable-background-networking', '--no-first-run', '--no-default-browser-check', 'about:blank',
    ], { stdio: 'ignore', windowsHide: true });
    let launchError;
    browser.once('error', error => { launchError = error; });
    const browserClosed = new Promise(resolve => browser.once('close', resolve));
    try {
      const port = await eventually(async () => Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]),
        'Chrome не открыл DevTools. Проверьте CHROME_BIN и доступ к локальным портам.');
      const target = await eventually(async () => {
        const response = await fetch(`http://127.0.0.1:${port}/json/list`);
        return (await response.json()).find(item => item.type === 'page' && item.webSocketDebuggerUrl);
      }, 'В Chrome DevTools недоступна вкладка');
      cdp = await connect(target.webSocketDebuggerUrl);
      await cdp.send('Page.enable');
      await test(cdp);
    } catch (error) {
      if (launchError) throw new Error('Не удалось запустить Chrome. Укажите CHROME_BIN.', { cause: launchError });
      throw error;
    } finally {
      cdp?.close();
      browser.kill();
      await browserClosed;
    }
  } finally {
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
