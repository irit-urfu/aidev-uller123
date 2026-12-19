import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CatalogV1 } from '../../src/shared/contracts/catalog';

interface SourceManifest {
  readonly places: Record<string, { readonly locationSource: string; readonly lat: number; readonly lon: number }>;
  readonly photos: Record<string, {
    readonly placeId: string;
    readonly source: string;
    readonly author: string;
    readonly license: string;
    readonly licenseUrl: string;
  }>;
}

function document<Shape>(name: string): Shape {
  return JSON.parse(readFileSync(new URL(`../../public/data/${name}`, import.meta.url), 'utf8')) as Shape;
}

const catalog = document<CatalogV1>('routes.v1.json');
const sources = document<SourceManifest>('sources.v1.json');

describe('ФТ-1 · выпускной набор REAL', () => {
  it('П-ФТ-1-01 · не менее 20 разных содержательных прогулок со связанными остановками', () => {
    expect(catalog.version).toBe(1);
    expect(catalog.routes.length).toBeGreaterThanOrEqual(20);
    expect(new Set(catalog.routes.map(({ id }) => id)).size).toBe(catalog.routes.length);
    expect(new Set(catalog.routes.map(({ stops }) => stops.map(({ placeId }) => placeId).join('|'))).size)
      .toBe(catalog.routes.length);
    expect(new Set(catalog.places.map(({ id }) => id)).size).toBe(catalog.places.length);
    const placeIds = new Set(catalog.places.map(({ id }) => id));
    for (const route of catalog.routes) {
      expect(route.title.trim()).not.toBe('');
      expect(route.description.trim()).not.toBe('');
      expect(Number.isInteger(route.durationMinutes) && route.durationMinutes > 0).toBe(true);
      expect(Number.isInteger(route.distanceMeters) && route.distanceMeters > 0).toBe(true);
      expect(route.stops.length).toBeGreaterThanOrEqual(2);
      expect(route.stops.length).toBeLessThanOrEqual(10);
      expect(new Set(route.stops.map(({ placeId }) => placeId)).size).toBe(route.stops.length);
      for (const stop of route.stops) {
        expect(placeIds.has(stop.placeId)).toBe(true);
        expect(stop.description.trim()).not.toBe('');
      }
    }
  });

  it('сохраняет 1–6 рекомендаций и подтверждённые места Екатеринбурга', () => {
    const recommendations = catalog.routes.filter(({ recommended }) => recommended);
    expect(recommendations.length).toBeGreaterThanOrEqual(1);
    expect(recommendations.length).toBeLessThanOrEqual(6);
    for (const place of catalog.places) {
      expect(place.address).toMatch(/Екатеринбург/);
      expect(place.mapUrl).toMatch(/^https:\/\//);
      expect(sources.places[place.id]?.locationSource).toMatch(/^https:\/\//);
      expect(sources.places[place.id]?.lat).toBeGreaterThan(56.7);
      expect(sources.places[place.id]?.lat).toBeLessThan(57.0);
      expect(sources.places[place.id]?.lon).toBeGreaterThan(60.4);
      expect(sources.places[place.id]?.lon).toBeLessThan(60.9);
    }
  });

  it('у каждой карточки своя обложка', () => {
    const covers = catalog.routes.map(({ coverUrl }) => coverUrl);
    expect(new Set(covers).size).toBe(covers.length);

    const checksums = covers.map((photo) => createHash('sha256')
      .update(readFileSync(new URL(`../../public/${photo}`, import.meta.url)))
      .digest('hex'));
    expect(new Set(checksums).size).toBe(covers.length);
  });

  it('для каждой обложки и фотографии остановки есть файл и атрибуция', () => {
    const photos = new Set(catalog.routes.flatMap((route) => [
      route.coverUrl,
      ...route.stops.map(({ photoUrl }) => photoUrl),
    ]));
    expect(photos.size).toBeGreaterThan(0);
    for (const photo of photos) {
      expect(photo).toMatch(/^images\/[\w.-]+\.jpg$/);
      expect(existsSync(new URL(`../../public/${photo}`, import.meta.url))).toBe(true);
      expect(sources.photos[photo]?.source).toMatch(/^https:\/\//);
      expect(sources.photos[photo]?.author.trim()).not.toBe('');
      expect(sources.photos[photo]?.license).toBeTruthy();
      expect(sources.photos[photo]?.licenseUrl).toMatch(/^https:\/\//);
    }
  });

  it('фотография остановки и обложка относятся к местам маршрута', () => {
    for (const route of catalog.routes) {
      expect(route.stops.map(stop => stop.placeId), route.title)
        .toContain(sources.photos[route.coverUrl]?.placeId);
      for (const stop of route.stops) {
        expect(sources.photos[stop.photoUrl]?.placeId, stop.photoUrl).toBe(stop.placeId);
      }
    }
  });

  it('музейная подборка включает отдельные площадки истории, искусства и геологии', () => {
    const museumRoutes = catalog.routes.filter(route => route.topics.includes('museums'));
    const stops = new Set(museumRoutes.flatMap(route => route.stops.map(stop => stop.placeId)));
    for (const placeId of ['city-history', 'fine-arts', 'geology', 'hermitage-ural']) {
      expect(stops.has(placeId), placeId).toBe(true);
    }
    const architectureVisits = museumRoutes.filter(route => route.stops.some(stop => stop.placeId === 'architecture'));
    expect(architectureVisits.length).toBeLessThanOrEqual(2);
  });
});
