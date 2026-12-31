<!-- languages -->
<p align="center"><a href="../../README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português (Brasil)</a> · <a href="README.id.md">Bahasa Indonesia</a> · <a href="README.hi.md">हिन्दी</a> · <a href="README.ar.md">العربية</a> · <strong>Türkçe</strong> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a></p>

> Bu, daha güncel olabilecek [İngilizce README](../../README.md) dosyasının çevirisidir. Hata mı buldunuz? Pull request gönderin.
<!-- /languages -->

<div align="center">
  <img src="../../public/README.svg" alt="meta-cloud-api" width="120">
  <h1>meta-cloud-api</h1>
  <p><strong>Resmi WhatsApp Cloud API için aktif olarak bakımı yapılan TypeScript SDK.</strong></p>
  <p>Meta 2023'te <a href="https://github.com/WhatsApp/WhatsApp-Nodejs-SDK">kendi Node.js SDK'sını arşivledi</a>. Bu proje ise yoluna devam etti.</p>

  [![npm version](https://img.shields.io/npm/v/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![npm downloads](https://img.shields.io/npm/dm/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/froggy1014/meta-cloud-api/blob/main/LICENSE)
  [![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

  <p><a href="https://meta-cloud-api.site/">Dokümantasyon</a> · <a href="https://playground.meta-cloud-api.site/">Playground</a> · <a href="https://meta-cloud-api.site/getting-started/installation">Başlarken</a></p>

  <a href="https://meta-cloud-api.site/film/launch.mp4"><img src="../../public/readme-film.avif" width="800" alt="Konuşma içermeyen 26 saniyelik bir film. Bir müşteri WhatsApp sohbetinde Confirm düğmesine dokunur, yazılan tek satır kod çalışır ve yanıt gelir. Aynısı bir kargo paketi, bir çiçekçi ve bir klinik için de olur, ardından kurulum komutu görünür."></a>

</div>

## Hızlı Başlangıç

**Yeni bir proje mi?** 30 saniyede çalışan bir WhatsApp uygulaması iskeleti oluşturun. Başlamak için Meta hesabı gerekmez:

```bash
npm create whatsapp-app@latest my-bot
cd my-bot && npm run dev
```

Uygulama mock modunda açılır: tarayıcıda müşteri rolünü siz oynarsınız, mesajınız gerçek bir webhook payload'u olarak SDK'dan geçer ve `lib/bot.ts` yanıt verir. Kimlik bilgilerinizi `.env.local` dosyasına ekleyin, aynı kod gerçek WhatsApp ile konuşur. Bkz. [create-whatsapp-app](../../packages/create-whatsapp-app).

**Bu işi bir yapay zekâya mı yaptırmak istersiniz?** Claude veya ChatGPT'ye bu adresi özel bağlayıcı (custom connector) olarak verin. Kurulacak bir şey yok, Meta hesabı da gerekmez:

```text
https://meta-cloud-api.site/mcp
```

Ne göndermek istediğinizi söyleyin. Template'i veya Flow'u tasarlar, size bir önizleme ve kodu verir. Kendi hesabınızdan onaya sunup gönderim de yapabilmesi için sunucuyu kod yazdığınız yere kurun:

```bash
claude plugin marketplace add froggy1014/meta-cloud-api
claude plugin install whatsapp@meta-cloud-api
```

[VS Code'a ekleyin](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522whatsapp%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522meta-cloud-api-mcp%25402%2522%255D%257D), [Cursor'a ekleyin](https://meta-cloud-api.site/getting-started/ai-agents/#install-to-submit-and-send) veya herhangi bir MCP istemcisinde `npx -y meta-cloud-api-mcp@2` komutunu çalıştırın. Bkz. [Yapay zekâ ajanıyla geliştirin](https://meta-cloud-api.site/getting-started/ai-agents).

**Mevcut bir proje mi?**

```bash
pnpm add meta-cloud-api
```

```typescript
import WhatsApp from 'meta-cloud-api';

const wa = new WhatsApp({
    accessToken: process.env.CLOUD_API_ACCESS_TOKEN!,
    phoneNumberId: Number(process.env.WA_PHONE_NUMBER_ID),
});

// Send a text message
await wa.messages.text({ to: '1234567890', body: 'Hello from TypeScript!' });

// Send a template message
await wa.messages.template({
    to: '1234567890',
    body: {
        name: 'hello_world',
        language: { code: 'en_US', policy: 'deterministic' },
    },
});

// Send an image
await wa.messages.image({ to: '1234567890', body: { link: 'https://example.com/image.png' } });
```

## Neden meta-cloud-api?

> **Meta'nın kendi WhatsApp Node.js SDK'sı [Haziran 2023'ten beri arşivde](https://github.com/WhatsApp/WhatsApp-Nodejs-SDK)** — düzeltme yok, güncelleme yok, OpenAPI v23 desteği yok. meta-cloud-api, aynı resmi Cloud API üzerine kurulu, bakımı yapılan ve tip güvenli bir alternatiftir.

| | meta-cloud-api | Resmi SDK | WhatsApp Web kütüphaneleri (whatsapp-web.js, Baileys) |
|---|---|---|---|
| API temeli | Resmi Cloud API | Resmi Cloud API | Tersine mühendislikle çözülmüş WhatsApp Web |
| Hesabın engellenme riski | Yok | Yok | Var — WhatsApp kullanım koşullarını ihlal eder |
| Bakım | Aktif (OpenAPI v23'ü takip eder) | **2023'ten beri arşivde** | Değişir |
| TypeScript | Strict, eksiksiz istek/yanıt tipleri | Kısmi | Değişir |
| API kapsamı | 22 modül (Messages, Flows, Calling, Payments ve daha fazlası) | Mesajlaşma odaklı | Kişisel hesap özellikleri |
| Webhook'lar | Her sunucu için tek handler: web `Request` veya Node'un `(req, res)` biçimi | Elle | Özel olay sistemi |

Resmi Cloud API üzerinde geliştirme yapıyorsanız ve bakımı yapılmayan bir SDK'ya bel bağlamak istemiyorsanız: Meta arşivlenen SDK'yı yayınlamaya devam etseydi işte böyle görünürdü.

Aynı resmi API için bakımı yapılan diğer TypeScript istemcileri:

| | meta-cloud-api | [@great-detail/whatsapp](https://www.npmjs.com/package/@great-detail/whatsapp) | [@kapso/whatsapp-cloud-api](https://www.npmjs.com/package/@kapso/whatsapp-cloud-api) | [whatsapp-api-js](https://www.npmjs.com/package/whatsapp-api-js) |
|---|---|---|---|---|
| Mesajlar, medya, imzalı webhook'lar | Evet | Evet | Evet | Evet |
| Template yönetimi | Evet | Evet | Evet | Hayır |
| Flows: oluşturma, yayınlama, şifreli endpoint | Evet | Hayır | Evet | Hayır |
| Calling | Evet | Hayır | Evet | Evet |
| Gruplar, QR kodları, engellenen kullanıcılar | Evet | Hayır | Hayır | Evet |
| Marketing Messages API | Evet | Hayır | Hayır | Hayır |
| Hindistan'da ödemeler, ticaret ayarları | Evet | Hayır | Hayır | Hayır |
| Thread kontrolü, kişi defteri | Evet | Hayır | Hayır | Hayır |
| Webhook tekilleştirme | Evet | Hayır | Hayır | Hayır |
| Barındırılan gelen kutusu ve telefon numaraları | Hayır | Hayır | Kapso hesabıyla | Hayır |
| Webhook sunucu desteği | Web `Request` veya Node'un `(req, res)` biçimini alan her sunucu | Adaptörü kendiniz getirirsiniz | Adaptörü kendiniz getirirsiniz | 11 hedef |
| Çalışma zamanı bağımlılıkları | Yok | ky, openapi-fetch | zod | Yok |
| Minimum Node.js sürümü | 20.12 | 22 | 20.19 | 22.13 |

Bu bilgiler, npm'de yayınlanmış paketler 31 Aralık 2026'da incelenerek derlenmiştir (3.17.1, 9.2.0, 0.4.0 ve 6.4.1). "Hayır", pakette bunun için bir metot olmadığı anlamına gelir. @great-detail/whatsapp ayrıca Meta'nın OpenAPI dosyasından üretilen deneysel bir istemci de dışa aktarır; bu istemci burada hesaba katılmamıştır. Bir hata mı buldunuz? [Issue açın](https://github.com/froggy1014/meta-cloud-api/issues).

**`whatsapp` paketinden mi geliyorsunuz?** [Geçiş rehberi](https://meta-cloud-api.site/getting-started/migrate-from-whatsapp-nodejs-sdk), arşivlenen SDK'nın her API'sini (yapılandırma, mesajlar, template'ler, webhook'lar, hatalar) meta-cloud-api'deki karşılığıyla eşleştirir ve bir kontrol listesi sunar.

## API Kapsamı

```
wa.messages              // Text, image, video, document, audio, sticker, location, contact, template, interactive, reaction
wa.media                 // Upload, get, delete media
wa.templates             // Create, list, delete message templates
wa.flows                 // WhatsApp Flows management
wa.groups                // Group management
wa.calling               // Voice calling
wa.payments              // Payment processing (India)
wa.businessProfile       // Business profile management
wa.phoneNumbers          // Phone number management
wa.commerce              // Commerce settings
wa.marketingMessages     // Marketing message management
wa.qrCode               // QR code generation
wa.registration          // Phone registration
wa.twoStepVerification   // 2FA management
wa.encryption            // End-to-end encryption
wa.blockUsers            // Block/unblock users
wa.contactBook           // Check or delete a BSUID contact book entry
wa.threadControl         // Conversation Routing: pass, release, take threads
wa.waba                  // WhatsApp Business Account management
wa.business              // Business portfolio, pre-verified phone numbers, owned/client WABAs, credit lines
wa.messageHistory        // Message history and history events
wa.solutions             // Multi-Partner Solutions management
```

## Webhook'lar

```typescript
import express from 'express';
import { fetchWebhookHandler, toNodeHandler } from 'meta-cloud-api';

const app = express();

// Handler is automatically cached per phoneNumberId — safe against HMR re-evaluation
const Whatsapp = fetchWebhookHandler({
    accessToken: process.env.CLOUD_API_ACCESS_TOKEN!,
    phoneNumberId: Number(process.env.WA_PHONE_NUMBER_ID),
    webhookVerificationToken: process.env.WEBHOOK_VERIFICATION_TOKEN,
    // Reject forged POSTs: require a valid X-Hub-Signature-256 from Meta
    appSecret: process.env.APP_SECRET,
    verifyWebhookSignature: true,
});

// Handle incoming text messages — echo back to sender
Whatsapp.processor.onText(async (wa, processed) => {
    const { message } = processed;
    await wa.messages.text({ to: message.from, body: `Echo: ${message.text.body}` });
});

// Handle message status updates
Whatsapp.processor.onStatus((wa, processed) => {
    const { status } = processed;
    console.log(`Message ${status.id}: ${status.status}`);
});

// Handle template status changes
Whatsapp.processor.onMessageTemplateStatusUpdate((wa, { value }) => {
    console.log(`Template "${value.message_template_name}" is now ${value.event}`);
});

// Mount before express.json(): the signature covers the exact bytes Meta sent
app.all('/webhook', toNodeHandler(Whatsapp.webhook));
```

Kendi sunucunuzu kullanın. Handler bir web `Request` alır ve bir `Response` döndürür; `toNodeHandler` onu Node'un `(req, res)` biçimine dönüştürür:

| Sunucu | Bağlama | Rehber |
|---|---|---|
| Next.js App Router | `export const { GET, POST } = whatsapp` | [Next.js App Router](https://meta-cloud-api.site/guides/nextjs-app/) |
| Next.js Pages Router | `export default toNodeHandler(whatsapp.webhook)` | [Next.js Pages Router](https://meta-cloud-api.site/guides/nextjs-pages/) |
| Express | `app.all('/webhook', toNodeHandler(whatsapp.webhook))` | [Express](https://meta-cloud-api.site/guides/express/) |
| NestJS | `app.use('/webhook', toNodeHandler(whatsapp.webhook))` | [NestJS](https://meta-cloud-api.site/guides/nestjs/) |
| Fastify | `request.raw` ve `reply.raw` üzerinde `toNodeHandler(whatsapp.webhook)` | [Fastify](https://meta-cloud-api.site/guides/fastify/) |
| Hono | `app.all('/webhook', (c) => whatsapp.webhook(c.req.raw))` | [Hono](https://meta-cloud-api.site/guides/hono/) |
| Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Nitro, Elysia, Koa, AWS Lambda, `node:http` | Bir iki satır | [Kendi sunucunuzu kullanın](https://meta-cloud-api.site/guides/any-framework/) |

Önceki sürümlerdeki `expressWebhookHandler` ve framework'e özel diğer handler'lar çalışmaya devam eder. Ancak kullanımdan kaldırılacak (deprecated) olarak işaretlenmiştir; yerlerine bu handler'ı kullanın.

30'dan fazla webhook alan türünün tamamı desteklenir — mesajlar, durumlar, template'ler, flow'lar, gruplar, aramalar ve daha fazlası. Handler'ların tam listesi için [Webhooks dokümantasyonuna](https://meta-cloud-api.site/) bakın.

## Gereksinimler

- **Node.js** 20.12+, **Bun**, **Deno**, **Cloudflare Workers** veya **Vercel Edge** — çalışma zamanı bağımlılığı yok, `node:*` import'u yok ([runtime rehberi](https://meta-cloud-api.site/guides/runtimes))
- **TypeScript** 4.5+ (TypeScript projeleri için)

## Kaynaklar

- **[Dokümantasyon](https://meta-cloud-api.site/)** — Rehberler, API referansı ve örnekler
- **[Başlarken](https://meta-cloud-api.site/getting-started/installation)** — 5 dakikada kurulum
- **[API Referansı](https://meta-cloud-api.site/api/messages)** — Her endpoint belgelenmiş
- **[Örnekler](../../examples/)** — Express, Next.js App Router, Pages Router

## Örnekler

| Örnek | Açıklama |
|---|---|
| [whatsapp-inbox](../../examples/whatsapp-inbox/) | Gerektiğinde konuşmayı insanlara devreden bir bot içeren ortak gelen kutusu. Anahtar olmadan, Vercel'de veya `docker compose up` ile çalışır. [Demo](https://whatsapp-inbox-demo.vercel.app) |
| [express-simple](../../examples/express-simple/) | Temel Express.js entegrasyonu |
| [express-production](../../examples/express-production/) | Konuşma akışları, veritabanı ve kuyruklarla üretime hazır |
| [nextjs-app-router](../../examples/nextjs-app-router-example/) | Next.js App Router entegrasyonu |
| [nextjs-pages-router](../../examples/nextjs-page-router-example/) | Next.js Pages Router entegrasyonu |

## Katkıda Bulunma

Katkılarınızı bekliyoruz! Ayrıntılar için [Katkı Rehberimize](../../CONTRIBUTING.md) bakın.

## Lisans

MIT Lisansı - ayrıntılar için [LICENSE](../../LICENSE) dosyasına bakın.
