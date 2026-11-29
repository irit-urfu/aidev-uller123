import type { CatalogRoute } from '../../src/catalog/catalog';

const syn30Routes: readonly CatalogRoute[] = [
  { id: 'R01', title: 'Архитектура центра', topics: ['architecture', 'museums'], durationMinutes: 60, recommended: true },
  { id: 'R02', title: 'Кафе центра', topics: ['food'], durationMinutes: 30, recommended: true },
  { id: 'R03', title: 'Необычные дворы', topics: ['unusual'], durationMinutes: 90, recommended: true },
  { id: 'R04', title: 'Спокойный вечер', topics: ['calm'], durationMinutes: 45, recommended: false },
  { id: 'R05', title: 'Дворы центра', topics: ['architecture'], durationMinutes: 60, recommended: true },
  { id: 'R06', title: 'Музейный день', topics: ['museums'], durationMinutes: 120, recommended: true },
  ...Array.from({ length: 24 }, (_, index): CatalogRoute => {
    const number = index + 7;
    const suffix = String(number).padStart(2, '0');
    return { id: `R${suffix}`, title: `Еда ${suffix}`, topics: ['food'], durationMinutes: index + 121, recommended: false };
  }),
];

export const syn30 = {
  routes: Object.freeze(syn30Routes.map((route) => Object.freeze({ ...route, topics: Object.freeze(route.topics) }))),
};

export const synTie = {
  routes: syn30.routes.map((route) => route.id === 'R05' ? { ...route, title: 'архитектура центра' } : route),
};

export const synEmpty = {
  routes: syn30.routes.map((route): CatalogRoute => {
    if (route.id === 'R01') return { ...route, topics: ['architecture'] };
    if (route.id === 'R06') return { ...route, topics: ['calm'] };
    return route;
  }),
};
