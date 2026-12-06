import type { CatalogV1 } from '../shared/contracts/catalog';

export type CatalogResult =
  | { readonly ok: true; readonly value: CatalogV1 }
  | { readonly ok: false; readonly error: 'CATALOG_LOAD_FAILED' };

export type CatalogRequest = (
  url: string,
  options: { readonly cache: RequestCache },
) => Promise<Pick<Response, 'ok' | 'json'>>;

export function createCatalogLoader(_url: string, _request: CatalogRequest = fetch) {
  return async (_options: { readonly force: boolean }): Promise<CatalogResult> => ({
    ok: true,
    value: { version: 1, places: [], routes: [] },
  });
}
