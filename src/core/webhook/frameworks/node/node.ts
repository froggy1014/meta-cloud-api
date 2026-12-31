// Docs: https://nodejs.org/api/http.html#class-httpincomingmessage
import { jsonError } from '../fetch/fetch';

/** Node's `IncomingMessage`, also when a framework has added to it. */
export interface NodeWebhookRequest {
    method?: string;
    url?: string;
    headers: Record<string, string | string[] | undefined>;
}

/** Node's `ServerResponse`. */
export interface NodeWebhookResponse {
    statusCode: number;
    headersSent: boolean;
    setHeader(name: string, value: string): unknown;
    end(body?: any): unknown;
}

/** What a stream or an earlier body parser may have left on the request. */
interface BodySources extends AsyncIterable<Uint8Array> {
    readable?: boolean;
    readableDidRead?: boolean;
    iterator?(options: { destroyOnReturn: boolean }): AsyncIterable<Uint8Array>;
    rawBody?: unknown;
    body?: unknown;
}

/** Meta sends at most 3 MB. */
const MAX_BODY_BYTES = 5 * 1024 * 1024;

const isBytes = (value: unknown): value is string | Uint8Array =>
    typeof value === 'string' || value instanceof Uint8Array;

async function readStream(stream: BodySources): Promise<Uint8Array<ArrayBuffer> | undefined> {
    const chunks: Uint8Array[] = [];
    let size = 0;
    // Stopping early must not close the connection, or the 413 never arrives.
    for await (const chunk of stream.iterator?.({ destroyOnReturn: false }) ?? stream) {
        size += chunk.byteLength;
        if (size > MAX_BODY_BYTES) return undefined;
        chunks.push(chunk);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
    }
    return bytes;
}

function toHeaders(headers: NodeWebhookRequest['headers']): Headers {
    const result = new Headers();
    for (const [name, value] of Object.entries(headers)) {
        // HTTP/2 pseudo-headers are not valid here, and the body is sent on from memory.
        if (value === undefined || name.startsWith(':') || /^(content-length|transfer-encoding)$/i.test(name)) continue;
        result.set(name, Array.isArray(value) ? value.join(', ') : value);
    }
    return result;
}

function toUrl({ url = '/', headers }: NodeWebhookRequest): URL {
    const path = url.startsWith('/') ? url : `/${url}`;
    const base = `http://${headers.host}`;
    return new URL((URL.canParse(base) ? new URL(base).origin : 'http://localhost') + path);
}

/**
 * Turns a handler that takes a web `Request` into one for Node's `(req, res)`:
 * `node:http`, Express, NestJS, Fastify, Koa, the Next.js Pages Router and
 * anything else on top of them.
 *
 * Mount it before body parsers. It then reads the body itself, so the signature
 * is checked against the exact bytes Meta sent. After a parser it uses
 * `req.rawBody`, or an unparsed `req.body`.
 *
 * @example
 * const whatsapp = fetchWebhookHandler(config);
 * app.all('/webhook', toNodeHandler(whatsapp.webhook));
 * app.post('/flow', toNodeHandler(whatsapp.flow));
 */
export function toNodeHandler(
    handler: (request: Request) => Response | Promise<Response>,
): (req: NodeWebhookRequest, res: NodeWebhookResponse) => Promise<void> {
    let warned = false;

    async function getBody(req: NodeWebhookRequest): Promise<string | Uint8Array | undefined> {
        const source = req as NodeWebhookRequest & BodySources;
        if (isBytes(source.rawBody)) return source.rawBody;
        if (source.readable && !source.readableDidRead) return readStream(source);
        if (isBytes(source.body)) return source.body;
        if (source.body === undefined || source.body === null) {
            throw new Error('The request body was read before toNodeHandler. Mount it before the body parser.');
        }
        if (!warned) {
            warned = true;
            console.warn(
                'toNodeHandler: a body parser ran first, so the signature check will fail. ' +
                    'Mount toNodeHandler before the parser, or keep the raw bytes in req.rawBody.',
            );
        }
        return JSON.stringify(source.body);
    }

    async function answer(req: NodeWebhookRequest): Promise<Response> {
        const method = req.method?.toUpperCase() ?? 'GET';
        const init: RequestInit = { method, headers: toHeaders(req.headers) };
        if (method !== 'GET' && method !== 'HEAD') {
            const body = await getBody(req);
            if (body === undefined) return jsonError(413, 'Payload Too Large', { Connection: 'close' });
            init.body = body as BodyInit;
        }
        return handler(new Request(toUrl(req), init));
    }

    return async (req, res) => {
        let response: Response;
        try {
            response = await answer(req);
        } catch (error) {
            console.error('Webhook request could not be handled:', error);
            response = jsonError(500, 'Internal Server Error');
        }
        const body = await response.text();
        if (res.headersSent) return;
        res.statusCode = response.status;
        response.headers.forEach((value, name) => {
            res.setHeader(name, value);
        });
        res.end(body);
    };
}
