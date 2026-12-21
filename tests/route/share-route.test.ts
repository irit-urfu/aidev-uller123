import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { initialCatalogContext } from '../../src/catalog/catalog';
import { openRoute } from '../../src/route/open-route';
import { routeShareUrl, shareRoute } from '../../src/route/share-route';

const base = { origin: 'https://ekb.example', pathname: '/' };

describe('ФТ-26 · ссылка для обмена', () => {
  it('П-ФТ-26-01 · собирает каноническую ссылку на маршрут', () => {
    expect(routeShareUrl('museum', base)).toBe('https://ekb.example/#route/museum');
  });

  it('П-ФТ-26-02 · кодирует идентификатор и сохраняет базу с подпапкой', () => {
    expect(routeShareUrl('a/b c', { origin: 'https://ekb.example', pathname: '/walks/' }))
      .toBe('https://ekb.example/walks/#route/a%2Fb%20c');
  });
});

describe('ФТ-26 · выбор способа обмена', () => {
  it('П-ФТ-26-03 · использует Web Share, если он доступен', async () => {
    const share = vi.fn(async () => {});
    const copy = vi.fn(async () => {});
    const outcome = await shareRoute('Музейный день', 'https://ekb.example/#route/museum', { share, copy });
    expect(outcome).toBe('shared');
    expect(share).toHaveBeenCalledWith({ title: 'Музейный день', url: 'https://ekb.example/#route/museum' });
    expect(copy).not.toHaveBeenCalled();
  });

  it('П-ФТ-26-04 · копирует ссылку, если Web Share недоступен', async () => {
    const copy = vi.fn(async () => {});
    const outcome = await shareRoute('Музейный день', 'https://ekb.example/#route/museum', { copy });
    expect(outcome).toBe('copied');
    expect(copy).toHaveBeenCalledWith('https://ekb.example/#route/museum');
  });

  it('П-ФТ-26-05 · при отказе Web Share переходит к копированию', async () => {
    const share = vi.fn(async () => {
      throw new Error('cancel');
    });
    const copy = vi.fn(async () => {});
    const outcome = await shareRoute('Музейный день', 'https://ekb.example/#route/museum', { share, copy });
    expect(outcome).toBe('copied');
    expect(copy).toHaveBeenCalledTimes(1);
  });

  it('П-ФТ-26-06 · без доступных способов сообщает о неудаче', async () => {
    const outcome = await shareRoute('Музейный день', 'https://ekb.example/#route/museum', {});
    expect(outcome).toBe('failed');
  });

  it('П-ФТ-26-07 · при отказе копирования сообщает о неудаче', async () => {
    const copy = vi.fn(async () => {
      throw new Error('denied');
    });
    const outcome = await shareRoute('Музейный день', 'https://ekb.example/#route/museum', { copy });
    expect(outcome).toBe('failed');
  });
});

describe('ФТ-26 · ссылка открывает тот же маршрут', () => {
  const doc = JSON.parse(readFileSync('public/data/routes.v1.json', 'utf8'));
  const context = { ...initialCatalogContext(), mode: 'all' as const, sort: 'ascending' as const };

  it('П-ФТ-26-08 · идентификатор из ссылки открывает исходный маршрут', async () => {
    const route = doc.routes[0]!;
    const url = routeShareUrl(route.id, base);
    const id = decodeURIComponent(url.split('#route/')[1] ?? '');
    const result = await openRoute(id, 'catalog', context, async () => ({ ok: true, value: doc }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.route.id).toBe(route.id);
  });
});
