import {
  initialCatalogContext,
  selectRoutes,
  updateCatalogContext,
  type CatalogAction,
  type CatalogRoute,
  type SortDirection,
  type Topic,
} from '../catalog/catalog';

export interface WalkCard extends CatalogRoute {
  readonly description?: string;
  readonly photo?: string;
  readonly distanceMeters?: number;
  readonly stopCount?: number;
}

const topicLabels: Record<Topic, string> = {
  architecture: 'Архитектура',
  unusual: 'Необычные места',
  food: 'Еда',
  calm: 'Спокойная прогулка',
  museums: 'Музеи',
};

const headings = {
  all: 'Все маршруты',
  recommended: 'Рекомендации',
  filtered: 'Маршруты по интересам',
};
const distance = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const countForm = new Intl.PluralRules('ru-RU');
const stopLabels: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: 'остановка',
  few: 'остановки',
  many: 'остановок',
};

type CatalogCards = { readonly routes: readonly WalkCard[] };
type CatalogSource = CatalogCards | { readonly load: (force: boolean) => Promise<CatalogCards | null> };
type ViewState =
  | { readonly kind: 'ready'; readonly cards: CatalogCards }
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' };

export function mountCatalog(root: HTMLElement, source: CatalogSource, decorate?: (item: HTMLLIElement, walk: WalkCard) => void): void {
  root.innerHTML = `
    <section class="hero" aria-labelledby="page-title">
      <div class="hero-copy">
        <h1 id="page-title">Куда пойдём?</h1>
        <p>Готовые пешие прогулки по Екатеринбургу.</p>
      </div>
      <img class="hero-image" alt="" width="840" height="240">
    </section>
    <section class="catalog-section" aria-labelledby="results-title">
      <div class="filters">
        <div class="topic-list" role="group" aria-label="Темы прогулок"></div>
        <div class="catalog-actions">
          <select class="sort-control" aria-label="Сортировка по длительности">
            <option value="ascending">Сначала короткие</option>
            <option value="descending">Сначала длинные</option>
          </select>
          <button type="button" class="show-all">Показать все маршруты</button>
        </div>
      </div>
      <div class="results-heading">
        <h2 id="results-title" tabindex="-1"></h2>
        <span class="results-count"></span>
      </div>
      <p class="catalog-status" role="status" aria-live="polite"></p>
      <button type="button" class="retry" hidden>Повторить</button>
      <ul class="route-grid" aria-labelledby="results-title"></ul>
    </section>
  `;

  const hero = root.querySelector<HTMLImageElement>('.hero-image')!;
  const topicList = root.querySelector<HTMLDivElement>('.topic-list')!;
  const sortControl = root.querySelector<HTMLSelectElement>('.sort-control')!;
  const showAll = root.querySelector<HTMLButtonElement>('.show-all')!;
  const resultsTitle = root.querySelector<HTMLHeadingElement>('#results-title')!;
  const resultsCount = root.querySelector<HTMLSpanElement>('.results-count')!;
  const status = root.querySelector<HTMLParagraphElement>('.catalog-status')!;
  const grid = root.querySelector<HTMLUListElement>('.route-grid')!;
  const retry = root.querySelector<HTMLButtonElement>('.retry')!;
  let context = initialCatalogContext();
  let state: ViewState = 'routes' in source ? { kind: 'ready', cards: source } : { kind: 'loading' };
  hero.src = new URL('images/square-verified.jpg', document.baseURI).href;

  const topicButtons = Object.entries(topicLabels).map(([topic, label]) => {
    const button = document.createElement('button');
    const choice = topic as Topic;
    button.className = 'topic';
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => dispatch({ type: 'toggleTopic', topic: choice }));
    topicList.append(button);
    return { topic: choice, button };
  });

  sortControl.addEventListener('change', () => {
    dispatch({ type: 'setSort', sort: sortControl.value as SortDirection });
  });
  showAll.addEventListener('click', () => dispatch({ type: 'showAll' }));
  retry.addEventListener('click', () => { void refresh(true); });

  async function refresh(force: boolean): Promise<void> {
    if (!('load' in source) || (force && state.kind === 'loading')) return;
    state = { kind: 'loading' };
    render();

    const cards = await source.load(force);
    state = cards ? { kind: 'ready', cards } : { kind: 'error' };
    render();
    if (force && document.activeElement === document.body) {
      (cards ? resultsTitle : retry).focus();
    }
  }

  function dispatch(action: CatalogAction): void {
    context = updateCatalogContext(context, action);
    render();
  }

  function render(): void {
    for (const { topic, button } of topicButtons) {
      button.setAttribute('aria-pressed', String(context.topics.includes(topic)));
    }
    sortControl.value = context.sort;
    resultsTitle.textContent = state.kind === 'ready' ? headings[context.mode] : 'Каталог прогулок';
    resultsCount.hidden = state.kind !== 'ready';
    retry.hidden = state.kind !== 'error';
    grid.setAttribute('aria-busy', String(state.kind === 'loading'));
    status.classList.toggle('is-error', state.kind === 'error');
    status.classList.remove('is-empty');

    if (state.kind === 'loading') {
      status.textContent = 'Загружаем маршруты…';
      grid.replaceChildren(...Array.from({ length: 3 }, () => {
        const skeleton = document.createElement('li');
        skeleton.className = 'route-skeleton';
        skeleton.setAttribute('aria-hidden', 'true');
        return skeleton;
      }));
      return;
    }
    if (state.kind === 'error') {
      status.textContent = 'Не удалось загрузить маршруты';
      grid.replaceChildren();
      return;
    }

    const matches = selectRoutes(state.cards, context);
    resultsCount.textContent = String(matches.length);
    status.textContent = '';
    if (context.mode === 'filtered' && matches.length === 0) {
      status.classList.add('is-empty');
      status.textContent = 'По выбранным интересам маршрутов не найдено';
    } else if (context.mode === 'all' && context.topics.length > 0) {
      status.textContent = 'Показаны все маршруты, фильтр по интересам выключен';
    }

    grid.replaceChildren(...matches.map(walk => {
      const item = createCard(walk);
      decorate?.(item, walk);
      return item;
    }));
  }

  if ('load' in source) void refresh(false);
  else render();
}

