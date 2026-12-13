import type { CatalogV1, Route } from '../shared/contracts/catalog';
import type { CostSummary } from '../cost/summarize-costs';
import { summarizeCosts } from '../cost/summarize-costs';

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

export function routeView(route: Route, catalog: CatalogV1, favorite: HTMLButtonElement): HTMLElement | null {
  const sum = summarizeCosts(route.stops.map(stop => stop.price));
  if (!sum.ok) return null;
  const article = element('article');
  article.className = 'walk-detail';
  const heading = element('h1', route.title);
  heading.tabIndex = -1;
  const metrics = element('p');
  metrics.className = 'route-metrics';
  metrics.append(element('span', '≈ ' + route.durationMinutes + ' мин'),
    element('span', (route.distanceMeters / 1000).toLocaleString('ru-RU', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' км'));
  const overview = element('div');
  overview.className = 'walk-overview';
  const info = element('div');
  const cost = element('section');
  cost.setAttribute('aria-label', 'Расходы на одного человека');
  cost.append(element('h2', 'Расходы на одного человека'), element('p', totalLabel(sum.value)));
  if (sum.value.kind === 'partial') cost.append(element('p', 'Общая сумма может быть неполной: часть цен неизвестна'));
  info.append(metrics, element('p', route.description), cost, favorite);
  overview.append(image(route.coverUrl, route.title), info);
  const list = element('ol');
  const places = new Map(catalog.places.map(place => [place.id, place]));
  for (const stop of route.stops) {
    const place = places.get(stop.placeId);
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

