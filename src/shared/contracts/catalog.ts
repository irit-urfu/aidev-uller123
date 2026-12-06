import type { Price } from './price';

export const TOPICS = ['architecture', 'unusual', 'food', 'calm', 'museums'] as const;
export type Topic = typeof TOPICS[number];

export interface Place {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly mapUrl: string;
  readonly websiteUrl: string | null;
}

export interface Stop {
  readonly placeId: string;
  readonly description: string;
  readonly photoUrl: string;
  readonly price: Price;
}

export interface Route {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly coverUrl: string;
  readonly topics: readonly Topic[];
  readonly recommended: boolean;
  readonly durationMinutes: number;
  readonly distanceMeters: number;
  readonly stops: readonly Stop[];
}

export interface CatalogV1 {
  readonly version: 1;
  readonly places: readonly Place[];
  readonly routes: readonly Route[];
}
