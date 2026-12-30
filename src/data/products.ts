// Executor Trading ürünleri (ana sayfa kartları ve footer). Sayfası hazır olanın `route`'u var; diğerleri "yakında".
import type { RouteKey } from '../i18n/utils';

export const products: { key: 'btc' | 'bist' | 'gold'; name: string; route?: RouteKey }[] = [
  { key: 'btc', name: 'ExecutorBTC', route: 'btc' },
  { key: 'bist', name: 'ExecutorBIST', route: 'bist' },
  { key: 'gold', name: 'ExecutorGOLD', route: 'gold' },
];

// Copy-trading botları: ikisi de aynı panoyu (App.tsx) kullanır; verileri data/<name>/ altındadır.
export const bots = {
  btc: {
    key: 'btc', name: 'ExecutorBTC', priceDecimals: 0, referral: true, liveSince: 2025 as number | null,
    prepVideo: 'Binance-preparation',
  },
  gold: {
    key: 'gold', name: 'ExecutorGOLD', priceDecimals: 2, referral: false, liveSince: null as number | null,
    prepVideo: 'ExecutorGOLD-Binance-preparation',
  },
} as const;
export type BotKey = keyof typeof bots;
export type Bot = (typeof bots)[BotKey];
export const isBot = (route?: string): route is BotKey => route === 'btc' || route === 'gold';
