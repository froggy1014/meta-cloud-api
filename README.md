<!-- languages -->
<p align="center"><strong>English</strong> · <a href="docs/i18n/README.es.md">Español</a> · <a href="docs/i18n/README.pt-BR.md">Português (Brasil)</a> · <a href="docs/i18n/README.id.md">Bahasa Indonesia</a> · <a href="docs/i18n/README.hi.md">हिन्दी</a> · <a href="docs/i18n/README.ar.md">العربية</a> · <a href="docs/i18n/README.tr.md">Türkçe</a> · <a href="docs/i18n/README.de.md">Deutsch</a> · <a href="docs/i18n/README.fr.md">Français</a></p>
<!-- /languages -->

<div align="center">
  <img src="public/README.svg" alt="meta-cloud-api" width="120">
  <h1>meta-cloud-api</h1>
  <p><strong>The actively maintained TypeScript SDK for the official WhatsApp Cloud API.</strong></p>
  <p>Meta <a href="https://github.com/WhatsApp/WhatsApp-Nodejs-SDK">archived their own Node.js SDK</a> in 2023. This one kept going.</p>

  [![npm version](https://img.shields.io/npm/v/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![npm downloads](https://img.shields.io/npm/dm/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/froggy1014/meta-cloud-api/blob/main/LICENSE)
  [![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

  <p><a href="https://meta-cloud-api.site/">Docs</a> · <a href="https://playground.meta-cloud-api.site/">Playground</a> · <a href="https://meta-cloud-api.site/getting-started/installation">Getting Started</a></p>

  <a href="https://meta-cloud-api.site/film/launch.mp4"><img src="public/readme-film.avif" width="800" alt="A 26-second film without speech. A customer taps Confirm in a WhatsApp chat, one typed line of code runs, and the reply arrives. The same happens for a parcel, a florist and a clinic, then the install command appears."></a>

</div>

## Quick Start

**New project?** Scaffold a working WhatsApp app in 30 seconds. No Meta account needed to start:

```bash
npm create whatsapp-app@latest my-bot
cd my-bot && npm run dev
```

It opens in mock mode: you play the customer in the browser, your message runs through the SDK as a real webhook payload, and `lib/bot.ts` replies. Add credentials to `.env.local` and the same code talks to real WhatsApp. See [create-whatsapp-app](./packages/create-whatsapp-app).

**Rather have an AI do it?** Give Claude or ChatGPT this address as a custom connector. Nothing to install, no Meta account needed:

```text
https://meta-cloud-api.site/mcp
```

Say what you want to send. It designs the template or Flow and gives you a preview and the code. To let it submit and send from your own account too, install it where you code:

```bash
claude plugin marketplace add froggy1014/meta-cloud-api
claude plugin install whatsapp@meta-cloud-api
```

[Add to VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522whatsapp%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522meta-cloud-api-mcp%25402%2522%255D%257D), [add to Cursor](https://meta-cloud-api.site/getting-started/ai-agents/#install-to-submit-and-send), or run `npx -y meta-cloud-api-mcp@2` in any MCP client. See [Build with an AI agent](https://meta-cloud-api.site/getting-started/ai-agents).

**Existing project?**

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

## Why meta-cloud-api?

> **Meta's own WhatsApp Node.js SDK has been [archived since June 2023](https://github.com/WhatsApp/WhatsApp-Nodejs-SDK)** — no fixes, no updates, no OpenAPI v23 support. meta-cloud-api is a maintained, type-safe alternative built on the same official Cloud API.

| | meta-cloud-api | Official SDK | WhatsApp Web libraries (whatsapp-web.js, Baileys) |
|---|---|---|---|
| API basis | Official Cloud API | Official Cloud API | Reverse-engineered WhatsApp Web |
| Account ban risk | None | None | Yes — violates WhatsApp ToS |
| Maintenance | Active (tracks OpenAPI v23) | **Archived since 2023** | Varies |
| TypeScript | Strict, full request/response types | Partial | Varies |
| API coverage | 22 modules (Messages, Flows, Calling, Payments, and more) | Messaging-focused | Personal-account features |
| Webhooks | One handler for any server: web `Request` or Node's `(req, res)` | Manual | Custom event system |

If you're building on the official Cloud API and don't want to bet on an unmaintained SDK, this is what the archived one would look like if Meta had kept shipping it.

Other maintained TypeScript clients for the same official API:

| | meta-cloud-api | [@great-detail/whatsapp](https://www.npmjs.com/package/@great-detail/whatsapp) | [@kapso/whatsapp-cloud-api](https://www.npmjs.com/package/@kapso/whatsapp-cloud-api) | [whatsapp-api-js](https://www.npmjs.com/package/whatsapp-api-js) |
|---|---|---|---|---|
| Messages, media, signed webhooks | Yes | Yes | Yes | Yes |
| Template management | Yes | Yes | Yes | No |
| Flows: create, publish, encrypted endpoint | Yes | No | Yes | No |
| Calling | Yes | No | Yes | Yes |
| Groups, QR codes, blocked users | Yes | No | No | Yes |
| Marketing Messages API | Yes | No | No | No |
| Payments in India, commerce settings | Yes | No | No | No |
| Thread control, contact book | Yes | No | No | No |
| Webhook deduplication | Yes | No | No | No |
| Hosted inbox and phone numbers | No | No | With a Kapso account | No |
| Webhook server support | Any that takes a web `Request` or Node's `(req, res)` | Bring your own adapter | Bring your own adapter | 11 targets |
| Runtime dependencies | None | ky, openapi-fetch | zod | None |
| Minimum Node.js | 22 | 22 | 20.19 | 22.13 |

Read from the published npm packages on 31 December 2026 (4.0.0, 9.2.0, 0.4.0 and 6.4.1). "No" means the package has no method for it. @great-detail/whatsapp also exports an experimental client generated from Meta's OpenAPI file, which is not counted here. Found a mistake? [Open an issue](https://github.com/froggy1014/meta-cloud-api/issues).

**Coming from the `whatsapp` package?** The [migration guide](https://meta-cloud-api.site/getting-started/migrate-from-whatsapp-nodejs-sdk) maps every API of the archived SDK (config, messages, templates, webhooks, errors) to meta-cloud-api, with a checklist.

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

Bring your own server. The handler takes a web `Request` and returns a `Response`; `toNodeHandler` turns it into Node's `(req, res)`:

| Server | Mount | Guide |
|---|---|---|
| Next.js App Router | `export const { GET, POST } = whatsapp` | [Next.js App Router](https://meta-cloud-api.site/guides/nextjs-app/) |
| Next.js Pages Router | `export default toNodeHandler(whatsapp.webhook)` | [Next.js Pages Router](https://meta-cloud-api.site/guides/nextjs-pages/) |
| Express | `app.all('/webhook', toNodeHandler(whatsapp.webhook))` | [Express](https://meta-cloud-api.site/guides/express/) |
| NestJS | `app.use('/webhook', toNodeHandler(whatsapp.webhook))` | [NestJS](https://meta-cloud-api.site/guides/nestjs/) |
| Fastify | `toNodeHandler(whatsapp.webhook)` on `request.raw` and `reply.raw` | [Fastify](https://meta-cloud-api.site/guides/fastify/) |
| Hono | `app.all('/webhook', (c) => whatsapp.webhook(c.req.raw))` | [Hono](https://meta-cloud-api.site/guides/hono/) |
| Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Nitro, Elysia, Koa, AWS Lambda, `node:http` | One or two lines | [Bring your own server](https://meta-cloud-api.site/guides/any-framework/) |

Version 4 removed `expressWebhookHandler` and the other per-framework handlers. [Moving over](https://meta-cloud-api.site/guides/any-framework/#coming-from-the-per-framework-handlers) changes only the route.

All 30+ webhook field types are supported — messages, statuses, templates, flows, groups, calls, and more. See the [Webhooks documentation](https://meta-cloud-api.site/) for the full list of handlers.

## Requirements

- **Node.js** 22+, **Bun**, **Deno**, **Cloudflare Workers** or **Vercel Edge** — no runtime dependencies, no `node:*` imports ([runtime guide](https://meta-cloud-api.site/guides/runtimes))
- **TypeScript** 4.5+ (for TypeScript projects)

## Resources

- **[Documentation](https://meta-cloud-api.site/)** — Guides, API reference, and examples
- **[Getting Started](https://meta-cloud-api.site/getting-started/installation)** — Setup in 5 minutes
- **[API Reference](https://meta-cloud-api.site/api/messages)** — Every endpoint documented
- **[Examples](./examples/)** — Express, Next.js App Router, Pages Router

## Examples

| Example | Description |
|---|---|
| [whatsapp-inbox](./examples/whatsapp-inbox/) | Shared inbox with a bot that hands over to people. Runs without keys, on Vercel or with `docker compose up`. [Demo](https://whatsapp-inbox-demo.vercel.app) |
| [express-simple](./examples/express-simple/) | Basic Express.js integration |
| [express-production](./examples/express-production/) | Production-ready with conversation flows, DB, and queues |
| [nextjs-app-router](./examples/nextjs-app-router-example/) | Next.js App Router integration |
| [nextjs-pages-router](./examples/nextjs-page-router-example/) | Next.js Pages Router integration |

## Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

## License

MIT License - see the [LICENSE](LICENSE) file for details.
