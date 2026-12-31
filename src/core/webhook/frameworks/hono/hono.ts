// Docs: https://hono.dev/docs/api/context
import type { WhatsAppConfig } from '../../../../types/config';
import { createFetchHandlers, jsonError } from '../fetch/fetch';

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
export type HonoWebhookHandlers = ReturnType<typeof createHandlers> & { destroy: () => void };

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

/** Adapt a web handler. Answers 500 when the body was read elsewhere and cannot be recovered. */
function withRequest(handler: (request: Request) => Promise<Response>) {
    return async (c: HonoWebhookContext): Promise<Response> => {
        let request: Request;
        try {
            request = await getRequest(c);
        } catch (error) {
            console.error('Webhook body could not be read:', error);
            return jsonError(500, 'Internal Server Error');
        }
        return handler(request);
    };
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
 *
 * @deprecated Use `fetchWebhookHandler`: `app.all('/webhook', (c) => whatsapp.webhook(c.req.raw))`.
 * This handler keeps working in 3.x and may be removed in the next major version.
 */
export function honoWebhookHandler(config: HonoWebhookConfig): HonoWebhookHandlers {
    const key = getCacheKey(config);
    const cached = handlerCache.get(key);
    if (cached) return cached;

    const base = createHandlers(config);
    const handlers: HonoWebhookHandlers = {
        ...base,

        /**
         * Destroy this handler instance: removes all registered handlers
         * and clears it from the singleton cache so the next call creates a fresh instance.
         */
        destroy: () => {
            base.processor.removeAllHandlers();
            if (handlerCache.get(key) === handlers) handlerCache.delete(key);
        },
    };
    handlerCache.set(key, handlers);
    return handlers;
}

function createHandlers(config: HonoWebhookConfig) {
    const web = createFetchHandlers(config);
    const post = withRequest(web.POST);

    return {
        GET: (c: HonoWebhookContext): Promise<Response> => web.GET(c.req.raw),
        POST: post,

        // Auto-routing webhook handler (`app.all('/webhook', wa.webhook)`)
        webhook: (c: HonoWebhookContext): Promise<Response> =>
            c.req.raw.method.toUpperCase() === 'POST' ? post(c) : web.webhook(c.req.raw),

        // Flow handler
        flow: withRequest(web.flow),

        // Expose processor for handler registration
        processor: web.processor,
    };
}
