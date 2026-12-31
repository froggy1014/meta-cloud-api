<!-- languages -->
<p align="center"><a href="../../README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português (Brasil)</a> · <strong>Bahasa Indonesia</strong> · <a href="README.hi.md">हिन्दी</a> · <a href="README.ar.md">العربية</a> · <a href="README.tr.md">Türkçe</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a></p>

> Ini terjemahan dari [README berbahasa Inggris](../../README.md), yang mungkin lebih baru. Menemukan kesalahan? Kirim pull request.
<!-- /languages -->

<div align="center">
  <img src="../../public/README.svg" alt="meta-cloud-api" width="120">
  <h1>meta-cloud-api</h1>
  <p><strong>TypeScript SDK yang aktif dipelihara untuk WhatsApp Cloud API resmi.</strong></p>
  <p>Meta <a href="https://github.com/WhatsApp/WhatsApp-Nodejs-SDK">mengarsipkan SDK Node.js buatan mereka sendiri</a> pada 2023. Yang ini terus berjalan.</p>

  [![npm version](https://img.shields.io/npm/v/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![npm downloads](https://img.shields.io/npm/dm/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/froggy1014/meta-cloud-api/blob/main/LICENSE)
  [![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

  <p><a href="https://meta-cloud-api.site/">Dokumentasi</a> · <a href="https://playground.meta-cloud-api.site/">Playground</a> · <a href="https://meta-cloud-api.site/id/getting-started/installation">Memulai</a></p>

  <a href="https://meta-cloud-api.site/film/launch.mp4"><img src="../../public/readme-film.avif" width="800" alt="Film 26 detik tanpa suara percakapan. Seorang pelanggan mengetuk Confirm di chat WhatsApp, satu baris kode yang diketik dijalankan, dan balasannya tiba. Hal yang sama terjadi untuk sebuah paket, toko bunga, dan klinik, lalu perintah instalasi muncul."></a>

</div>

## Mulai Cepat

**Proyek baru?** Buat kerangka aplikasi WhatsApp yang langsung jalan dalam 30 detik. Tidak perlu akun Meta untuk memulai:

```bash
npm create whatsapp-app@latest my-bot
cd my-bot && npm run dev
```

Aplikasi terbuka dalam mode mock: Anda berperan sebagai pelanggan di browser, pesan Anda diproses SDK sebagai payload webhook sungguhan, lalu `lib/bot.ts` membalas. Tambahkan kredensial ke `.env.local`, dan kode yang sama akan berkomunikasi dengan WhatsApp sungguhan. Lihat [create-whatsapp-app](../../packages/create-whatsapp-app).

**Lebih suka AI yang mengerjakannya?** Berikan alamat ini ke Claude atau ChatGPT sebagai custom connector. Tidak perlu memasang apa pun, tidak perlu akun Meta:

```text
https://meta-cloud-api.site/mcp
```

Sebutkan apa yang ingin Anda kirim. AI akan merancang template atau Flow, lalu memberi Anda pratinjau dan kodenya. Agar AI juga bisa mengajukan dan mengirim dari akun Anda sendiri, pasang di tempat Anda menulis kode:

```bash
claude plugin marketplace add froggy1014/meta-cloud-api
claude plugin install whatsapp@meta-cloud-api
```

[Tambahkan ke VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522whatsapp%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522meta-cloud-api-mcp%25402%2522%255D%257D), [tambahkan ke Cursor](https://meta-cloud-api.site/id/getting-started/ai-agents/#pasang-untuk-mengajukan-dan-mengirim), atau jalankan `npx -y meta-cloud-api-mcp@2` di klien MCP mana pun. Lihat [Membangun dengan agen AI](https://meta-cloud-api.site/id/getting-started/ai-agents).

**Sudah punya proyek?**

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

## Mengapa meta-cloud-api?

> **SDK Node.js WhatsApp milik Meta sendiri sudah [diarsipkan sejak Juni 2023](https://github.com/WhatsApp/WhatsApp-Nodejs-SDK)** — tidak ada perbaikan, pembaruan, maupun dukungan OpenAPI v23. meta-cloud-api adalah alternatif yang dipelihara dan type-safe, dibangun di atas Cloud API resmi yang sama.

| | meta-cloud-api | SDK resmi | Library WhatsApp Web (whatsapp-web.js, Baileys) |
|---|---|---|---|
| Basis API | Cloud API resmi | Cloud API resmi | WhatsApp Web hasil reverse engineering |
| Risiko akun diblokir | Tidak ada | Tidak ada | Ya — melanggar ToS WhatsApp |
| Pemeliharaan | Aktif (mengikuti OpenAPI v23) | **Diarsipkan sejak 2023** | Bervariasi |
| TypeScript | Strict, tipe request/response lengkap | Sebagian | Bervariasi |
| Cakupan API | 22 modul (Messages, Flows, Calling, Payments, dan lainnya) | Berfokus pada pesan | Fitur akun pribadi |
| Webhook | Satu handler untuk server apa pun: web `Request` atau `(req, res)` milik Node | Manual | Sistem event khusus |

Jika Anda membangun di atas Cloud API resmi dan tidak ingin bergantung pada SDK yang tidak dipelihara, inilah wujud SDK yang diarsipkan itu seandainya Meta terus merilisnya.

Klien TypeScript lain yang dipelihara untuk API resmi yang sama:

| | meta-cloud-api | [@great-detail/whatsapp](https://www.npmjs.com/package/@great-detail/whatsapp) | [@kapso/whatsapp-cloud-api](https://www.npmjs.com/package/@kapso/whatsapp-cloud-api) | [whatsapp-api-js](https://www.npmjs.com/package/whatsapp-api-js) |
|---|---|---|---|---|
| Pesan, media, webhook bertanda tangan | Ya | Ya | Ya | Ya |
| Pengelolaan template | Ya | Ya | Ya | Tidak |
| Flows: buat, publikasikan, endpoint terenkripsi | Ya | Tidak | Ya | Tidak |
| Calling | Ya | Tidak | Ya | Ya |
| Grup, kode QR, pengguna yang diblokir | Ya | Tidak | Tidak | Ya |
| Marketing Messages API | Ya | Tidak | Tidak | Tidak |
| Pembayaran di India, pengaturan commerce | Ya | Tidak | Tidak | Tidak |
| Thread control, buku kontak | Ya | Tidak | Tidak | Tidak |
| Deduplikasi webhook | Ya | Tidak | Tidak | Tidak |
| Inbox dan nomor telepon yang di-hosting | Tidak | Tidak | Dengan akun Kapso | Tidak |
| Dukungan server webhook | Apa pun yang menerima web `Request` atau `(req, res)` milik Node | Buat adapter sendiri | Buat adapter sendiri | 11 target |
| Dependensi runtime | Tidak ada | ky, openapi-fetch | zod | Tidak ada |
| Node.js minimum | 22 | 22 | 20.19 | 22.13 |

Dibaca dari paket npm yang dipublikasikan pada 31 Desember 2026 (4.0.0, 9.2.0, 0.4.0 dan 6.4.1). "Tidak" berarti paket tersebut tidak punya method untuk itu. @great-detail/whatsapp juga mengekspor klien eksperimental yang dihasilkan dari file OpenAPI milik Meta, yang tidak dihitung di sini. Menemukan kesalahan? [Buka issue](https://github.com/froggy1014/meta-cloud-api/issues).

**Pindah dari paket `whatsapp`?** [Panduan migrasi](https://meta-cloud-api.site/id/getting-started/migrate-from-whatsapp-nodejs-sdk) memetakan setiap API dari SDK yang diarsipkan (konfigurasi, pesan, template, webhook, error) ke meta-cloud-api, lengkap dengan checklist.

## Cakupan API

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

## Webhooks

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

Gunakan server Anda sendiri. Handler menerima web `Request` dan mengembalikan `Response`; `toNodeHandler` mengubahnya menjadi `(req, res)` milik Node:

| Server | Pemasangan | Panduan |
|---|---|---|
| Next.js App Router | `export const { GET, POST } = whatsapp` | [Next.js App Router](https://meta-cloud-api.site/id/guides/nextjs-app/) |
| Next.js Pages Router | `export default toNodeHandler(whatsapp.webhook)` | [Next.js Pages Router](https://meta-cloud-api.site/id/guides/nextjs-pages/) |
| Express | `app.all('/webhook', toNodeHandler(whatsapp.webhook))` | [Express](https://meta-cloud-api.site/id/guides/express/) |
| NestJS | `app.use('/webhook', toNodeHandler(whatsapp.webhook))` | [NestJS](https://meta-cloud-api.site/id/guides/nestjs/) |
| Fastify | `toNodeHandler(whatsapp.webhook)` pada `request.raw` dan `reply.raw` | [Fastify](https://meta-cloud-api.site/id/guides/fastify/) |
| Hono | `app.all('/webhook', (c) => whatsapp.webhook(c.req.raw))` | [Hono](https://meta-cloud-api.site/id/guides/hono/) |
| Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Nitro, Elysia, Koa, AWS Lambda, `node:http` | Satu atau dua baris | [Gunakan server Anda sendiri](https://meta-cloud-api.site/id/guides/any-framework/) |

Versi 4 menghapus `expressWebhookHandler` dan handler per framework lainnya. [Cara pindahnya](https://meta-cloud-api.site/id/guides/any-framework/#pindah-dari-handler-per-framework) hanya mengubah route.

Semua 30+ jenis field webhook didukung — pesan, status, template, flow, grup, panggilan, dan lainnya. Lihat [dokumentasi Webhooks](https://meta-cloud-api.site/) untuk daftar handler lengkap.

## Persyaratan

- **Node.js** 22+, **Bun**, **Deno**, **Cloudflare Workers** atau **Vercel Edge** — tanpa dependensi runtime, tanpa impor `node:*` ([panduan runtime](https://meta-cloud-api.site/id/guides/runtimes))
- **TypeScript** 4.5+ (untuk proyek TypeScript)

## Sumber Daya

- **[Dokumentasi](https://meta-cloud-api.site/)** — Panduan, referensi API, dan contoh
- **[Memulai](https://meta-cloud-api.site/id/getting-started/installation)** — Penyiapan dalam 5 menit
- **[Referensi API](https://meta-cloud-api.site/id/api/messages)** — Setiap endpoint terdokumentasi
- **[Contoh](../../examples/)** — Express, Next.js App Router, Pages Router

## Contoh

| Contoh | Deskripsi |
|---|---|
| [whatsapp-inbox](../../examples/whatsapp-inbox/) | Inbox bersama dengan bot yang bisa menyerahkan percakapan ke manusia. Berjalan tanpa key, di Vercel atau dengan `docker compose up`. [Demo](https://whatsapp-inbox-demo.vercel.app) |
| [express-simple](../../examples/express-simple/) | Integrasi Express.js dasar |
| [express-production](../../examples/express-production/) | Siap produksi dengan alur percakapan, DB, dan queue |
| [nextjs-app-router](../../examples/nextjs-app-router-example/) | Integrasi Next.js App Router |
| [nextjs-pages-router](../../examples/nextjs-page-router-example/) | Integrasi Next.js Pages Router |

## Kontribusi

Kami menyambut kontribusi! Lihat [Panduan Kontribusi](../../CONTRIBUTING.md) kami untuk detailnya.

## Lisensi

Lisensi MIT - lihat file [LICENSE](../../LICENSE) untuk detailnya.
