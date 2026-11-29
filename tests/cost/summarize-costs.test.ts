import { describe, expect, it } from 'vitest';
import { summarizeCosts } from '../../src/cost/summarize-costs';
import type { Price } from '../../src/shared/contracts/price';

const unknownPrice = { kind: 'unknown' } as const;

function knownPrice(rub: number): Price {
  return {
    kind: 'known',
    rub,
    sourceUrl: 'https://fixtures.example/fixtures/prices',
    checkedOn: '2026-11-01',
  };
}

describe('Расходы на одного посетителя', () => {
  it.each([
    ['P01 · все цены известны', [knownPrice(400), knownPrice(250)], { kind: 'known', rub: 650 }],
    ['P02 · все остановки бесплатны', [knownPrice(0), knownPrice(0)], { kind: 'free' }],
    ['P03 · известна только часть', [knownPrice(400), unknownPrice], { kind: 'partial', rub: 400 }],
    ['P04 · известная часть равна нулю', [knownPrice(0), unknownPrice], { kind: 'partial', rub: 0 }],
    ['P05 · все цены неизвестны', [unknownPrice, unknownPrice], { kind: 'unknown' }],
    ['P06 · нулевые цены не скрывают положительную сумму', [knownPrice(400), knownPrice(0), knownPrice(0)], { kind: 'known', rub: 400 }],
  ] as const)('%s', (_caseName, prices, value) => {
    expect(summarizeCosts(prices)).toStrictEqual({ ok: true, value });
  });

  it('РАС-07 · считает стоимость десяти остановок', () => {
    const prices = Array.from({ length: 10 }, () => knownPrice(1));
    expect(summarizeCosts(prices)).toStrictEqual({ ok: true, value: { kind: 'known', rub: 10 } });
  });

  it.each([
    ['неизвестная цена в середине', [knownPrice(400), unknownPrice, knownPrice(250), knownPrice(0)]],
    ['неизвестная цена в начале', [unknownPrice, knownPrice(250), knownPrice(0), knownPrice(400)]],
  ] as const)('РАС-11 · %s', (_name, original) => {
    const prices = Object.freeze(original.map((price) => Object.freeze({ ...price })));
    expect(summarizeCosts(prices)).toStrictEqual({ ok: true, value: { kind: 'partial', rub: 650 } });
    expect(prices).toStrictEqual(original);
  });
});

describe('Некорректные данные расчёта', () => {
  const invalid = { ok: false, error: 'INVALID_PRICES' };

  it.each([
    { name: 'пустой массив', input: [] },
    { name: 'одна остановка', input: [knownPrice(20)] },
    { name: 'одиннадцать остановок', input: Array.from({ length: 11 }, () => knownPrice(20)) },
    { name: 'null вместо массива', input: null },
    { name: 'пропуск элемента', input: [, knownPrice(20)] },
  ])('РАС-08 · $name', ({ input }) => {
    expect(summarizeCosts(input as unknown as readonly Price[])).toStrictEqual(invalid);
  });

  it('РАС-08 · унаследованный индекс не заполняет пропуск', () => {
    const prices = [, knownPrice(20)];
    const prototype = Object.create(Array.prototype);
    Object.defineProperty(prototype, 0, { value: knownPrice(20) });
    Object.setPrototypeOf(prices, prototype);
    expect(summarizeCosts(prices as readonly Price[])).toStrictEqual(invalid);
  });

  it('РАС-08 · переопределённый итератор не заполняет пропуск', () => {
    const prices = [, knownPrice(20)];
    prices[Symbol.iterator] = () => [knownPrice(20), knownPrice(20)].values();
    expect(summarizeCosts(prices as readonly Price[])).toStrictEqual(invalid);
  });

  it.each([
    { name: 'отрицательное значение', entry: knownPrice(-1) },
    { name: 'дробное число', entry: knownPrice(0.5) },
    { name: 'NaN', entry: knownPrice(Number.NaN) },
    { name: 'бесконечность', entry: knownPrice(Number.POSITIVE_INFINITY) },
    { name: 'строка вместо числа', entry: { ...knownPrice(1), rub: '100' } },
    { name: 'вне диапазона точных чисел', entry: knownPrice(Number.MAX_SAFE_INTEGER + 1) },
    { name: 'недопустимый вид цены', entry: { kind: 'other' } },
  ])('РАС-09 · $name', ({ entry }) => {
    const prices = [entry, knownPrice(20)] as unknown as readonly Price[];
    expect(summarizeCosts(prices)).toStrictEqual(invalid);
  });

  it('РАС-10 · принимает максимально допустимую точную сумму', () => {
    const prices = [knownPrice(Number.MAX_SAFE_INTEGER), knownPrice(0)];
    expect(summarizeCosts(prices)).toStrictEqual({
      ok: true,
      value: { kind: 'known', rub: Number.MAX_SAFE_INTEGER },
    });
  });

  it('РАС-10 · возвращает ошибку при переполнении суммы', () => {
    const prices = [knownPrice(Number.MAX_SAFE_INTEGER), knownPrice(1)];
    expect(summarizeCosts(prices)).toStrictEqual(invalid);
  });
});
