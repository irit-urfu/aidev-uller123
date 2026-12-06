import { describe, expect, it, vi } from 'vitest';
import { createCatalogLoader } from '../../src/catalog/catalog-loader';
import type { CatalogV1, Route, Stop } from '../../src/shared/contracts/catalog';

const endpoint = 'https://test.example/course/data/routes.v1.json';
const failure = { ok: false, error: 'CATALOG_LOAD_FAILED' };
const photo = 'images/test.jpg';
const free: Stop = {
  placeId: 'place-1',
  description: 'Синтетическое бесплатное посещение',
  photoUrl: photo,
  price: { kind: 'known', rub: 0, checkedOn: '2024-02-29', sourceUrl: 'https://test.example/free' },
};
const unknown: Stop = {
  placeId: 'place-2',
  description: 'Синтетическая остановка',
  photoUrl: photo,
  price: { kind: 'unknown' },
};

function route(id: string, recommended = true): Route {
  return {
    id,
    title: `Синтетический маршрут ${id}`,
    description: 'Данные только для проверок загрузки',
    topics: ['museums'],
    durationMinutes: 45,
    distanceMeters: 1200,
    coverUrl: photo,
    recommended,
    stops: [free, unknown],
  };
}

const catalog: CatalogV1 = {
  version: 1,
  places: ['place-1', 'place-2'].map((id) => ({
    id,
    name: id,
    address: 'Тестовый адрес',
    mapUrl: `https://test.example/places/${id}`,
    websiteUrl: null,
  })),
  routes: [route('route-1')],
};

function response(data: unknown, ok = true) {
  return { ok, json: async () => data };
}

function withRoute(patch: object): unknown {
  return { ...catalog, routes: [{ ...route('route-1'), ...patch }] };
}

function withStop(patch: object): unknown {
  return withRoute({ stops: [{ ...free, ...patch }, unknown] });
}

