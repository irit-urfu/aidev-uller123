import { expect, it } from 'vitest';
import { initialCatalogContext, selectRoutes, updateCatalogContext } from '../../src/catalog/catalog';
import { syn30, synEmpty } from './fixtures';

it('П-ФТ-3-01/02 · полный каталог сохраняет тему и сортировку, новый выбор включает фильтр', () => {
  const initial = initialCatalogContext();
  const museums = updateCatalogContext(initial, { type: 'toggleTopic', topic: 'museums' });
  const descending = updateCatalogContext(museums, { type: 'setSort', sort: 'descending' });
  const all = updateCatalogContext(descending, { type: 'showAll' });
  const picked = updateCatalogContext(all, { type: 'toggleTopic', topic: 'architecture' });

  expect(selectRoutes(syn30, descending).map(({ id }) => id)).toEqual(['R06', 'R01']);
  expect(all).toEqual({ mode: 'all', topics: ['museums'], sort: 'descending' });
  expect(selectRoutes(syn30, all)).toHaveLength(30);
  expect(selectRoutes(syn30, all)[0]?.id).toBe('R30');
  expect(picked).toEqual({ mode: 'filtered', topics: ['museums', 'architecture'], sort: 'descending' });
  expect(selectRoutes(syn30, picked).map(({ id }) => id)).toEqual(['R06', 'R01', 'R05']);
});

it('П-ФТ-4-01 и П-ФТ-5-01 · две темы дают объединение без дублей, одну тему можно снять', () => {
  const museums = updateCatalogContext(initialCatalogContext(), { type: 'toggleTopic', topic: 'museums' });
  const both = updateCatalogContext(museums, { type: 'toggleTopic', topic: 'architecture' });
  const againMuseums = updateCatalogContext(both, { type: 'toggleTopic', topic: 'architecture' });

  expect(both.topics).toEqual(['museums', 'architecture']);
  expect(selectRoutes(syn30, both).map(({ id }) => id)).toEqual(['R01', 'R05', 'R06']);
  expect(againMuseums.topics).toEqual(['museums']);
  expect(selectRoutes(syn30, againMuseums).map(({ id }) => id)).toEqual(['R01', 'R06']);
});

it('П-ФТ-6-01/02 · снятие последней темы возвращает рекомендации в обоих режимах', () => {
  const museums = updateCatalogContext(initialCatalogContext(), { type: 'toggleTopic', topic: 'museums' });
  const descending = updateCatalogContext(museums, { type: 'setSort', sort: 'descending' });
  const all = updateCatalogContext(descending, { type: 'showAll' });

  expect(descending.mode).toBe('filtered');
  expect(all.mode).toBe('all');
  for (const context of [descending, all]) {
    const result = updateCatalogContext(context, { type: 'toggleTopic', topic: 'museums' });
    expect(result).toEqual({ mode: 'recommended', topics: [], sort: 'descending' });
    expect(selectRoutes(syn30, result).map(({ id }) => id)).toEqual(['R06', 'R03', 'R01', 'R05', 'R02']);
  }
});

it('П-ФТ-7-01 · из пустой выдачи можно перейти к совпадениям и ко всем маршрутам', () => {
  const museums = updateCatalogContext(initialCatalogContext(), { type: 'toggleTopic', topic: 'museums' });
  const withFood = updateCatalogContext(museums, { type: 'toggleTopic', topic: 'food' });
  const all = updateCatalogContext(museums, { type: 'showAll' });

  expect(museums).toEqual({ mode: 'filtered', topics: ['museums'], sort: 'ascending' });
  expect(selectRoutes(synEmpty, museums)).toEqual([]);
  const matches = selectRoutes(synEmpty, withFood);
  expect(matches).toHaveLength(25);
  expect(matches[0]?.id).toBe('R02');
  expect(matches.at(-1)?.id).toBe('R30');
  expect(matches.every(({ topics }) => topics.includes('food'))).toBe(true);
  expect(selectRoutes(synEmpty, all)).toHaveLength(30);
  expect(all.topics).toEqual(['museums']);
});
