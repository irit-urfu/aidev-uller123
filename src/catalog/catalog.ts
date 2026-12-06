import type { Topic } from '../shared/contracts/catalog';

export type { Topic } from '../shared/contracts/catalog';

export interface CatalogRoute {
  readonly id: string;
  readonly title: string;
  readonly topics: readonly Topic[];
  readonly durationMinutes: number;
  readonly recommended: boolean;
}

export type SortDirection = 'ascending' | 'descending';

export interface CatalogContext {
  readonly topics: readonly Topic[];
  readonly sort: SortDirection;
  readonly mode: 'recommended' | 'filtered' | 'all';
}

export type CatalogAction =
  | { readonly type: 'toggleTopic'; readonly topic: Topic }
  | { readonly type: 'showAll' }
  | { readonly type: 'setSort'; readonly sort: SortDirection };

const titleOrder = new Intl.Collator('ru', { sensitivity: 'accent' });

export function initialCatalogContext(): CatalogContext {
  return { topics: [], sort: 'ascending', mode: 'recommended' };
}

export function updateCatalogContext(context: CatalogContext, action: CatalogAction): CatalogContext {
  switch (action.type) {
    case 'showAll':
      return { ...context, mode: 'all' };
    case 'setSort':
      return { ...context, sort: action.sort };
    case 'toggleTopic': {
      const topics = context.topics.includes(action.topic)
        ? context.topics.filter((topic) => topic !== action.topic)
        : [...context.topics, action.topic];
      return { ...context, topics, mode: topics.length === 0 ? 'recommended' : 'filtered' };
    }
  }
}

export function selectRoutes<Route extends CatalogRoute>(
  catalog: { readonly routes: readonly Route[] },
  context: CatalogContext,
): Route[] {
  const matching = catalog.routes.filter((route) => {
    switch (context.mode) {
      case 'all':
        return true;
      case 'recommended':
        return route.recommended;
      case 'filtered':
        return route.topics.some((topic) => context.topics.includes(topic));
    }
  });

  const durationDirection = context.sort === 'ascending' ? 1 : -1;
  return matching.sort((left, right) => {
    const durationOrder = (left.durationMinutes - right.durationMinutes) * durationDirection;
    if (durationOrder !== 0) return durationOrder;

    const nameOrder = titleOrder.compare(left.title, right.title);
    if (nameOrder !== 0) return nameOrder;

    if (left.id === right.id) return 0;
    return left.id < right.id ? -1 : 1;
  });
}
