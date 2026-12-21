export type ShareOutcome = 'shared' | 'copied' | 'failed';

export interface ShareBase {
  readonly origin: string;
  readonly pathname: string;
}

export interface ShareDeps {
  readonly share?: (data: { readonly title: string; readonly url: string }) => Promise<void>;
  readonly copy?: (url: string) => Promise<void>;
}

export function routeShareUrl(id: string, base: ShareBase): string {
  return `${base.origin}${base.pathname}#route/${encodeURIComponent(id)}`;
}

export async function shareRoute(title: string, url: string, deps: ShareDeps): Promise<ShareOutcome> {
  if (deps.share) {
    try {
      await deps.share({ title, url });
      return 'shared';
    } catch {
      // Диалог отменён или система отказала — пробуем скопировать ссылку.
    }
  }
  if (deps.copy) {
    try {
      await deps.copy(url);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
  return 'failed';
}
