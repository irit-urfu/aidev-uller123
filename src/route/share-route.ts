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
  void id;
  void base;
  return '';
}

export async function shareRoute(title: string, url: string, deps: ShareDeps): Promise<ShareOutcome> {
  void title;
  void url;
  void deps;
  return 'failed';
}
