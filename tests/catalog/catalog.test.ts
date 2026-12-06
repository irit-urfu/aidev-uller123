import { describe, expect, it } from 'vitest';
import {
  initialCatalogContext,
  selectRoutes,
  type CatalogContext,
} from '../../src/catalog/catalog';
import { syn30, synTie } from './fixtures';

describe('Рекомендации', () => {
  const fromLongestFirst = { routes: [...syn30.routes].reverse() };

  it('П-ФТ-2-01 и П-ФТ-8-01 · первое открытие показывает рекомендации от коротких к длинным', () => {
    const initial = initialCatalogContext();
    const result = selectRoutes(fromLongestFirst, initial);

    expect(initial).toEqual({ mode: 'recommended', topics: [], sort: 'ascending' });
    expect(result.map(({ id }) => id)).toEqual(['R02', 'R01', 'R05', 'R03', 'R06']);
  });

  it('П-ФТ-2-02 · шесть ручных рекомендаций', () => {
    const catalog = {
      routes: syn30.routes.map((route) => route.id === 'R04' ? { ...route, recommended: true } : route),
    };
    const result = selectRoutes(catalog, initialCatalogContext());
    expect(result.map(({ id }) => id)).toEqual(['R02', 'R04', 'R01', 'R05', 'R03', 'R06']);
  });

  it('ФТ-2 · одна ручная рекомендация', () => {
    const catalog = {
      routes: syn30.routes.map((route) => ({ ...route, recommended: route.id === 'R04' })),
    };
    expect(selectRoutes(catalog, initialCatalogContext()).map(({ id }) => id)).toEqual(['R04']);
  });
});

describe('Сортировка', () => {
  const tail = Array.from({ length: 24 }, (_, index) => `R${String(index + 7).padStart(2, '0')}`);
  const data: { context: CatalogContext; ids: string[] }[] = [
    { context: { mode: 'recommended', sort: 'ascending', topics: [] }, ids: ['R02', 'R01', 'R05', 'R03', 'R06'] },
    { context: { mode: 'recommended', sort: 'descending', topics: [] }, ids: ['R06', 'R03', 'R01', 'R05', 'R02'] },
    { context: { mode: 'all', sort: 'ascending', topics: ['museums'] }, ids: ['R02', 'R04', 'R01', 'R05', 'R03', 'R06', ...tail] },
    { context: { mode: 'all', sort: 'descending', topics: ['museums'] }, ids: [...tail].reverse().concat(['R06', 'R03', 'R01', 'R05', 'R04', 'R02']) },
    { context: { mode: 'filtered', sort: 'ascending', topics: ['museums', 'architecture'] }, ids: ['R01', 'R05', 'R06'] },
    { context: { mode: 'filtered', sort: 'descending', topics: ['museums', 'architecture'] }, ids: ['R06', 'R01', 'R05'] },
  ];

  it.each(data)('П-ФТ-8-01 · $context.mode / $context.sort', ({ context, ids }) => {
    expect(selectRoutes(syn30, context).map(({ id }) => id)).toEqual(ids);
  });

  it.each(['ascending', 'descending'] as const)('П-ФТ-8-02 · равные минуты, русское название и ID в %s', (sort) => {
    const context: CatalogContext = { mode: 'all', sort, topics: [] };
    for (const dataset of [syn30, synTie]) {
      const catalog = { routes: [...dataset.routes].reverse() };
      const equalDuration = selectRoutes(catalog, context).filter(({ durationMinutes }) => durationMinutes === 60);
      expect(equalDuration.map(({ id }) => id)).toEqual(['R01', 'R05']);
    }
  });

  it.each(['ascending', 'descending'] as const)('ФТ-8 · название и ID задают разные порядки в %s', (sort) => {
    const context: CatalogContext = { mode: 'all', sort, topics: [] };
    const routes = [
      { id: 'R03', title: 'АРКА', topics: ['architecture'] as const, durationMinutes: 60, recommended: false },
      { id: 'R01', title: 'Дворы', topics: ['architecture'] as const, durationMinutes: 60, recommended: false },
      { id: 'R02', title: 'арка', topics: ['architecture'] as const, durationMinutes: 60, recommended: false },
    ];

    expect(selectRoutes({ routes }, context).map(({ id }) => id)).toEqual(['R02', 'R03', 'R01']);
    expect(selectRoutes({ routes: [...routes].reverse() }, context).map(({ id }) => id))
      .toEqual(['R02', 'R03', 'R01']);
  });
});
