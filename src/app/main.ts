import { createCatalogLoader } from '../catalog/catalog-loader';
import { createFavorites } from '../favorites/favorites';
import { routeView } from '../route/route-view';
import { openRoute, type Origin } from '../route/open-route';
import { routeShareUrl, shareRoute, type ShareDeps, type ShareOutcome } from '../route/share-route';
import { initialCatalogContext } from '../catalog/catalog';
import type { Route } from '../shared/contracts/catalog';
import { createCard, mountCatalog, type WalkCard } from './catalog-view';
import './styles.css';

const catalog = document.querySelector<HTMLElement>('#catalog')!;
const screen = document.querySelector<HTMLElement>('#walk-screen')!;
const warning = document.querySelector<HTMLElement>('#storage-warning')!;
const load = createCatalogLoader(new URL('data/routes.v1.json', document.baseURI).href);
const favorites = createFavorites(() => window.localStorage);
let catalogContext = initialCatalogContext;
let mounted = false;
let generation = 0;

function asCard(route: Route): WalkCard {
  return { ...route, photo: route.coverUrl, stopCount: route.stops.length };
}
function link(text: string, href: string) {
  const anchor = document.createElement('a');
  anchor.textContent = text;
  anchor.href = href;
  return anchor;
}
function favoriteLabel(button: HTMLButtonElement, saved: boolean) {
  button.textContent = saved ? 'Убрать из избранного' : 'Добавить в избранное';
  button.setAttribute('aria-pressed', String(saved));
}
function favoriteState() {
  const state = favorites.readFavorites();
  warning.hidden = state.mode === 'persistent';
  warning.textContent = warning.hidden ? '' : 'Избранное работает временно и не сохранится после перезагрузки или закрытия вкладки';
  return state;
}
function syncFavorites() {
  const state = favoriteState();
  for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-favorite]')) {
    favoriteLabel(button, state.routeIds.includes(button.dataset.favorite!));
  }
}
function favoriteButton(id: string) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'save-walk';
  button.dataset.favorite = id;
  favoriteLabel(button, favoriteState().routeIds.includes(id));
  button.addEventListener('click', () => {
    if (favorites.readFavorites().routeIds.includes(id)) favorites.removeFavorite(id);
    else favorites.addFavorite(id);
    syncFavorites();
    if (location.hash === '#favorites') void navigate(false, true);
  });
  return button;
}
type ShareCapableNavigator = {
  share?: (data: { title: string; url: string }) => Promise<void>;
  clipboard?: { writeText?: (text: string) => Promise<void> };
};
function shareAdapter(): ShareDeps {
  const nav = navigator as unknown as ShareCapableNavigator;
  const share = nav.share?.bind(nav);
  const writeText = nav.clipboard?.writeText?.bind(nav.clipboard);
  const deps: { share?: ShareDeps['share']; copy?: ShareDeps['copy'] } = {};
  if (share) deps.share = data => share(data);
  if (writeText) deps.copy = text => writeText(text);
  return deps;
}
async function shareCurrentRoute(id: string, title: string): Promise<ShareOutcome> {
  const url = routeShareUrl(id, { origin: location.origin, pathname: location.pathname });
  return shareRoute(title, url, shareAdapter());
}
function decorate(item: HTMLLIElement, walk: WalkCard, origin: Origin) {
  const title = item.querySelector('h3')!;
  const href = '#route/' + encodeURIComponent(walk.id) + (origin === 'favorites' ? '/favorites' : '');
  title.replaceChildren(link(walk.title, href));
  item.append(favoriteButton(walk.id));
}
function back(origin: Origin) {
  return link(origin === 'favorites' ? 'Вернуться в избранное' : 'Вернуться в каталог', '#' + origin);
}
function heading(text: string) {
  const h1 = document.createElement('h1');
  h1.tabIndex = -1;
  h1.textContent = text;
  return h1;
}
function showFailure(isRoute: boolean, origin: Origin) {
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'retry';
  retry.textContent = 'Повторить';
  retry.onclick = () => { void navigate(true); };
  screen.replaceChildren(heading(isRoute ? 'Не удалось открыть маршрут' : 'Не удалось загрузить маршруты'), retry, back(origin));
  retry.focus();
}
async function navigate(force = false, focusFirst = false) {
  const sequence = ++generation;
  const [section, rawId, from] = location.hash.slice(1).split('/');
  const isRoute = section === 'route';
  const origin = from === 'favorites' ? 'favorites' : 'catalog';
  const isCatalog = !isRoute && section !== 'favorites';
  catalog.hidden = !isCatalog;
  screen.hidden = isCatalog;
  for (const a of document.querySelectorAll<HTMLAnchorElement>('nav a')) {
    if (a.hash === '#' + (isRoute ? origin : isCatalog ? 'catalog' : 'favorites')) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  syncFavorites();
  if (isCatalog) {
    screen.replaceChildren();
    if (!mounted) {
      mounted = true;
      catalogContext = mountCatalog(catalog, { async load(force) {
        const result = await load({ force });
        return result.ok ? { routes: result.value.routes.map(asCard) } : null;
      } }, (item, walk) => decorate(item, walk, 'catalog'));
    }
    const title = catalog.querySelector<HTMLElement>('#results-title');
    if (sequence > 1) title?.focus();
    return;
  }
  const busy = document.createElement('p');
  busy.setAttribute('role', 'status');
  busy.textContent = 'Загрузка…';
  screen.replaceChildren(busy);
  if (isRoute) {
    screen.prepend(back(origin));
    for (let i = 0; i < 3; i++) {
      const skeleton = document.createElement('div');
      skeleton.className = 'route-skeleton';
      skeleton.setAttribute('aria-hidden', 'true');
      screen.append(skeleton);
    }
    let id: string | undefined;
    try { id = decodeURIComponent(rawId ?? ''); } catch { /* Invalid fragment shows the same recovery screen. */ }
    const opened = await openRoute(id ?? '', origin, catalogContext(), () => load({ force }));
    if (generation !== sequence) return;
    let article: HTMLElement | null = null;
    if (opened.ok) {
      const routeId = opened.id;
      const routeTitle = opened.route.title;
      article = routeView(opened.route, opened.places, favoriteButton(routeId), () => shareCurrentRoute(routeId, routeTitle));
    }
    if (!article) { showFailure(true, origin); return; }
    screen.replaceChildren(back(origin), article);
  } else {
    const loaded = await load({ force });
    if (generation !== sequence) return;
    if (!loaded.ok) { showFailure(false, 'catalog'); return; }
    const data = loaded.value;
    const title = heading('Избранное');
    const byId = new Map(data.routes.map(walk => [walk.id, walk]));
    const ids = favorites.readFavorites(new Set(byId.keys())).routeIds;
    if (ids.length > 0) {
      const grid = document.createElement('ul');
      grid.className = 'route-grid';
      for (const id of ids) {
        const walk = asCard(byId.get(id)!);
        const item = createCard(walk);
        decorate(item, walk, 'favorites');
        grid.append(item);
      }
      screen.replaceChildren(title, grid);
    } else {
      const empty = document.createElement('p');
      empty.textContent = 'Здесь пока нет сохранённых прогулок';
      screen.replaceChildren(title, empty, link('Выбрать маршрут', '#catalog'));
    }
  }
  const target = focusFirst ? screen.querySelector<HTMLElement>('button, a') : null;
  (target ?? screen.querySelector<HTMLElement>('h1'))?.focus();
}
window.addEventListener('hashchange', () => { void navigate(); });
window.addEventListener('storage', () => {
  syncFavorites();
  if (location.hash === '#favorites') void navigate();
});
void navigate();
