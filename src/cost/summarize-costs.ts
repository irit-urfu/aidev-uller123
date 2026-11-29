import type { Price } from '../shared/contracts/price';

export type CostSummary =
  | { readonly kind: 'known'; readonly rub: number }
  | { readonly kind: 'free' }
  | { readonly kind: 'partial'; readonly rub: number }
  | { readonly kind: 'unknown' };

type CostResult =
  | { readonly ok: true; readonly value: CostSummary }
  | { readonly ok: false; readonly error: 'INVALID_PRICES' };

function invalidPrices(): CostResult {
  return { ok: false, error: 'INVALID_PRICES' };
}

export function summarizeCosts(prices: readonly Price[]): CostResult {
  if (!Array.isArray(prices) || prices.length < 2 || prices.length > 10) {
    return invalidPrices();
  }

  let knownCount = 0;
  let rub = 0;

  for (let index = 0; index < prices.length; index += 1) {
    if (!Object.hasOwn(prices, index)) {
      return invalidPrices();
    }
    const price: Price | undefined = prices[index];
    if (price == null || typeof price !== 'object') {
      return invalidPrices();
    }
    if (price.kind === 'unknown') {
      continue;
    }
    if (price.kind !== 'known' || !Number.isSafeInteger(price.rub) || price.rub < 0) {
      return invalidPrices();
    }
    if (price.rub > Number.MAX_SAFE_INTEGER - rub) {
      return invalidPrices();
    }

    knownCount += 1;
    rub += price.rub;
  }

  if (knownCount === 0) {
    return { ok: true, value: { kind: 'unknown' } };
  }
  if (knownCount < prices.length) {
    return { ok: true, value: { kind: 'partial', rub } };
  }
  if (rub === 0) {
    return { ok: true, value: { kind: 'free' } };
  }
  return { ok: true, value: { kind: 'known', rub } };
}
