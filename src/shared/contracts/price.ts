export type Price =
  | {
      readonly kind: 'known';
      readonly rub: number;
      readonly sourceUrl: string;
      readonly checkedOn: string;
    }
  | { readonly kind: 'unknown' };
