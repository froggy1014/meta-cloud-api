<!-- languages -->
<p align="center"><a href="../../README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português (Brasil)</a> · <a href="README.id.md">Bahasa Indonesia</a> · <strong>हिन्दी</strong> · <a href="README.ar.md">العربية</a> · <a href="README.tr.md">Türkçe</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a></p>

> यह [अंग्रेज़ी README](../../README.md) का अनुवाद है, जो इससे ज़्यादा नया हो सकता है। कोई गलती मिली? Pull request भेजें।
<!-- /languages -->

<div align="center">
  <img src="../../public/README.svg" alt="meta-cloud-api" width="120">
  <h1>meta-cloud-api</h1>
  <p><strong>official WhatsApp Cloud API के लिए सक्रिय रूप से maintain किया जाने वाला TypeScript SDK।</strong></p>
  <p>Meta ने 2023 में <a href="https://github.com/WhatsApp/WhatsApp-Nodejs-SDK">अपना खुद का Node.js SDK archive कर दिया</a>। यह वाला चलता रहा।</p>

  [![npm version](https://img.shields.io/npm/v/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![npm downloads](https://img.shields.io/npm/dm/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/froggy1014/meta-cloud-api/blob/main/LICENSE)
  [![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

  <p><a href="https://meta-cloud-api.site/">डॉक्स</a> · <a href="https://playground.meta-cloud-api.site/">Playground</a> · <a href="https://meta-cloud-api.site/hi/getting-started/installation">शुरू करें</a></p>

  <a href="https://meta-cloud-api.site/film/launch.mp4"><img src="../../public/readme-film.avif" width="800" alt="बिना आवाज़ वाली 26 सेकंड की फ़िल्म। एक कस्टमर WhatsApp चैट में Confirm पर टैप करता है, टाइप की हुई code की एक लाइन चलती है, और जवाब आ जाता है। यही एक पार्सल, एक फूल वाले और एक क्लिनिक के साथ होता है, फिर install command दिखती है।"></a>

</div>

## Quick Start

**नया प्रोजेक्ट?** 30 सेकंड में एक चलता हुआ WhatsApp ऐप scaffold करें। शुरू करने के लिए Meta account की ज़रूरत नहीं:

```bash
npm create whatsapp-app@latest my-bot
cd my-bot && npm run dev
```

यह mock mode में खुलता है: ब्राउज़र में कस्टमर आप बनते हैं, आपका मैसेज एक असली webhook payload के रूप में SDK से होकर गुज़रता है, और `lib/bot.ts` जवाब देता है। `.env.local` में credentials जोड़ें और वही code असली WhatsApp से बात करने लगता है। देखें [create-whatsapp-app](../../packages/create-whatsapp-app)।

**चाहते हैं कि यह काम कोई AI करे?** Claude या ChatGPT को यह address एक custom connector के रूप में दें। कुछ install नहीं करना, Meta account भी नहीं चाहिए:

```text
https://meta-cloud-api.site/mcp
```

बताइए कि आप क्या भेजना चाहते हैं। यह टेम्पलेट या Flow डिज़ाइन करता है और आपको preview और code देता है। अगर आप चाहते हैं कि यह आपके अपने account से submit और send भी करे, तो इसे वहाँ install करें जहाँ आप code लिखते हैं:

```bash
claude plugin marketplace add froggy1014/meta-cloud-api
claude plugin install whatsapp@meta-cloud-api
```

[VS Code में जोड़ें](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522whatsapp%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522meta-cloud-api-mcp%25403%2522%255D%257D), [Cursor में जोड़ें](https://meta-cloud-api.site/hi/getting-started/ai-agents/#submit-और-send-करने-के-लिए-install-करें), या किसी भी MCP client में `npx -y meta-cloud-api-mcp@3` चलाएँ। देखें [AI agent के साथ बनाएँ](https://meta-cloud-api.site/hi/getting-started/ai-agents)।

**मौजूदा प्रोजेक्ट?**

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

## meta-cloud-api क्यों?

> **Meta का अपना WhatsApp Node.js SDK [June 2023 से archived है](https://github.com/WhatsApp/WhatsApp-Nodejs-SDK)** — न कोई fix, न update, न OpenAPI v23 support। meta-cloud-api उसी official Cloud API पर बना, maintain किया जाने वाला, type-safe विकल्प है।

| | meta-cloud-api | Official SDK | WhatsApp Web libraries (whatsapp-web.js, Baileys) |
|---|---|---|---|
| API का आधार | Official Cloud API | Official Cloud API | Reverse-engineer किया गया WhatsApp Web |
| Account ban का जोखिम | कोई नहीं | कोई नहीं | हाँ — WhatsApp ToS का उल्लंघन |
| Maintenance | Active (OpenAPI v23 के साथ चलता है) | **2023 से archived** | अलग-अलग |
| TypeScript | Strict, पूरे request/response types | आंशिक | अलग-अलग |
| API coverage | 22 modules (Messages, Flows, Calling, Payments, और भी) | मुख्यतः messaging | Personal account वाले features |
| Webhooks | किसी भी server के लिए एक handler: web `Request` या Node का `(req, res)` | Manual | Custom event system |

अगर आप official Cloud API पर बना रहे हैं और किसी ऐसे SDK पर दाँव नहीं लगाना चाहते जिसे कोई maintain नहीं करता, तो Meta अपना archived SDK जारी रखता तो वह ऐसा ही दिखता।

उसी official API के लिए maintain किए जाने वाले दूसरे TypeScript clients:

| | meta-cloud-api | [@great-detail/whatsapp](https://www.npmjs.com/package/@great-detail/whatsapp) | [@kapso/whatsapp-cloud-api](https://www.npmjs.com/package/@kapso/whatsapp-cloud-api) | [whatsapp-api-js](https://www.npmjs.com/package/whatsapp-api-js) |
|---|---|---|---|---|
| Messages, media, signed webhooks | हाँ | हाँ | हाँ | हाँ |
| टेम्पलेट management | हाँ | हाँ | हाँ | नहीं |
| Flows: create, publish, encrypted endpoint | हाँ | नहीं | हाँ | नहीं |
| Calling | हाँ | नहीं | हाँ | हाँ |
| Groups, QR codes, blocked users | हाँ | नहीं | नहीं | हाँ |
| Marketing Messages API | हाँ | नहीं | नहीं | नहीं |
| भारत में Payments, commerce settings | हाँ | नहीं | नहीं | नहीं |
| Thread control, contact book | हाँ | नहीं | नहीं | नहीं |
| Webhook में डुप्लिकेट हटाना | हाँ | नहीं | नहीं | नहीं |
| Hosted inbox और phone numbers | नहीं | नहीं | Kapso account के साथ | नहीं |
| Webhook server support | web `Request` या Node का `(req, res)` लेने वाला कोई भी | adapter खुद बनाएँ | adapter खुद बनाएँ | 11 targets |
| Runtime dependencies | कोई नहीं | ky, openapi-fetch | zod | कोई नहीं |
| न्यूनतम Node.js | 22 | 22 | 20.19 | 22.13 |

यह जानकारी 31 December 2026 को published npm packages (4.0.0, 9.2.0, 0.4.0 और 6.4.1) से पढ़ी गई है। "नहीं" का मतलब है कि package में इसके लिए कोई method नहीं है। @great-detail/whatsapp Meta की OpenAPI file से generate किया गया एक experimental client भी export करता है, जिसे यहाँ नहीं गिना गया है। कोई गलती मिली? [Issue खोलें](https://github.com/froggy1014/meta-cloud-api/issues)।

**`whatsapp` package से आ रहे हैं?** [Migration guide](https://meta-cloud-api.site/hi/getting-started/migrate-from-whatsapp-nodejs-sdk) archived SDK के हर API (config, messages, templates, webhooks, errors) को meta-cloud-api से map करती है, एक checklist के साथ।

## API Coverage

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

अपना server खुद लाएँ। handler एक web `Request` लेता है और `Response` लौटाता है; `toNodeHandler` इसे Node का `(req, res)` बना देता है:

| Server | Mount | Guide |
|---|---|---|
| Next.js App Router | `export const { GET, POST } = whatsapp` | [Next.js App Router](https://meta-cloud-api.site/hi/guides/nextjs-app/) |
| Next.js Pages Router | `export default toNodeHandler(whatsapp.webhook)` | [Next.js Pages Router](https://meta-cloud-api.site/hi/guides/nextjs-pages/) |
| Express | `app.all('/webhook', toNodeHandler(whatsapp.webhook))` | [Express](https://meta-cloud-api.site/hi/guides/express/) |
| NestJS | `app.use('/webhook', toNodeHandler(whatsapp.webhook))` | [NestJS](https://meta-cloud-api.site/hi/guides/nestjs/) |
| Fastify | `request.raw` और `reply.raw` पर `toNodeHandler(whatsapp.webhook)` | [Fastify](https://meta-cloud-api.site/hi/guides/fastify/) |
| Hono | `app.all('/webhook', (c) => whatsapp.webhook(c.req.raw))` | [Hono](https://meta-cloud-api.site/hi/guides/hono/) |
| Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Nitro, Elysia, Koa, AWS Lambda, `node:http` | एक-दो लाइन | [अपना server खुद लाएँ](https://meta-cloud-api.site/hi/guides/any-framework/) |

Version 4 में `expressWebhookHandler` और बाकी per-framework handlers हटा दिए गए। [नए तरीके पर आने](https://meta-cloud-api.site/hi/guides/any-framework/#per-framework-handlers-से-आ-रहे-हैं) में सिर्फ़ route बदलता है।

सभी 30+ webhook field types supported हैं — messages, statuses, templates, flows, groups, calls, और भी बहुत कुछ। Handlers की पूरी list के लिए [Webhooks documentation](https://meta-cloud-api.site/) देखें।

## ज़रूरतें

- **Node.js** 22+, **Bun**, **Deno**, **Cloudflare Workers** या **Vercel Edge** — कोई runtime dependency नहीं, कोई `node:*` import नहीं ([runtime guide](https://meta-cloud-api.site/hi/guides/runtimes))
- **TypeScript** 4.5+ (TypeScript प्रोजेक्ट्स के लिए)

## Resources

- **[Documentation](https://meta-cloud-api.site/)** — Guides, API reference और examples
- **[शुरू करें](https://meta-cloud-api.site/hi/getting-started/installation)** — 5 मिनट में setup
- **[API Reference](https://meta-cloud-api.site/hi/api/messages)** — हर endpoint documented है
- **[Examples](../../examples/)** — Express, Next.js App Router, Pages Router

## Examples

| Example | विवरण |
|---|---|
| [whatsapp-inbox](../../examples/whatsapp-inbox/) | Shared inbox, जिसमें एक bot बातचीत लोगों को सौंप देता है। बिना keys के, Vercel पर या `docker compose up` से चलता है। [Demo](https://whatsapp-inbox-demo.vercel.app) |
| [express-simple](../../examples/express-simple/) | Basic Express.js integration |
| [express-production](../../examples/express-production/) | Conversation flows, DB और queues के साथ production-ready |
| [nextjs-app-router](../../examples/nextjs-app-router-example/) | Next.js App Router integration |
| [nextjs-pages-router](../../examples/nextjs-page-router-example/) | Next.js Pages Router integration |

## Contributing

आपके contributions का स्वागत है! Details के लिए हमारी [Contributing Guide](../../CONTRIBUTING.md) देखें।

## License

MIT License - details के लिए [LICENSE](../../LICENSE) file देखें।
