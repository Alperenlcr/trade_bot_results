// Referans linkleri env'den; tanımlı değilse varsayılan linkler kullanılır.
import type { BotKey } from './products';

const urls: Record<BotKey, { binance: string; bybit: string }> = {
  btc: {
    binance: import.meta.env.PUBLIC_BINANCE_URL ?? 'https://www.binance.com/en/copy-trading/lead-details/4965482140792366337?ref=1116146315',
    bybit: import.meta.env.PUBLIC_BYBIT_URL ?? 'https://bybit.onelink.me/EhY6/8h2m7q19',
  },
  gold: {
    binance: 'https://www.binance.com/copy-trading/lead-details/5377666701881815553',
    bybit: 'https://bybit.onelink.me/EhY6/qrk234lk',
  },
};

export const exchanges = (bot: BotKey) => [
  { name: 'Binance', url: urls[bot].binance, logo: '/assets/logos/binance.png' },
  { name: 'Bybit', url: urls[bot].bybit, logo: '/assets/logos/bybit.png' },
];
