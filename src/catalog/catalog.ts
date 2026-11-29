export type Topic = 'architecture' | 'unusual' | 'food' | 'calm' | 'museums';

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

export function initialCatalogContext(): CatalogContext {
  return { topics: [], sort: 'ascending', mode: 'recommended' };
}

// Заглушки оставляют корректный контракт для первого запуска проверок.
export function updateCatalogContext(context: CatalogContext, _action: CatalogAction): CatalogContext {
  return context;
}

export function selectRoutes<Route extends CatalogRoute>(
  _catalog: { readonly routes: readonly Route[] },
  _context: CatalogContext,
): Route[] {
  return [];
}