describe('ФТ-1 · HTTP-загрузка и кеш', () => {
  it('кеширует проверенный каталог и принудительно запрашивает новое содержимое', async () => {
    const updated = { ...catalog, routes: [route('route-2')] };
    const request = vi.fn()
      .mockResolvedValueOnce(response(catalog))
      .mockResolvedValueOnce(response(updated));
    const load = createCatalogLoader(endpoint, request);

    expect(await load({ force: false })).toStrictEqual({ ok: true, value: catalog });
    expect(request).toHaveBeenCalledTimes(1);
    expect(await load({ force: false })).toStrictEqual({ ok: true, value: catalog });
    expect(request).toHaveBeenCalledTimes(1);
    expect(await load({ force: true })).toStrictEqual({ ok: true, value: updated });
    expect(request).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenNthCalledWith(1, endpoint, { cache: 'default' });
    expect(request).toHaveBeenNthCalledWith(2, endpoint, { cache: 'no-store' });
  });

  it('выдаёт одинаковую ошибку при сбоях и восстанавливается после повторов', async () => {
    const request = vi.fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response({}, false))
      .mockResolvedValueOnce({ ok: true, json: async () => { throw new SyntaxError('invalid JSON'); } })
      .mockResolvedValueOnce(response(catalog));
    const load = createCatalogLoader(endpoint, request);

    expect(await load({ force: false })).toStrictEqual(failure);
    expect(await load({ force: true })).toStrictEqual(failure);
    expect(await load({ force: true })).toStrictEqual(failure);
    expect(await load({ force: true })).toStrictEqual({ ok: true, value: catalog });
    expect(request).toHaveBeenCalledTimes(4);
  });

  it('не заменяет проверенную копию невалидным ответом', async () => {
    const request = vi.fn().mockResolvedValueOnce(response(catalog)).mockResolvedValueOnce(response({ version: 2 }));
    const load = createCatalogLoader(endpoint, request);

    expect(await load({ force: false })).toStrictEqual({ ok: true, value: catalog });
    expect(await load({ force: true })).toStrictEqual(failure);
    expect(await load({ force: false })).toStrictEqual({ ok: true, value: catalog });
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('сводит параллельные чтения незагруженного каталога к одному запросу', async () => {
    const request = vi.fn().mockResolvedValue(response(catalog));
    const load = createCatalogLoader(endpoint, request);
    expect(await Promise.all([load({ force: false }), load({ force: false })])).toStrictEqual([
      { ok: true, value: catalog },
      { ok: true, value: catalog },
    ]);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('после обычного запроса выполняет запрошенный принудительный повтор с no-store', async () => {
    const updated = { ...catalog, routes: [route('route-2')] };
    let finish!: (value: ReturnType<typeof response>) => void;
    const first = new Promise<ReturnType<typeof response>>((resolve) => { finish = resolve; });
    const request = vi.fn()
      .mockReturnValueOnce(first)
      .mockResolvedValueOnce(response(updated));
    const load = createCatalogLoader(endpoint, request);

    const ordinary = load({ force: false });
    const forced = load({ force: true });
    expect(request).toHaveBeenCalledTimes(1);
    finish(response(catalog));

    expect(await ordinary).toStrictEqual({ ok: true, value: catalog });
    expect(await forced).toStrictEqual({ ok: true, value: updated });
    expect(request).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenNthCalledWith(2, endpoint, { cache: 'no-store' });
  });
});

describe('CatalogV1 · форма и границы', () => {
  it.each([
    ['две остановки и одна рекомендация', catalog],
    ['десять остановок', { ...catalog, routes: [{ ...route('ten'), stops: [free, ...Array.from({ length: 9 }, () => unknown)] }] }],
    ['шесть рекомендаций', { ...catalog, routes: Array.from({ length: 6 }, (_, index) => route(`route-${index}`)) }],
  ] as const)('принимает: %s', async (_label, payload) => {
    const load = createCatalogLoader(endpoint, vi.fn().mockResolvedValue(response(payload)));
    expect(await load({ force: false })).toStrictEqual({ ok: true, value: payload });
  });

  it.each([
    ['пустой документ', null],
    ['неверная версия', { ...catalog, version: 2 }],
    ['нет списка мест', { ...catalog, places: undefined }],
    ['дубли ID мест', { ...catalog, places: [...catalog.places, catalog.places[0]] }],
    ['дубли ID маршрутов', { ...catalog, routes: [route('same'), route('same')] }],
    ['нет рекомендаций', { ...catalog, routes: [route('one', false)] }],
    ['семь рекомендаций', { ...catalog, routes: Array.from({ length: 7 }, (_, index) => route(String(index))) }],
    ['тема вне справочника', withRoute({ topics: ['weather'] })],
    ['повтор темы', withRoute({ topics: ['museums', 'museums'] })],
    ['нет тем', withRoute({ topics: [] })],
    ['нецелые минуты', withRoute({ durationMinutes: 20.25 })],
    ['отрицательные метры', withRoute({ distanceMeters: -5 })],
    ['одна остановка', withRoute({ stops: [free] })],
    ['одиннадцать остановок', withRoute({ stops: Array.from({ length: 11 }, () => unknown) })],
    ['неизвестное место', withStop({ placeId: 'missing' })],
    ['обложка вне каталога фото', withRoute({ coverUrl: 'images/../outside.jpg' })],
    ['адрес сайта с небезопасной схемой', { ...catalog, places: [{ ...catalog.places[0], websiteUrl: 'javascript:alert(0)' }, catalog.places[1]] }],
    ['день вне календаря', withStop({ price: { ...free.price, checkedOn: '2026-02-29' } })],
    ['отрицательная цена', withStop({ price: { ...free.price, rub: -1 } })],
    ['нет источника известной цены', withStop({ price: { ...free.price, sourceUrl: 'not-an-url' } })],
    ['неизвестная цена с рублями', withStop({ price: { kind: 'unknown', rub: 0 } })],
  ] satisfies [string, unknown][])('возвращает ошибку: %s', async (_label, payload) => {
    const load = createCatalogLoader(endpoint, vi.fn().mockResolvedValue(response(payload)));
    expect(await load({ force: false })).toStrictEqual(failure);
  });
});
