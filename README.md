# Cobi — Agentic Mağaza Asistanı

ikas mağazaları için AI destekli müşteri chatbot uygulaması. Mağaza sahibi uygulamayı kurduğunda vitrinde otomatik widget belirir; müşteriler ürün arar, gezinir ve ödemeye yönlendirilir.

## Özellikler

- OAuth ile otomatik kurulum
- Vitrine otomatik widget (`createStorefrontJSScript`)
- Merchant onboarding wizard (admin paneli)
- DeepSeek V4 Flash tabanlı agentic chatbot
- Vitrinde sayfa gezintisi, arama, sepet ve ödeme aksiyonları

## Kurulum

```bash
pnpm install
cp .env.example .env
pnpm prisma:init
pnpm codegen
pnpm dev
```

### Gerekli env değişkenleri

- `NEXT_PUBLIC_CLIENT_ID` / `CLIENT_SECRET` — ikas app credentials
- `NEXT_PUBLIC_DEPLOY_URL` — public HTTPS URL (vitrin widget için zorunlu; local test için Cloudflare tunnel)
- `DEEPSEEK_API_KEY` — DeepSeek API anahtarı
- `SECRET_COOKIE_PASSWORD` — 32+ karakter session şifresi

## Akış

1. Mağaza sahibi ikas uygulama mağazasından Cobi'yi kurar
2. OAuth tamamlanır → vitrin script'i otomatik eklenir
3. Admin panelinde onboarding wizard gösterilir
4. Müşteriler `*.ikas.shop` vitrininde sağ alttaki chatbot ile etkileşir

## Geliştirme notları

- Vitrin testi için `localhost` çalışmaz; `npx cloudflared tunnel --url http://localhost:3000` kullanın
- Widget sayfası: `/widget?authorizedAppId=...&storeName=...`
- Chatbot API: `POST /api/chatbot` (header: `x-authorized-app-id`)
