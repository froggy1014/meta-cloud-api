// Docs: https://hono.dev/docs/api/context
import type { WhatsAppConfig } from '../../../../types/config';
import { createFetchHandlers } from '../fetch/fetch';

/**
 * The part of Hono's `Context` this adapter uses, typed locally so `hono` is
 * not a dependency. Any Hono `Context` satisfies it: `c.req.raw` is the
 * underlying web `Request`.
 */
export interface HonoWebhookContext {
    req: {
        raw: Request;
        /** Hono's cached body reader, used when middleware already consumed `raw`. */
        text?: () => Promise<string>;
    };
}

export interface HonoWebhookConfig extends WhatsAppConfig {
    // Hono specific config (currently none, but interface reserved for future use)
}

/** The object returned by {@link honoWebhookHandler}. */
export type HonoWebhookHandlers = ReturnType<typeof createHandlers>;

// Singleton cache keyed by phoneNumberId
const handlerCache = new Map<string, HonoWebhookHandlers>();

function getCacheKey(config: HonoWebhookConfig): string {
    return `hono:${config.phoneNumberId ?? 'default'}`;
}

/**
 * Return the web Request for this context. If middleware already read the body
 * (e.g. `await c.req.json()`), rebuild the request from Hono's body cache.
 */
async function getRequest(c: HonoWebhookContext): Promise<Request> {
    const raw = c.req.raw;
    if (!raw.bodyUsed || !c.req.text) return raw;
    return new Request(raw.url, { method: raw.method, headers: raw.headers, body: await c.req.text() });
}

/**
 * Hono webhook handler. Works on every runtime Hono runs on (Node.js, Bun,
 * Deno, Cloudflare Workers, Vercel Edge).
 *
 * @example
 * const wa = honoWebhookHandler(config);
 * wa.processor.onText(async (whatsapp, { message }) => { ... });
 * app.get('/webhook', wa.GET);
 * app.post('/webhook', wa.POST);
 * app.post('/flow', wa.flow);
 */
export function honoWebhookHandler(config: HonoWebhookConfig): HonoWebhookHandlers {
    const key = getCacheKey(config);
    const cached = handlerCache.get(key);
    if (cached) return cached;

    const handlers = createHandlers(config, key);
    handlerCache.set(key, handlers);
    return handlers;
}

function createHandlers(config: HonoWebhookConfig, key: string) {
    const web = createFetchHandlers(config);

    return {
        GET: (c: HonoWebhookContext): Promise<Response> => web.GET(c.req.raw),
        POST: async (c: HonoWebhookContext): Promise<Response> => web.POST(await getRequest(c)),

        // Auto-routing webhook handler (`app.all('/webhook', wa.webhook)`)
        webhook: async (c: HonoWebhookContext): Promise<Response> => web.webhook(await getRequest(c)),

        // Flow handler
        flow: async (c: HonoWebhookContext): Promise<Response> => web.flow(await getRequest(c)),

        // Expose processor for handler registration
        processor: web.processor,

        /**
         * Destroy this handler instance: removes all registered handlers
         * and clears it from the singleton cache so the next call creates a fresh instance.
         */
        destroy: () => {
            web.processor.removeAllHandlers();
            handlerCache.delete(key);
        },
    };
}
