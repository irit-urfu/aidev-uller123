import { createCatalogLoader } from '../catalog/catalog-loader';
import { mountCatalog } from './catalog-view';
import './styles.css';

const root = document.querySelector<HTMLElement>('#catalog');
if (root) {
  const base = new URL('./', document.baseURI);
  const loadCatalog = createCatalogLoader(new URL('data/routes.v1.json', base).href);

  mountCatalog(root, {
    async load(force) {
      const result = await loadCatalog({ force });
      if (!result.ok) return null;

      return {
        routes: result.value.routes.map((route) => ({
          ...route,
          photo: new URL(route.coverUrl, base).href,
          stopCount: route.stops.length,
        })),
      };
    },
  });
}
