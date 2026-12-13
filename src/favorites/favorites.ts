const key = 'ekb-walk.favorites.v1';

interface FavoritesState {
  mode: 'persistent' | 'temporary';
  routeIds: string[];
}

type Disk = Pick<Storage, 'getItem' | 'setItem'>;

export function createFavorites(disk: () => Disk) {
  let mode: FavoritesState['mode'] = 'persistent';
  let ids: string[] = [];

  function readFavorites(allowed?: ReadonlySet<string>): FavoritesState {
    if (mode === 'persistent') {
      try {
        const raw = disk().getItem(key);
        const value = raw === null ? { version: 1, routeIds: [] } : JSON.parse(raw);
        if (value?.version !== 1 || !Array.isArray(value.routeIds)) throw Error('Unsupported favorites');
        ids = Array.from(new Set<string>(value.routeIds.filter((id: unknown) => typeof id === 'string')));
      } catch {
        mode = 'temporary';
      }
    }
    return { mode, routeIds: allowed ? ids.filter(id => allowed.has(id)) : [...ids] };
  }

  function change(id: string, add: boolean): FavoritesState {
    readFavorites();
    if (ids.includes(id) !== add) {
      ids = add ? [id, ...ids] : ids.filter(existing => existing !== id);
      if (mode === 'persistent') {
        try {
          disk().setItem(key, JSON.stringify({ version: 1, routeIds: ids }));
        } catch { mode = 'temporary'; }
      }
    }
    return { mode, routeIds: [...ids] };
  }
  return { readFavorites, addFavorite: (id: string) => change(id, true), removeFavorite: (id: string) => change(id, false) };
}

