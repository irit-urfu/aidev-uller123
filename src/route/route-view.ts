import type { Place, Route } from '../shared/contracts/catalog';
import { formatDistance, formatStops } from '../app/walk-labels';
import type { CostSummary } from '../cost/summarize-costs';
import { summarizeCosts } from '../cost/summarize-costs';
import type { ShareOutcome } from './share-route';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function external(label: string, href: string) {
  const a = element('a', label);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

function image(src: string, alt: string) {
  const img = element('img');
  img.src = src;
  img.alt = alt;
  return img;
}

function totalLabel(total: CostSummary) {
  switch (total.kind) {
    case 'unknown': return 'Общие расходы неизвестны';
    case 'free': return 'Бесплатно';
    default: return total.rub + ' ₽';
  }
}

function shareNote(outcome: ShareOutcome) {
  switch (outcome) {
    case 'shared': return 'Ссылка отправлена';
    case 'copied': return 'Ссылка скопирована';
    default: return 'Не удалось поделиться, скопируйте ссылку';
  }
}

function actions(favorite: HTMLButtonElement, onShare?: () => Promise<ShareOutcome>) {
  const group = element('div');
  group.className = 'route-actions';
  group.append(favorite);
  if (onShare) {
    const share = element('button', 'Поделиться прогулкой');
    share.type = 'button';
    share.className = 'share-walk';
    const note = element('p');
    note.className = 'share-note';
    note.setAttribute('role', 'status');
    note.setAttribute('aria-live', 'polite');
    share.addEventListener('click', async () => {
      note.textContent = shareNote(await onShare());
    });
    group.append(share, note);
  }
  return group;
}

export function routeView(
  route: Route,
  places: readonly Place[],
  favorite: HTMLButtonElement,
  onShare?: () => Promise<ShareOutcome>,
): HTMLElement | null {
  const sum = summarizeCosts(route.stops.map(stop => stop.price));
  if (!sum.ok) return null;
  const article = element('article');
  article.className = 'walk-detail';
  const heading = element('h1', route.title);
  heading.tabIndex = -1;
  const metrics = element('p');
  metrics.className = 'route-metrics';
  metrics.append(element('span', '≈ ' + route.durationMinutes + ' мин'),
    element('span', formatDistance(route.distanceMeters)), element('span', formatStops(route.stops.length)));
  const overview = element('div');
  overview.className = 'walk-overview';
  const info = element('div');
  const cost = element('section');
  cost.setAttribute('aria-label', 'Расходы на одного человека');
  cost.append(element('h2', 'Расходы на одного человека'), element('p', totalLabel(sum.value)));
  cost.append(element('p', 'Оценка для типичного посещения остановок этой прогулки.'));
  if (sum.value.kind === 'partial') cost.append(element('p', 'Общая сумма может быть неполной: часть цен неизвестна'));
  info.append(metrics, element('p', route.description), cost, actions(favorite, onShare));
  overview.append(image(route.coverUrl, route.title), info);
  const list = element('ol');
  for (const [index, stop] of route.stops.entries()) {
    const place = places[index];
    if (!place) return null;
    const li = element('li');
    const photo = image(stop.photoUrl, place.name);
    photo.loading = 'lazy';
    const body = element('div');
    body.append(element('h3', place.name), element('p', place.address), element('p', stop.description));
    if (stop.price.kind === 'known') {
      body.append(element('p', stop.price.rub === 0 ? 'Бесплатно' : stop.price.rub + ' ₽'));
      const proof = element('p');
      proof.append(external('Источник цены', stop.price.sourceUrl), ' · ' + stop.price.checkedOn.split('-').reverse().join('.'));
      body.append(proof);
    } else {
      body.append(element('p', 'Цена неизвестна'));
    }
    const links = element('div');
    links.className = 'place-links';
    links.append(external('Открыть в Яндекс Картах', place.mapUrl));
    if (place.websiteUrl) links.append(external('Сайт места', place.websiteUrl));
    body.append(links);
    li.append(photo, body);
    list.append(li);
  }
  article.append(heading, overview, element('h2', 'Остановки'), list);
  return article;
}
