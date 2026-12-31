---
"meta-cloud-api": minor
---

Bring your own server. The new `toNodeHandler` turns `fetchWebhookHandler` into a `(req, res)` handler for Express, NestJS, Fastify, Koa, the Next.js Pages Router and plain `node:http`:

```ts
const whatsapp = fetchWebhookHandler(config);
app.all('/webhook', toNodeHandler(whatsapp.webhook));
```

Mounted before the body parser, it reads the raw body itself, so signature checks need no extra setup.

`expressWebhookHandler`, `fastifyWebhookHandler`, `honoWebhookHandler`, `nextjsAppWebhookHandler` and `nextjsPagesWebhookHandler` keep working and are now marked `@deprecated`. They may be removed in the next major version. [How to move over](https://meta-cloud-api.site/guides/any-framework/#coming-from-the-per-framework-handlers).
