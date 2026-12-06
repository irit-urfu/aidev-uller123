import type { Topic } from '../catalog/catalog';
import { mountCatalog, type WalkCard } from './catalog-view';
import mockupCatalog from '../../lab/lab5/figma-data.json';
import './styles.css';

const photographs = import.meta.glob<string>('../../lab/lab5/assets/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
});

// Исходный демовход остаётся заглушкой загрузки до браузерного красного прогона T-009.
const routes: WalkCard[] = mockupCatalog.tours.map((walk) => ({
  id: walk.id,
  title: walk.title,
  topics: walk.topics as Topic[],
  durationMinutes: walk.time,
  recommended: walk.recommended,
  description: walk.desc,
  photo: photographs[`../../lab/lab5/${walk.coverPhoto}`],
  distanceMeters: walk.distanceMeters,
  stopCount: walk.stops.length,
}));

const root = document.querySelector<HTMLElement>('#catalog');
if (root) mountCatalog(root, { routes });
