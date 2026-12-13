const distance = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const form = new Intl.PluralRules('ru-RU');
const units: Partial<Record<Intl.LDMLPluralRule, string>> = {one: 'остановка', few: 'остановки'};

export function formatDistance(meters: number) {
  return distance.format(meters / 1000) + ' км';
}
export function formatStops(count: number) {
  return count + ' ' + (units[form.select(count)] ?? 'остановок');
}

