import { expect, it } from 'vitest';
import { openRoute } from '../../src/route/open-route';
import { initialCatalogContext } from '../../src/catalog/catalog';
import type { CatalogResult } from '../../src/catalog/catalog-loader';
import { readFileSync } from 'node:fs';
import type { CatalogV1 } from '../../src/shared/contracts/catalog';

const doc = JSON.parse(readFileSync('public/data/routes.v1.json', 'utf8')) as CatalogV1;
const context = { ...initialCatalogContext(), mode: 'all' as const, sort: 'descending' as const };
it('связывает выбранный маршрут с местами и сохраняет контекст и исходный раздел', async () => {
  const route = doc.routes[0]!;
  const result = await openRoute(route.id, 'favorites', context, async () => ({ok:true,value:doc}));
  expect(result.ok).toBe(true);
  if (result.ok) {
    expect(result.route).toBe(route);
    expect(result.places.map(place => place.id)).toEqual(route.stops.map(stop => stop.placeId));
    expect(result.from).toBe('favorites');
    expect(result.context).toEqual(context);
  }
});
it('сохраняет ID, раздел и контекст для повтора при отсутствии ID или отказе HTTP', async () => {
  for (const response of [{ok:true,value:doc},{ok:false,error:'CATALOG_LOAD_FAILED'}] as CatalogResult[]) {
    expect(await openRoute('missing','favorites',context, async () => response)).toEqual({
      ok:false,error:'ROUTE_OPEN_FAILED',id:'missing',from:'favorites',context
    });
  }
});

