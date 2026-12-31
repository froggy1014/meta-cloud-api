---
'meta-cloud-api': minor
---

Add `fetchWebhookHandler`, a webhook handler that takes a web `Request` and returns a `Response`. It connects the SDK to Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Elysia, Nitro and any other framework built on those types, with the same `GET`, `POST`, `webhook`, `flow`, `processor` and `destroy` as the other adapters.
