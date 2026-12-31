<!-- languages -->
<p align="center"><a href="../../README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português (Brasil)</a> · <a href="README.id.md">Bahasa Indonesia</a> · <a href="README.hi.md">हिन्दी</a> · <a href="README.ar.md">العربية</a> · <a href="README.tr.md">Türkçe</a> · <strong>Deutsch</strong> · <a href="README.fr.md">Français</a></p>

> Dies ist eine Übersetzung der [englischen README](../../README.md), die aktueller sein kann. Fehler gefunden? Schick einen Pull Request.
<!-- /languages -->

<div align="center">
  <img src="../../public/README.svg" alt="meta-cloud-api" width="120">
  <h1>meta-cloud-api</h1>
  <p><strong>Das aktiv gepflegte TypeScript SDK für die offizielle WhatsApp Cloud API.</strong></p>
  <p>Meta hat 2023 <a href="https://github.com/WhatsApp/WhatsApp-Nodejs-SDK">das eigene Node.js SDK archiviert</a>. Dieses hier wird weiterentwickelt.</p>

  [![npm version](https://img.shields.io/npm/v/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![npm downloads](https://img.shields.io/npm/dm/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/froggy1014/meta-cloud-api/blob/main/LICENSE)
  [![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

  <p><a href="https://meta-cloud-api.site/">Dokumentation</a> · <a href="https://playground.meta-cloud-api.site/">Playground</a> · <a href="https://meta-cloud-api.site/getting-started/installation">Erste Schritte</a></p>

  <a href="https://meta-cloud-api.site/film/launch.mp4"><img src="../../public/readme-film.avif" width="800" alt="Ein 26-sekündiger Film ohne Sprache. Ein Kunde tippt in einem WhatsApp-Chat auf Confirm, eine getippte Codezeile wird ausgeführt und die Antwort kommt an. Dasselbe passiert bei einem Paket, einem Blumenladen und einer Arztpraxis, dann erscheint der Installationsbefehl."></a>

</div>

## Schnellstart

**Neues Projekt?** Erzeuge in 30 Sekunden das Gerüst einer funktionierenden WhatsApp-App. Zum Start brauchst du kein Meta-Konto:

```bash
npm create whatsapp-app@latest my-bot
cd my-bot && npm run dev
```

Die App startet im Mock-Modus: Du spielst im Browser den Kunden, deine Nachricht läuft als echter webhook-Payload durch das SDK, und `lib/bot.ts` antwortet. Trage deine Zugangsdaten in `.env.local` ein, und derselbe Code spricht mit dem echten WhatsApp. Siehe [create-whatsapp-app](../../packages/create-whatsapp-app).

**Lieber von einer KI erledigen lassen?** Gib Claude oder ChatGPT diese Adresse als Custom Connector. Du musst nichts installieren und brauchst kein Meta-Konto:

```text
https://meta-cloud-api.site/mcp
```

Sag, was du senden möchtest. Die KI entwirft das Template oder den Flow und liefert dir eine Vorschau und den Code. Soll sie auch von deinem eigenen Konto aus einreichen und senden, installiere den Server dort, wo du programmierst:

```bash
claude plugin marketplace add froggy1014/meta-cloud-api
claude plugin install whatsapp@meta-cloud-api
```

[Zu VS Code hinzufügen](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522whatsapp%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522meta-cloud-api-mcp%25403%2522%255D%257D), [zu Cursor hinzufügen](https://meta-cloud-api.site/getting-started/ai-agents/#install-to-submit-and-send) oder `npx -y meta-cloud-api-mcp@3` in einem beliebigen MCP-Client ausführen. Siehe [Mit einem KI-Agenten entwickeln](https://meta-cloud-api.site/getting-started/ai-agents).

**Bestehendes Projekt?**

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

## Warum meta-cloud-api?

> **Metas eigenes WhatsApp Node.js SDK ist [seit Juni 2023 archiviert](https://github.com/WhatsApp/WhatsApp-Nodejs-SDK)** — keine Fehlerbehebungen, keine Updates, keine Unterstützung für OpenAPI v23. meta-cloud-api ist eine gepflegte, typsichere Alternative, die auf derselben offiziellen Cloud API aufbaut.

| | meta-cloud-api | Offizielles SDK | WhatsApp-Web-Bibliotheken (whatsapp-web.js, Baileys) |
|---|---|---|---|
| API-Grundlage | Offizielle Cloud API | Offizielle Cloud API | Per Reverse Engineering nachgebautes WhatsApp Web |
| Risiko einer Kontosperre | Keines | Keines | Ja — verstößt gegen die Nutzungsbedingungen von WhatsApp |
| Wartung | Aktiv (folgt OpenAPI v23) | **Seit 2023 archiviert** | Unterschiedlich |
| TypeScript | Strict, vollständige Request-/Response-Typen | Teilweise | Unterschiedlich |
| API-Abdeckung | 22 Module (Messages, Flows, Calling, Payments und mehr) | Auf Messaging ausgerichtet | Funktionen für persönliche Konten |
| Webhooks | Ein Handler für jeden Server: Web-`Request` oder Nodes `(req, res)` | Manuell | Eigenes Event-System |

Wenn du auf der offiziellen Cloud API aufbaust und nicht auf ein ungepflegtes SDK setzen willst: So sähe das archivierte SDK aus, hätte Meta es weiter ausgeliefert.

Weitere gepflegte TypeScript-Clients für dieselbe offizielle API:

| | meta-cloud-api | [@great-detail/whatsapp](https://www.npmjs.com/package/@great-detail/whatsapp) | [@kapso/whatsapp-cloud-api](https://www.npmjs.com/package/@kapso/whatsapp-cloud-api) | [whatsapp-api-js](https://www.npmjs.com/package/whatsapp-api-js) |
|---|---|---|---|---|
| Nachrichten, Medien, signierte webhooks | Ja | Ja | Ja | Ja |
| Template-Verwaltung | Ja | Ja | Ja | Nein |
| Flows: erstellen, veröffentlichen, verschlüsselter Endpoint | Ja | Nein | Ja | Nein |
| Calling | Ja | Nein | Ja | Ja |
| Gruppen, QR-Codes, blockierte Nutzer | Ja | Nein | Nein | Ja |
| Marketing Messages API | Ja | Nein | Nein | Nein |
| Payments in Indien, Commerce-Einstellungen | Ja | Nein | Nein | Nein |
| Thread Control, Kontaktbuch | Ja | Nein | Nein | Nein |
| Webhook-Deduplizierung | Ja | Nein | Nein | Nein |
| Gehostete Inbox und Telefonnummern | Nein | Nein | Mit einem Kapso-Konto | Nein |
| Unterstützte webhook-Server | Jeder, der einen Web-`Request` oder Nodes `(req, res)` annimmt | Eigenen Adapter mitbringen | Eigenen Adapter mitbringen | 11 Zielplattformen |
| Runtime-Abhängigkeiten | Keine | ky, openapi-fetch | zod | Keine |
| Minimale Node.js-Version | 22 | 22 | 20.19 | 22.13 |

Stand der veröffentlichten npm-Pakete am 31. Dezember 2026 (4.0.0, 9.2.0, 0.4.0 und 6.4.1). „Nein“ bedeutet, dass das Paket dafür keine Methode hat. @great-detail/whatsapp exportiert außerdem einen experimentellen Client, der aus der OpenAPI-Datei von Meta generiert wird und hier nicht mitgezählt ist. Einen Fehler gefunden? [Erstelle ein Issue](https://github.com/froggy1014/meta-cloud-api/issues).

**Du kommst vom Paket `whatsapp`?** Der [Migrationsleitfaden](https://meta-cloud-api.site/getting-started/migrate-from-whatsapp-nodejs-sdk) ordnet jede API des archivierten SDK (Konfiguration, Nachrichten, Templates, webhooks, Fehler) ihrem Gegenstück in meta-cloud-api zu, mit Checkliste.

## API-Abdeckung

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

Bring deinen eigenen Server mit. Der Handler nimmt einen Web-`Request` entgegen und gibt eine `Response` zurück; `toNodeHandler` macht daraus Nodes `(req, res)`:

| Server | Einbinden | Anleitung |
|---|---|---|
| Next.js App Router | `export const { GET, POST } = whatsapp` | [Next.js App Router](https://meta-cloud-api.site/guides/nextjs-app/) |
| Next.js Pages Router | `export default toNodeHandler(whatsapp.webhook)` | [Next.js Pages Router](https://meta-cloud-api.site/guides/nextjs-pages/) |
| Express | `app.all('/webhook', toNodeHandler(whatsapp.webhook))` | [Express](https://meta-cloud-api.site/guides/express/) |
| NestJS | `app.use('/webhook', toNodeHandler(whatsapp.webhook))` | [NestJS](https://meta-cloud-api.site/guides/nestjs/) |
| Fastify | `toNodeHandler(whatsapp.webhook)` auf `request.raw` und `reply.raw` | [Fastify](https://meta-cloud-api.site/guides/fastify/) |
| Hono | `app.all('/webhook', (c) => whatsapp.webhook(c.req.raw))` | [Hono](https://meta-cloud-api.site/guides/hono/) |
| Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Nitro, Elysia, Koa, AWS Lambda, `node:http` | Eine oder zwei Zeilen | [Eigenen Server verwenden](https://meta-cloud-api.site/guides/any-framework/) |

Version 4 hat `expressWebhookHandler` und die anderen Framework-spezifischen Handler entfernt. Beim [Umstieg](https://meta-cloud-api.site/guides/any-framework/#coming-from-the-per-framework-handlers) ändert sich nur die Route.

Alle über 30 webhook-Feldtypen werden unterstützt — Nachrichten, Statusmeldungen, Templates, Flows, Gruppen, Anrufe und mehr. Die vollständige Liste der Handler findest du in der [Webhooks-Dokumentation](https://meta-cloud-api.site/).

## Voraussetzungen

- **Node.js** 22+, **Bun**, **Deno**, **Cloudflare Workers** oder **Vercel Edge** — keine Runtime-Abhängigkeiten, keine `node:*`-Imports ([Runtime-Anleitung](https://meta-cloud-api.site/guides/runtimes))
- **TypeScript** 4.5+ (für TypeScript-Projekte)

## Ressourcen

- **[Dokumentation](https://meta-cloud-api.site/)** — Anleitungen, API-Referenz und Beispiele
- **[Erste Schritte](https://meta-cloud-api.site/getting-started/installation)** — Einrichtung in 5 Minuten
- **[API-Referenz](https://meta-cloud-api.site/api/messages)** — Jeder Endpoint dokumentiert
- **[Beispiele](../../examples/)** — Express, Next.js App Router, Pages Router

## Beispiele

| Beispiel | Beschreibung |
|---|---|
| [whatsapp-inbox](../../examples/whatsapp-inbox/) | Gemeinsame Inbox mit einem Bot, der an Menschen übergibt. Läuft ohne Schlüssel, auf Vercel oder mit `docker compose up`. [Demo](https://whatsapp-inbox-demo.vercel.app) |
| [express-simple](../../examples/express-simple/) | Einfache Express.js-Integration |
| [express-production](../../examples/express-production/) | Produktionsreif mit Gesprächsabläufen, DB und Queues |
| [nextjs-app-router](../../examples/nextjs-app-router-example/) | Integration mit Next.js App Router |
| [nextjs-pages-router](../../examples/nextjs-page-router-example/) | Integration mit Next.js Pages Router |

## Mitwirken

Beiträge sind willkommen! Details findest du in unserem [Leitfaden für Mitwirkende](../../CONTRIBUTING.md).

## Lizenz

MIT-Lizenz - Details findest du in der Datei [LICENSE](../../LICENSE).
