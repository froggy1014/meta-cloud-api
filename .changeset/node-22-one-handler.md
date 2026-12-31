---
"meta-cloud-api": major
---

Node.js 22 or later is required. Node.js 20 reached end of life in April 2026. Bun, Deno, Cloudflare Workers and Vercel Edge are unchanged.

`expressWebhookHandler`, `fastifyWebhookHandler`, `honoWebhookHandler`, `nextjsAppWebhookHandler`, `nextjsPagesWebhookHandler` and their types are removed. Use `fetchWebhookHandler`, with `toNodeHandler` on servers that hand you `(req, res)`:

```ts
const whatsapp = fetchWebhookHandler(config);
app.all('/webhook', toNodeHandler(whatsapp.webhook));
```

A signed webhook that is not JSON is answered with 400 instead of 500.

Your config and `processor.on*` code stay as they are. Both functions are also in 3.18, so you can move over before you upgrade. [How to move over](https://meta-cloud-api.site/guides/any-framework/#coming-from-the-per-framework-handlers).