export function createCard(walk: WalkCard): HTMLLIElement {
  const item = document.createElement('li');
  item.className = 'route-card';
  item.dataset.routeId = walk.id;
  item.dataset.duration = String(walk.durationMinutes);

  if (walk.photo) {
    const cover = document.createElement('img');
    cover.src = walk.photo;
    cover.alt = '';
    cover.width = 480;
    cover.height = 258;
    cover.loading = 'lazy';
    cover.className = 'route-photo';
    item.append(cover);
  }

  const topics = document.createElement('p');
  topics.className = 'route-topics';
  topics.textContent = walk.topics.map((topic) => topicLabels[topic]).join(' · ');

  const title = document.createElement('h3');
  title.textContent = walk.title;
  item.append(topics, title);

  if (walk.description) {
    const description = document.createElement('p');
    description.className = 'route-description';
    description.textContent = walk.description;
    item.append(description);
  }

  const metrics = document.createElement('p');
  metrics.className = 'route-metrics';
  metrics.append(metric(`≈ ${walk.durationMinutes} мин`));
  if (walk.distanceMeters !== undefined) {
    metrics.append(metric(`${distance.format(walk.distanceMeters / 1000)} км`));
  }
  if (walk.stopCount !== undefined) {
    const unit = stopLabels[countForm.select(walk.stopCount)] ?? 'остановок';
    metrics.append(metric(`${walk.stopCount} ${unit}`));
  }
  item.append(metrics);
  return item;
}

function metric(value: string): HTMLSpanElement {
  const label = document.createElement('span');
  label.textContent = value;
  return label;
}
