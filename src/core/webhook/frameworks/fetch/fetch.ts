// Docs: https://developer.mozilla.org/en-US/docs/Web/API/Request
import type { WhatsAppConfig } from '../../../../types/config';
import { WebhookProcessor, type WebhookResponse } from '../../WebhookProcessor';

export interface FetchWebhookConfig extends WhatsAppConfig {
    // Reserved for options of this handler (currently none)
}

/** The object returned by {@link fetchWebhookHandler}. */
export type FetchWebhookHandlers = ReturnType<typeof createFetchHandlers> & { destroy: () => void };

// One instance per phoneNumberId, rebuilt when the config changes
const handlerCache = new Map<string, { settings: string; handlers: FetchWebhookHandlers }>();

/**
 * The settings that decide whether a cached instance still fits. Functions
 * and objects (hooks, stores) are left out: a config built inside a request
 * handler has new ones every time.
 */
function settingsOf(config: FetchWebhookConfig): string {
    return JSON.stringify(
        Object.entries(config)
            .filter(([, value]) => value !== undefined && typeof value !== 'function' && typeof value !== 'object')
            .sort(([a], [b]) => (a < b ? -1 : 1)),
    );
}

function toResponse(result: WebhookResponse): Response {
    return new Response(result.body, { status: result.status, headers: result.headers });
}

export function jsonError(status: number, error: string, headers?: Record<string, string>): Response {
    return new Response(JSON.stringify({ error }), {
        status,
        headers: { 'Content-Type': 'application/json', ...headers },
    });
}

/**
 * Webhook handler for anything that speaks the web `Request` and `Response`:
 * Bun, Deno, Cloudflare Workers, SvelteKit, Astro, React Router, Elysia and so
 * on. Pass the request on unread, so the signature is checked against the exact
 * bytes Meta sent.
 *
 * The instance is cached per `phoneNumberId`: calling it again with the same
 * settings returns the same one, with the handlers already registered on it.
 * A changed token, secret or other setting gives a new instance without handlers.
 *
 * @example
 * const whatsapp = fetchWebhookHandler(config);
 * whatsapp.processor.onText(async (wa, { message }) => { ... });
 * Bun.serve({ routes: { '/webhook': whatsapp.webhook } });
 */
export function fetchWebhookHandler(config: FetchWebhookConfig): FetchWebhookHandlers {
    const key = `fetch:${config.phoneNumberId ?? 'default'}`;
    const settings = settingsOf(config);
    const cached = handlerCache.get(key);
    if (cached?.settings === settings) return cached.handlers;

    const base = createFetchHandlers(config);
    const handlers: FetchWebhookHandlers = {
        ...base,

        /**
         * Destroy this handler instance: removes all registered handlers
         * and clears it from the singleton cache so the next call creates a fresh instance.
         */
        destroy: () => {
            base.processor.removeAllHandlers();
            if (handlerCache.get(key)?.handlers === handlers) handlerCache.delete(key);
        },
    };
    handlerCache.set(key, { settings, handlers });
    return handlers;
}

/** The uncached handlers, shared with adapters that wrap a web `Request`. */
export function createFetchHandlers(config: WhatsAppConfig) {
    const processor = new WebhookProcessor(config);

    /** Answers Meta's verification request. */
    const GET = async (request: Request): Promise<Response> => {
        try {
            const { searchParams } = new URL(request.url);
            const result = await processor.processVerification(
                searchParams.get('hub.mode'),
                searchParams.get('hub.verify_token'),
                searchParams.get('hub.challenge'),
            );
            return toResponse(result);
        } catch (error) {
            console.error('Webhook verification error:', error);
            return jsonError(500, 'Internal Server Error');
        }
    };

    /** Runs the `processor.on*` handlers for a webhook delivery. */
    const POST = async (request: Request): Promise<Response> => {
        try {
            return toResponse(await processor.processWebhook(request));
        } catch (error) {
            console.error('Webhook processing error:', error);
            return jsonError(500, 'Internal Server Error');
        }
    };

    return {
        GET,
        POST,

        /** `GET` and `POST` on one route. Answers other methods with 405. */
        webhook: async (request: Request): Promise<Response> => {
            switch (request.method.toUpperCase()) {
                case 'GET':
                    return GET(request);
                case 'POST':
                    return POST(request);
                default:
                    return jsonError(405, 'Method Not Allowed', { Allow: 'GET, POST' });
            }
        },

        /** The data endpoint of a WhatsApp Flow. */
        flow: async (request: Request): Promise<Response> => {
            try {
                return toResponse(await processor.processFlow(request));
            } catch (error) {
                console.error('Flow processing error:', error);
                return jsonError(500, 'Internal Server Error');
            }
        },

        /** Register message, status and field handlers on it. */
        processor,
    };
}
