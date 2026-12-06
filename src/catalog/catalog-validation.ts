import { TOPICS, type CatalogV1, type Place, type Route, type Stop } from '../shared/contracts/catalog';
import type { Price } from '../shared/contracts/price';

const topicValues = new Set<string>(TOPICS);
const photoPath = /^images\/[a-z\d][a-z\d._-]*\.jpg$/i;
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPositiveInteger(value: unknown): boolean {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isPhoto(value: unknown): boolean {
  return typeof value === 'string' && photoPath.test(value);
}

function isHttpsUrl(value: unknown): boolean {
  if (typeof value !== 'string' || !/^https:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.username === '' && url.password === '';
  } catch {
    return false;
  }
}

function isCalendarDate(value: unknown): boolean {
  if (typeof value !== 'string' || !isoDate.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isPrice(value: unknown): value is Price {
  if (!isRecord(value)) return false;
  if (value.kind === 'unknown') return Object.keys(value).length === 1;
  return value.kind === 'known'
    && typeof value.rub === 'number'
    && Number.isSafeInteger(value.rub)
    && value.rub >= 0
    && isCalendarDate(value.checkedOn)
    && isHttpsUrl(value.sourceUrl);
}

function isPlace(value: unknown): value is Place {
  return isRecord(value)
    && hasText(value.id)
    && hasText(value.name)
    && hasText(value.address)
    && isHttpsUrl(value.mapUrl)
    && (value.websiteUrl === null || isHttpsUrl(value.websiteUrl));
}

function isStop(value: unknown): value is Stop {
  return isRecord(value)
    && hasText(value.placeId)
    && hasText(value.description)
    && isPhoto(value.photoUrl)
    && isPrice(value.price);
}

function isRoute(value: unknown): value is Route {
  return isRecord(value)
    && hasText(value.id)
    && hasText(value.title)
    && hasText(value.description)
    && isPhoto(value.coverUrl)
    && typeof value.recommended === 'boolean'
    && isPositiveInteger(value.durationMinutes)
    && isPositiveInteger(value.distanceMeters)
    && Array.isArray(value.topics)
    && value.topics.length > 0
    && value.topics.every((topic: unknown) => typeof topic === 'string' && topicValues.has(topic))
    && new Set(value.topics).size === value.topics.length
    && Array.isArray(value.stops)
    && value.stops.length >= 2
    && value.stops.length <= 10
    && value.stops.every(isStop);
}

export function isCatalogV1(value: unknown): value is CatalogV1 {
  if (!isRecord(value) || value.version !== 1) return false;
  const { places, routes } = value;
  if (!Array.isArray(places) || !places.every(isPlace)) return false;
  if (!Array.isArray(routes) || !routes.every(isRoute)) return false;

  const placeIds = new Set(places.map((place) => place.id));
  const routeIds = new Set(routes.map((route) => route.id));
  if (placeIds.size !== places.length || routeIds.size !== routes.length) return false;

  const recommendations = routes.filter((route) => route.recommended).length;
  return recommendations >= 1 && recommendations <= 6
    && routes.every((route) => route.stops.every((stop) => placeIds.has(stop.placeId)));
}
