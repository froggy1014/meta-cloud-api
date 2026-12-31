<!-- languages -->
<p align="center"><a href="../../README.md">English</a> · <strong>Español</strong> · <a href="README.pt-BR.md">Português (Brasil)</a> · <a href="README.id.md">Bahasa Indonesia</a> · <a href="README.hi.md">हिन्दी</a> · <a href="README.ar.md">العربية</a> · <a href="README.tr.md">Türkçe</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a></p>

> Esta es una traducción del [README en inglés](../../README.md), que puede estar más al día. ¿Encontraste un error? Envía un pull request.
<!-- /languages -->

<div align="center">
  <img src="../../public/README.svg" alt="meta-cloud-api" width="120">
  <h1>meta-cloud-api</h1>
  <p><strong>El SDK de TypeScript con mantenimiento activo para la WhatsApp Cloud API oficial.</strong></p>
  <p>Meta <a href="https://github.com/WhatsApp/WhatsApp-Nodejs-SDK">archivó su propio SDK de Node.js</a> en 2023. Este siguió adelante.</p>

  [![npm version](https://img.shields.io/npm/v/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![npm downloads](https://img.shields.io/npm/dm/meta-cloud-api.svg)](https://www.npmjs.com/package/meta-cloud-api)
  [![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/froggy1014/meta-cloud-api/blob/main/LICENSE)
  [![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue.svg)](https://www.typescriptlang.org/)

  <p><a href="https://meta-cloud-api.site/">Documentación</a> · <a href="https://playground.meta-cloud-api.site/">Playground</a> · <a href="https://meta-cloud-api.site/es/getting-started/installation">Primeros pasos</a></p>

  <a href="https://meta-cloud-api.site/film/launch.mp4"><img src="../../public/readme-film.avif" width="800" alt="Un video de 26 segundos sin voz. Un cliente toca Confirmar en un chat de WhatsApp, se ejecuta una línea de código escrita y llega la respuesta. Lo mismo ocurre con un paquete, una florería y una clínica, y luego aparece el comando de instalación."></a>

</div>

## Inicio rápido

**¿Proyecto nuevo?** Genera una app de WhatsApp funcional en 30 segundos. No necesitas una cuenta de Meta para empezar:

```bash
npm create whatsapp-app@latest my-bot
cd my-bot && npm run dev
```

Se abre en modo simulado (mock): tú haces de cliente en el navegador, tu mensaje pasa por el SDK como un payload de webhook real y `lib/bot.ts` responde. Agrega las credenciales a `.env.local` y el mismo código habla con WhatsApp real. Consulta [create-whatsapp-app](../../packages/create-whatsapp-app).

**¿Prefieres que lo haga una IA?** Dale a Claude o ChatGPT esta dirección como conector personalizado. No hay nada que instalar ni necesitas una cuenta de Meta:

```text
https://meta-cloud-api.site/mcp
```

Di lo que quieres enviar. Diseña la plantilla o el Flow y te entrega una vista previa y el código. Para que además pueda enviarlo a revisión y mandar mensajes desde tu propia cuenta, instálalo donde programas:

```bash
claude plugin marketplace add froggy1014/meta-cloud-api
claude plugin install whatsapp@meta-cloud-api
```

[Agregar a VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522whatsapp%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522meta-cloud-api-mcp%25403%2522%255D%257D), [agregar a Cursor](https://meta-cloud-api.site/es/getting-started/ai-agents/#instálalo-para-enviar-a-revisión-y-mandar-mensajes), o ejecuta `npx -y meta-cloud-api-mcp@3` en cualquier cliente MCP. Consulta [Crea con un agente de IA](https://meta-cloud-api.site/es/getting-started/ai-agents).

**¿Proyecto existente?**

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

## ¿Por qué meta-cloud-api?

> **El propio SDK de WhatsApp para Node.js de Meta está [archivado desde junio de 2023](https://github.com/WhatsApp/WhatsApp-Nodejs-SDK)**: sin correcciones, sin actualizaciones y sin soporte para OpenAPI v23. meta-cloud-api es una alternativa mantenida y con tipado seguro, construida sobre la misma Cloud API oficial.

| | meta-cloud-api | SDK oficial | Librerías de WhatsApp Web (whatsapp-web.js, Baileys) |
|---|---|---|---|
| Base de la API | Cloud API oficial | Cloud API oficial | WhatsApp Web mediante ingeniería inversa |
| Riesgo de bloqueo de la cuenta | Ninguno | Ninguno | Sí: viola los Términos de servicio de WhatsApp |
| Mantenimiento | Activo (sigue OpenAPI v23) | **Archivado desde 2023** | Varía |
| TypeScript | Estricto, tipos completos de solicitud y respuesta | Parcial | Varía |
| Cobertura de la API | 22 módulos (Messages, Flows, Calling, Payments y más) | Centrado en mensajería | Funciones de cuentas personales |
| Webhooks | Un handler para cualquier servidor: `Request` web o `(req, res)` de Node | Manual | Sistema de eventos propio |

Si desarrollas sobre la Cloud API oficial y no quieres apostar por un SDK sin mantenimiento, así se vería el archivado si Meta hubiera seguido publicándolo.

Otros clientes de TypeScript mantenidos para la misma API oficial:

| | meta-cloud-api | [@great-detail/whatsapp](https://www.npmjs.com/package/@great-detail/whatsapp) | [@kapso/whatsapp-cloud-api](https://www.npmjs.com/package/@kapso/whatsapp-cloud-api) | [whatsapp-api-js](https://www.npmjs.com/package/whatsapp-api-js) |
|---|---|---|---|---|
| Mensajes, multimedia, webhooks firmados | Sí | Sí | Sí | Sí |
| Gestión de plantillas | Sí | Sí | Sí | No |
| Flows: crear, publicar, endpoint cifrado | Sí | No | Sí | No |
| Llamadas | Sí | No | Sí | Sí |
| Grupos, códigos QR, usuarios bloqueados | Sí | No | No | Sí |
| Marketing Messages API | Sí | No | No | No |
| Pagos en India, configuración de comercio | Sí | No | No | No |
| Control de hilos, libreta de contactos | Sí | No | No | No |
| Deduplicación de webhooks | Sí | No | No | No |
| Bandeja de entrada y números de teléfono alojados | No | No | Con una cuenta de Kapso | No |
| Servidores de webhook admitidos | Cualquiera que reciba un `Request` web o el `(req, res)` de Node | El adaptador lo pones tú | El adaptador lo pones tú | 11 destinos |
| Dependencias en tiempo de ejecución | Ninguna | ky, openapi-fetch | zod | Ninguna |
| Node.js mínimo | 22 | 22 | 20.19 | 22.13 |

Datos tomados de los paquetes publicados en npm el 31 de diciembre de 2026 (4.0.0, 9.2.0, 0.4.0 y 6.4.1). "No" significa que el paquete no tiene ningún método para eso. @great-detail/whatsapp también exporta un cliente experimental generado a partir del archivo OpenAPI de Meta, que no se cuenta aquí. ¿Encontraste un error? [Abre un issue](https://github.com/froggy1014/meta-cloud-api/issues).

**¿Vienes del paquete `whatsapp`?** La [guía de migración](https://meta-cloud-api.site/es/getting-started/migrate-from-whatsapp-nodejs-sdk) relaciona cada API del SDK archivado (configuración, mensajes, plantillas, webhooks, errores) con meta-cloud-api, e incluye una lista de verificación.

## Cobertura de la API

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

Usa tu propio servidor. El handler recibe un `Request` web y devuelve un `Response`; `toNodeHandler` lo convierte en el `(req, res)` de Node:

| Servidor | Montaje | Guía |
|---|---|---|
| Next.js App Router | `export const { GET, POST } = whatsapp` | [Next.js App Router](https://meta-cloud-api.site/es/guides/nextjs-app/) |
| Next.js Pages Router | `export default toNodeHandler(whatsapp.webhook)` | [Next.js Pages Router](https://meta-cloud-api.site/es/guides/nextjs-pages/) |
| Express | `app.all('/webhook', toNodeHandler(whatsapp.webhook))` | [Express](https://meta-cloud-api.site/es/guides/express/) |
| NestJS | `app.use('/webhook', toNodeHandler(whatsapp.webhook))` | [NestJS](https://meta-cloud-api.site/es/guides/nestjs/) |
| Fastify | `toNodeHandler(whatsapp.webhook)` sobre `request.raw` y `reply.raw` | [Fastify](https://meta-cloud-api.site/es/guides/fastify/) |
| Hono | `app.all('/webhook', (c) => whatsapp.webhook(c.req.raw))` | [Hono](https://meta-cloud-api.site/es/guides/hono/) |
| Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Nitro, Elysia, Koa, AWS Lambda, `node:http` | Una o dos líneas | [Usa tu propio servidor](https://meta-cloud-api.site/es/guides/any-framework/) |

La versión 4 eliminó `expressWebhookHandler` y los demás handlers por framework. [Migrar](https://meta-cloud-api.site/es/guides/any-framework/#si-vienes-de-los-handlers-por-framework) solo cambia la ruta.

Se admiten los más de 30 tipos de campos de webhook: mensajes, estados, plantillas, Flows, grupos, llamadas y más. Consulta la [documentación de webhooks](https://meta-cloud-api.site/) para ver la lista completa de handlers.

## Requisitos

- **Node.js** 22+, **Bun**, **Deno**, **Cloudflare Workers** o **Vercel Edge**: sin dependencias en tiempo de ejecución ni imports de `node:*` ([guía de runtimes](https://meta-cloud-api.site/es/guides/runtimes))
- **TypeScript** 4.5+ (para proyectos con TypeScript)

## Recursos

- **[Documentación](https://meta-cloud-api.site/)**: guías, referencia de la API y ejemplos
- **[Primeros pasos](https://meta-cloud-api.site/es/getting-started/installation)**: configuración en 5 minutos
- **[Referencia de la API](https://meta-cloud-api.site/es/api/messages)**: todos los endpoints documentados
- **[Ejemplos](../../examples/)**: Express, Next.js App Router, Pages Router

## Ejemplos

| Ejemplo | Descripción |
|---|---|
| [whatsapp-inbox](../../examples/whatsapp-inbox/) | Bandeja de entrada compartida con un bot que transfiere la conversación a personas. Funciona sin claves, en Vercel o con `docker compose up`. [Demo](https://whatsapp-inbox-demo.vercel.app) |
| [express-simple](../../examples/express-simple/) | Integración básica con Express.js |
| [express-production](../../examples/express-production/) | Lista para producción, con flujos de conversación, base de datos y colas |
| [nextjs-app-router](../../examples/nextjs-app-router-example/) | Integración con Next.js App Router |
| [nextjs-pages-router](../../examples/nextjs-page-router-example/) | Integración con Next.js Pages Router |

## Contribuir

¡Las contribuciones son bienvenidas! Consulta nuestra [guía de contribución](../../CONTRIBUTING.md) para más detalles.

## Licencia

Licencia MIT: consulta el archivo [LICENSE](../../LICENSE) para más detalles.
