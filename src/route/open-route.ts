import type { CatalogContext } from '../catalog/catalog';
import type { CatalogResult } from '../catalog/catalog-loader';

export type Origin = 'catalog' | 'favorites';

export async function openRoute(id: string, from: Origin, context: CatalogContext, load: () => Promise<CatalogResult>) {
  const request = { id, from, context };
  const catalog = await load();
  const route = catalog.ok && catalog.value.routes.find(item => item.id === id);
  if (!catalog.ok || !route) return { ...request, ok: false, error: 'ROUTE_OPEN_FAILED' } as const;
  const places = new Map(catalog.value.places.map(place => [place.id, place]));
  // The catalog loader validates every stop's reference before publishing the document.
  return { ...request, ok: true, route, places: route.stops.map(stop => places.get(stop.placeId)!) } as const;
}

