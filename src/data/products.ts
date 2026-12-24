// Executor Trading ürünleri (ana sayfa kartları ve footer). Sayfası hazır olanın `route`'u var; diğerleri "yakında".
import type { RouteKey } from '../i18n/utils';

export const products: { key: 'btc' | 'bist' | 'gold'; name: string; route?: RouteKey }[] = [
  { key: 'btc', name: 'ExecutorBTC', route: 'btc' },
  { key: 'bist', name: 'ExecutorBIST', route: 'bist' },
  { key: 'gold', name: 'ExecutorGOLD' },
];
