import type { CatalogV1 } from '../shared/contracts/catalog';
import { isCatalogV1 } from './catalog-validation';

export type CatalogResult =
  | { readonly ok: true; readonly value: CatalogV1 }
  | { readonly ok: false; readonly error: 'CATALOG_LOAD_FAILED' };

export type CatalogRequest = (
  url: string,
  options: { readonly cache: RequestCache },
) => Promise<Pick<Response, 'ok' | 'json'>>;

export function createCatalogLoader(url: string, request: CatalogRequest = fetch) {
  let cached: CatalogV1 | undefined;
  let pending: { readonly forced: boolean; readonly result: Promise<CatalogResult> } | undefined;

  async function fetchDocument(force: boolean): Promise<CatalogResult> {
    try {
      const response = await request(url, { cache: force ? 'no-store' : 'default' });
      if (response.ok) {
        const document: unknown = await response.json();
        if (isCatalogV1(document)) {
          cached = document;
          return { ok: true, value: document };
        }
      }
    } catch {
      // Ошибки сети и разбора имеют одинаковый интерфейс восстановления.
    }
    return { ok: false, error: 'CATALOG_LOAD_FAILED' };
  }

  return function loadCatalog({ force }: { readonly force: boolean }): Promise<CatalogResult> {
    if (!force && cached) return Promise.resolve({ ok: true, value: cached });
    if (pending) {
      if (force && !pending.forced) return pending.result.then(() => loadCatalog({ force: true }));
      return pending.result;
    }

    const result = fetchDocument(force).finally(() => { pending = undefined; });
    pending = { forced: force, result };
    return result;
  };
}
