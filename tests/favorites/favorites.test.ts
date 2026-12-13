import { describe, expect, it } from 'vitest';
import { createFavorites } from '../../src/favorites/favorites';

function storage(seed: string | null = null) {
  let text = seed;
  return { getItem: () => text, setItem: (_key: string, value: string) => { text = value; } };
}

describe('избранное в текущем браузере', () => {
  it('сохраняет порядок при дублирующем добавлении, переносит наверх после удаления и переживает новый запуск', () => {
    const disk = storage();
    const fav = createFavorites(() => disk);
    fav.addFavorite('a');
    fav.addFavorite('b');
    fav.addFavorite('a');
    expect(fav.readFavorites().routeIds).toEqual(['b', 'a']);
    fav.removeFavorite('a');
    fav.addFavorite('a');
    expect(createFavorites(() => disk).readFavorites().routeIds).toEqual(['a', 'b']);
  });
  it('не теряет чужое добавление между открытиями вкладок и отфильтровывает неизвестные ID после загрузки', () => {
    const disk = storage();
    const first = createFavorites(() => disk);
    const second = createFavorites(() => disk);
    first.addFavorite('a');
    second.addFavorite('b');
    expect(first.readFavorites(new Set(['b'])).routeIds).toEqual(['b']);
  });
  it('при отказе записи сохраняет последнее доступное состояние и новое действие в памяти', () => {
    const disk = storage(JSON.stringify({version: 1, routeIds: ['a']}));
    const fav = createFavorites(() => ({ ...disk, setItem() { throw Error('quota'); } }));
    fav.addFavorite('b');
    expect(fav.readFavorites()).toEqual({mode:'temporary', routeIds:['b', 'a']});
    fav.removeFavorite('a');
    expect(fav.readFavorites().routeIds).toEqual(['b']);
  });
  it('при запрете чтения работает до конца вкладки; повреждённое значение не ломает каталог', () => {
    const fav = createFavorites(() => { throw Error('denied'); });
    fav.addFavorite('b');
    expect(fav.readFavorites()).toEqual({mode:'temporary', routeIds:['b']});
    expect(createFavorites(() => storage('bad json')).readFavorites().routeIds).toEqual([]);
  });
});
