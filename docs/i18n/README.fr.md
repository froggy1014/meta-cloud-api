<!-- languages -->
<p align="center"><a href="../../README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português (Brasil)</a> · <a href="README.id.md">Bahasa Indonesia</a> · <a href="README.hi.md">हिन्दी</a> · <a href="README.ar.md">العربية</a> · <a href="README.tr.md">Türkçe</a> · <a href="README.de.md">Deutsch</a> · <strong>Français</strong></p>

> Ceci est une traduction du [README anglais](../../README.md), qui peut être plus à jour. Une erreur ? Envoyez une pull request.
<!-- /languages -->

<div align="center">
  <img src="../../public/README.svg" alt="meta-cloud-api" width="120">
  <h1>meta-cloud-api</h1>
  <p><strong>Le SDK TypeScript activement maintenu pour l'API officielle WhatsApp Cloud API.</strong></p>
  <p>Meta <a href="https://github.com/WhatsApp/WhatsApp-Nodejs-SDK">a archivé son propre SDK Node.js</a> en 2023. Celui-ci a continué.</p>

  [![npm version](https://img.shields.io/npm/v/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![npm downloads](https://img.shields.io/npm/dm/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/froggy1014/meta-cloud-api/blob/main/LICENSE)
  [![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

  <p><a href="https://meta-cloud-api.site/">Documentation</a> · <a href="https://playground.meta-cloud-api.site/">Playground</a> · <a href="https://meta-cloud-api.site/getting-started/installation">Bien démarrer</a></p>

  <a href="https://meta-cloud-api.site/film/launch.mp4"><img src="../../public/readme-film.avif" width="800" alt="Un film de 26 secondes sans paroles. Un client appuie sur Confirm dans une discussion WhatsApp, une ligne de code saisie s'exécute et la réponse arrive. La même chose se produit pour un colis, un fleuriste et une clinique, puis la commande d'installation apparaît."></a>

</div>

## Démarrage rapide

**Nouveau projet ?** Générez une application WhatsApp fonctionnelle en 30 secondes. Aucun compte Meta n'est nécessaire pour commencer :

```bash
npm create whatsapp-app@latest my-bot
cd my-bot && npm run dev
```

Elle s'ouvre en mode mock : vous jouez le client dans le navigateur, votre message traverse le SDK sous la forme d'un véritable payload de webhook, et `lib/bot.ts` répond. Ajoutez vos identifiants dans `.env.local` et le même code communique avec le vrai WhatsApp. Voir [create-whatsapp-app](../../packages/create-whatsapp-app).

**Vous préférez confier cela à une IA ?** Donnez à Claude ou ChatGPT cette adresse comme connecteur personnalisé. Rien à installer, aucun compte Meta nécessaire :

```text
https://meta-cloud-api.site/mcp
```

Dites ce que vous voulez envoyer. L'IA conçoit le template ou le Flow et vous fournit un aperçu et le code. Pour qu'elle puisse aussi soumettre et envoyer depuis votre propre compte, installez le serveur là où vous codez :

```bash
claude plugin marketplace add froggy1014/meta-cloud-api
claude plugin install whatsapp@meta-cloud-api
```

[Ajoutez-le à VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522whatsapp%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522meta-cloud-api-mcp%25402%2522%255D%257D), [ajoutez-le à Cursor](https://meta-cloud-api.site/getting-started/ai-agents/#install-to-submit-and-send), ou exécutez `npx -y meta-cloud-api-mcp@2` dans n'importe quel client MCP. Voir [Développer avec un agent IA](https://meta-cloud-api.site/getting-started/ai-agents).

**Projet existant ?**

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

## Pourquoi meta-cloud-api ?

> **Le SDK WhatsApp Node.js de Meta est [archivé depuis juin 2023](https://github.com/WhatsApp/WhatsApp-Nodejs-SDK)** — plus de correctifs, plus de mises à jour, pas de prise en charge d'OpenAPI v23. meta-cloud-api est une alternative maintenue et typée, construite sur la même Cloud API officielle.

| | meta-cloud-api | SDK officiel | Bibliothèques WhatsApp Web (whatsapp-web.js, Baileys) |
|---|---|---|---|
| API sous-jacente | Cloud API officielle | Cloud API officielle | WhatsApp Web obtenu par rétro-ingénierie |
| Risque de bannissement du compte | Aucun | Aucun | Oui — enfreint les conditions d'utilisation de WhatsApp |
| Maintenance | Active (suit OpenAPI v23) | **Archivé depuis 2023** | Variable |
| TypeScript | Mode strict, types complets pour les requêtes et les réponses | Partiel | Variable |
| Couverture de l'API | 22 modules (Messages, Flows, Calling, Payments et plus) | Centrée sur la messagerie | Fonctionnalités de compte personnel |
| Webhooks | Un seul handler pour tout serveur : `Request` web ou `(req, res)` de Node | Manuel | Système d'événements propre |

Si vous développez sur la Cloud API officielle et ne voulez pas miser sur un SDK à l'abandon, voici à quoi ressemblerait le SDK archivé si Meta avait continué à le publier.

Autres clients TypeScript maintenus pour la même API officielle :

| | meta-cloud-api | [@great-detail/whatsapp](https://www.npmjs.com/package/@great-detail/whatsapp) | [@kapso/whatsapp-cloud-api](https://www.npmjs.com/package/@kapso/whatsapp-cloud-api) | [whatsapp-api-js](https://www.npmjs.com/package/whatsapp-api-js) |
|---|---|---|---|---|
| Messages, médias, webhooks signés | Oui | Oui | Oui | Oui |
| Gestion des templates | Oui | Oui | Oui | Non |
| Flows : création, publication, endpoint chiffré | Oui | Non | Oui | Non |
| Calling | Oui | Non | Oui | Oui |
| Groupes, codes QR, utilisateurs bloqués | Oui | Non | Non | Oui |
| Marketing Messages API | Oui | Non | Non | Non |
| Paiements en Inde, paramètres de commerce | Oui | Non | Non | Non |
| Contrôle des fils de discussion, carnet de contacts | Oui | Non | Non | Non |
| Déduplication des webhooks | Oui | Non | Non | Non |
| Boîte de réception et numéros de téléphone hébergés | Non | Non | Avec un compte Kapso | Non |
| Serveurs webhook pris en charge | Tout serveur qui accepte un `Request` web ou le `(req, res)` de Node | Adaptateur à fournir vous-même | Adaptateur à fournir vous-même | 11 cibles |
| Dépendances à l'exécution | Aucune | ky, openapi-fetch | zod | Aucune |
| Version minimale de Node.js | 22 | 22 | 20.19 | 22.13 |

Relevé dans les paquets npm publiés au 31 décembre 2026 (4.0.0, 9.2.0, 0.4.0 et 6.4.1). « Non » signifie que le paquet ne propose aucune méthode pour cela. @great-detail/whatsapp exporte aussi un client expérimental généré à partir du fichier OpenAPI de Meta, qui n'est pas pris en compte ici. Vous avez trouvé une erreur ? [Ouvrez une issue](https://github.com/froggy1014/meta-cloud-api/issues).

**Vous venez du paquet `whatsapp` ?** Le [guide de migration](https://meta-cloud-api.site/getting-started/migrate-from-whatsapp-nodejs-sdk) fait correspondre chaque API du SDK archivé (configuration, messages, templates, webhooks, erreurs) avec meta-cloud-api, avec une liste de contrôle.

## Couverture de l'API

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

Utilisez votre propre serveur. Le handler prend un `Request` web et renvoie une `Response` ; `toNodeHandler` le convertit au format `(req, res)` de Node :

| Serveur | Montage | Guide |
|---|---|---|
| Next.js App Router | `export const { GET, POST } = whatsapp` | [Next.js App Router](https://meta-cloud-api.site/guides/nextjs-app/) |
| Next.js Pages Router | `export default toNodeHandler(whatsapp.webhook)` | [Next.js Pages Router](https://meta-cloud-api.site/guides/nextjs-pages/) |
| Express | `app.all('/webhook', toNodeHandler(whatsapp.webhook))` | [Express](https://meta-cloud-api.site/guides/express/) |
| NestJS | `app.use('/webhook', toNodeHandler(whatsapp.webhook))` | [NestJS](https://meta-cloud-api.site/guides/nestjs/) |
| Fastify | `toNodeHandler(whatsapp.webhook)` sur `request.raw` et `reply.raw` | [Fastify](https://meta-cloud-api.site/guides/fastify/) |
| Hono | `app.all('/webhook', (c) => whatsapp.webhook(c.req.raw))` | [Hono](https://meta-cloud-api.site/guides/hono/) |
| Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Nitro, Elysia, Koa, AWS Lambda, `node:http` | Une ou deux lignes | [Utilisez votre propre serveur](https://meta-cloud-api.site/guides/any-framework/) |

La version 4 a supprimé `expressWebhookHandler` et les autres handlers propres à un framework. [La migration](https://meta-cloud-api.site/guides/any-framework/#coming-from-the-per-framework-handlers) ne change que la route.

Les plus de 30 types de champs webhook sont tous pris en charge — messages, statuts, templates, flows, groupes, appels et plus. Consultez la [documentation des webhooks](https://meta-cloud-api.site/) pour la liste complète des handlers.

## Prérequis

- **Node.js** 22+, **Bun**, **Deno**, **Cloudflare Workers** ou **Vercel Edge** — aucune dépendance à l'exécution, aucun import `node:*` ([guide des runtimes](https://meta-cloud-api.site/guides/runtimes))
- **TypeScript** 4.5+ (pour les projets TypeScript)

## Ressources

- **[Documentation](https://meta-cloud-api.site/)** — Guides, référence de l'API et exemples
- **[Bien démarrer](https://meta-cloud-api.site/getting-started/installation)** — Configuration en 5 minutes
- **[Référence de l'API](https://meta-cloud-api.site/api/messages)** — Chaque endpoint documenté
- **[Exemples](../../examples/)** — Express, Next.js App Router, Pages Router

## Exemples

| Exemple | Description |
|---|---|
| [whatsapp-inbox](../../examples/whatsapp-inbox/) | Boîte de réception partagée avec un bot qui passe la main à des humains. Fonctionne sans clés, sur Vercel ou avec `docker compose up`. [Démo](https://whatsapp-inbox-demo.vercel.app) |
| [express-simple](../../examples/express-simple/) | Intégration Express.js de base |
| [express-production](../../examples/express-production/) | Prêt pour la production, avec parcours de conversation, base de données et files d'attente |
| [nextjs-app-router](../../examples/nextjs-app-router-example/) | Intégration avec Next.js App Router |
| [nextjs-pages-router](../../examples/nextjs-page-router-example/) | Intégration avec Next.js Pages Router |

## Contribuer

Les contributions sont les bienvenues ! Consultez notre [guide de contribution](../../CONTRIBUTING.md) pour en savoir plus.

## Licence

Licence MIT - voir le fichier [LICENSE](../../LICENSE) pour les détails.
