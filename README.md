A single-page dashboard that visualizes the backtest and live-style performance of the ExecutorBTC Trend-Following Bot (v5), a professional cryptocurrency algorithmic trading system. View the dashboard at [https://executortrading.com](https://executortrading.com) (English, also /tr/, /ar/, /zh/).

# Executor Trading — Website

Bitcoin (BTC) üzerinde çalışan, trend-takip esaslı algoritmik trading botu **ExecutorBTC**'nin tanıtım ve performans sitesi. [Astro](https://astro.build) + Tailwind ile derlenir. 4 dil: `/` İngilizce (varsayılan), `/tr/`, `/ar/` (RTL), `/zh/`. Tek (koyu) tema. Hakkımızda + 4 yasal sayfa, çerez onayı (GA4 ve Clarity yalnızca onayla yüklenir).

Küçük özet veriler (`i18n.json`, `config.json`, `monthly.csv`, `yearly.csv`, `trades.csv`, varsayılan 1 yıllık seri) build zamanında sayfaya gömülür; büyük/nadiren kullanılan veriler (`performance.csv` ve diğer zaman aralığı CSV'leri) tarayıcıda çalışma anında `fetch` edilir — bu kısımlar `data/` güncellenince, rebuild olmadan bile anında günceldir.

**Önemli:** `assets/` ve `data/` klasörleri repo kökünde durur ve değiştirilmemelidir — günlük otomasyon `data/ExecutorBTC/tables/*.csv` dosyalarını tam olarak bu yoldan güncelleyip push ediyor. Site GitHub Pages'te barınır; `main`'e her push ve günlük "Update data" workflow'u `.github/workflows/deploy.yml` ile build + yayın tetikler (`/en/` → `/` yönlendirmesi `astro.config.mjs` › `redirects`).

## Geliştirme

```
npm install
npm run dev       # http://localhost:4321
npm run check     # astro check (tip kontrolü)
npm run build     # dist/ üretir (astro build + statik dosya kopyalama)
npm run preview   # üretilen dist/'i yerel olarak sun
```

## Klasör yapısı

```
.
├── src/
│   ├── layouts/BaseLayout.astro   # <head> (SEO.astro), Header, Footer, CookieConsent
│   ├── pages/
│   │   ├── [...path].astro        # tüm dil × sayfa kombinasyonları (slug'lar: src/i18n/utils.ts)
│   │   ├── 404.astro
│   │   └── sitemap.xml.ts
│   ├── content/blog/{lang}/*.md   # blog yazıları — yazım kuralları: BLOG.md
│   ├── i18n/                      # site metinleri (en/tr/ar/zh.json) + getPath / useTranslations
│   ├── data/                      # contact.ts (iletişim e-postası), exchanges.ts (affiliate linkleri)
│   ├── styles/global.css          # Tailwind, fontlar, marka token'ları, dashboard CSS değişkenleri
│   ├── lib/loadSiteData.ts        # build-time veri okuma (data/ExecutorBTC/i18n.json, config.json, küçük CSV'ler)
│   └── components/
│       ├── App.tsx                # dashboard adası (grafik, tablolar, SSS, rehber, referral formu)
│       ├── HubPage.astro          # ana sayfa: ürün seçimi (BTC / BIST / GOLD)
│       ├── BotPage.astro          # /btc/ ve /gold/: App + sections/HowItWorks
│       └── styleUtil.ts           # inline CSS string → React style objesi yardımcı fonksiyonu
├── scripts/copy-static.mjs        # build sonrası assets/, robots.txt, sitemap.xml, llms.txt
│                                   #   ve lazy-fetch edilen büyük CSV'leri dist/'e kopyalar
├── scripts/fetch-indices.mjs      # S&P 500 + Nasdaq-100: FRED günlük → daily.csv, Yahoo saatlik (son 2 yıl) → hourly.csv
├── scripts/fetch-binance-stats.mjs # Binance AUM + takipçi sayısı → data/<bot>/binance.json (takipçi kartı)
├── scripts/fetch-bybit-stats.mjs  # Bybit AUM + takipçi sayısı → data/<bot>/bybit.json (headless Chrome ile)
├── .github/workflows/indices.yml  # üç fetch script'ini her gün 01:30 UTC'de çalıştırıp commit'ler
├── .github/workflows/deploy.yml   # build + GitHub Pages yayını (main push'u ve Update data sonrası)
├── assets/
│   ├── logos/                     # binance.png, bybit.png, logo.png, favicon.ico
│   └── guide/                     # step-1..6-tr/en.jpeg (Binance/Bybit kurulum adımları)
└── data/
    ├── ExecutorBTC/
    │   ├── i18n.json                  # Dashboard metinleri (en / tr / ar / zh)
    │   ├── config.json                # Platform linkleri, referans linki, sürümler
    │   ├── binance.json, bybit.json   # Borsa başına AUM + takipçi; sitede toplamları (indices.yml günceller)
    │   ├── indices/daily.csv, hourly.csv # S&P 500 / Nasdaq-100 (indices.yml günceller; grafikte karşılaştırma)
    │   └── tables/                    # Tüm sayısal veri (CSV) — otomasyon burayı günceller
    │       ├── 3m.csv 6m.csv 1y.csv 3y.csv 5y.csv all.csv   # portföy + BTC birikimli getiri
    │       ├── daily.csv monthly.csv yearly.csv             # gün / ay / yıl serileri
    │       ├── trades.csv                                    # tüm işlem geçmişi
    │       └── performance.csv                               # rolling-window analiz tablosu
    ├── ExecutorBIST/tables/monthly.csv  # aylık hisse seçimleri + getiriler (elle güncellenir; /bist/ ve ana sayfa)
    └── ExecutorGOLD/                    # tables/ (bot günceller), config.json, i18n.json (BTC'den farklı metinler)
```

`google-apps-script.js` siteye dahil değildir — `data/ExecutorBTC/config.json`'daki `referral.formEndpoint`'in işaret ettiği, ayrı olarak Google Apps Script'e deploy edilmiş referral-form backend'inin kaynak kodudur.

> **Uyarı:** Bu site finansal tavsiye değildir. Geçmiş performans gelecekteki sonuçları garanti etmez.
> İletişim: `info@executortrading.com` (`src/data/contact.ts`).
