import { createServer, type RequestListener, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type FetchWebhookHandlers, fetchWebhookHandler } from '../fetch';
import { toNodeHandler } from '../node';
import {
    baseConfig,
    compactBody,
    createEncryptedFlowPing,
    prettyBody,
    signatureHeader,
    VERIFY_TOKEN,
    verifyQuery,
} from './adapter-fixtures';

const cleanups: (() => unknown)[] = [];
afterEach(async () => {
    vi.restoreAllMocks();
    for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

function setup(config = {}) {
    const whatsapp: FetchWebhookHandlers = fetchWebhookHandler({
        ...baseConfig,
        verifyWebhookSignature: true,
        ...config,
    });
    cleanups.push(whatsapp.destroy);
    const received: string[] = [];
    whatsapp.processor.onText((_wa, { message }) => {
        received.push(message.text.body);
    });
    return { whatsapp, received };
}

async function listen(listener: RequestListener): Promise<string> {
    const server: Server = createServer(listener);
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    cleanups.push(() => new Promise((done) => server.close(done)));
    return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const post = async (url: string, body: string, signature?: string) =>
    fetch(url, {
        method: 'POST',
        body,
        headers: {
            'content-type': 'application/json',
            'x-hub-signature-256': signature ?? (await signatureHeader(body)),
        },
    });

type Handlers = FetchWebhookHandlers;

const servers: Record<string, (whatsapp: Handlers) => Promise<string>> = {
    'node:http': (whatsapp) => listen(toNodeHandler(whatsapp.webhook)),
    Express: (whatsapp) => {
        const app = express();
        app.all('/webhook', toNodeHandler(whatsapp.webhook));
        app.use(express.json());
        return listen(app);
    },
    'an Express router': (whatsapp) => {
        const app = express();
        app.use('/webhook', express.Router().all('/', toNodeHandler(whatsapp.webhook)));
        return listen(app);
    },
    'Express with express.raw()': (whatsapp) => {
        const app = express();
        app.use(express.raw({ type: '*/*' }));
        app.all('/webhook', toNodeHandler(whatsapp.webhook));
        return listen(app);
    },
    'Express with req.rawBody': (whatsapp) => {
        const app = express();
        app.use(express.json({ verify: (req, _res, rawBody) => Object.assign(req, { rawBody }) }));
        app.all('/webhook', toNodeHandler(whatsapp.webhook));
        return listen(app);
    },
    Fastify: async (whatsapp) => {
        const app = fastify();
        const webhook = toNodeHandler(whatsapp.webhook);
        app.register(async (scope) => {
            scope.removeAllContentTypeParsers();
            scope.addContentTypeParser('*', (_request, _payload, done) => done(null));
            scope.all('/webhook', (request, reply) => {
                reply.hijack();
                return webhook(request.raw, reply.raw);
            });
        });
        cleanups.push(() => app.close());
        return app.listen({ port: 0, host: '127.0.0.1' });
    },
};

describe.each(Object.entries(servers))('toNodeHandler on %s', (_name, start) => {
    it("answers Meta's verification request", async () => {
        const url = `${await start(setup().whatsapp)}/webhook`;
        const ok = await fetch(`${url}?${verifyQuery(VERIFY_TOKEN)}`);
        expect([ok.status, await ok.text()]).toEqual([200, 'challenge-123']);
        expect((await fetch(`${url}?${verifyQuery('wrong')}`)).status).toBe(403);
    });

    it('checks the signature against the bytes that were sent', async () => {
        const { whatsapp, received } = setup();
        const url = `${await start(whatsapp)}/webhook`;
        expect((await post(url, prettyBody, await signatureHeader(compactBody))).status).toBe(401);
        expect(received).toEqual([]);
        expect((await post(url, prettyBody)).status).toBe(200);
        expect(received).toEqual(['hi']);
    });
});

describe('toNodeHandler', () => {
    it('answers an encrypted Flow request', async () => {
        const ping = await createEncryptedFlowPing();
        const { whatsapp } = setup({ privatePem: ping.privatePem });
        const res = await post(await listen(toNodeHandler(whatsapp.flow)), ping.body);
        expect(res.status).toBe(200);
        expect(await ping.decryptResponse(await res.text())).toMatchObject({ data: { status: 'active' } });
    });

    it('passes on status, headers and method', async () => {
        const res = await fetch(await listen(toNodeHandler(setup().whatsapp.webhook)), { method: 'DELETE' });
        expect([res.status, res.headers.get('allow')]).toEqual([405, 'GET, POST']);
    });

    it('works after a parser while signatures are not checked, and says what is wrong once', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { whatsapp, received } = setup({ verifyWebhookSignature: false });
        const app = express();
        app.use(express.json());
        app.all('/webhook', toNodeHandler(whatsapp.webhook));
        const url = `${await listen(app)}/webhook`;
        await post(url, prettyBody);
        await post(url, prettyBody);
        expect(received).toEqual(['hi', 'hi']);
        expect(warn.mock.calls.filter(([text]) => String(text).includes('before the parser'))).toHaveLength(1);
    });

    it('answers 401 after a parser when the bytes differ', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { whatsapp, received } = setup();
        const app = express();
        app.use(express.json());
        app.all('/webhook', toNodeHandler(whatsapp.webhook));
        expect((await post(`${await listen(app)}/webhook`, prettyBody)).status).toBe(401);
        expect(received).toEqual([]);
    });

    it('takes the scheme from a proxy, and nothing else', async () => {
        const url = await listen(toNodeHandler((request) => new Response(new URL(request.url).protocol)));
        const via = async (proto: string) => (await fetch(url, { headers: { 'x-forwarded-proto': proto } })).text();
        expect([await via('https'), await via('https, http'), await via('evil')]).toEqual([
            'https:',
            'https:',
            'http:',
        ]);
    });

    it('answers 500 when the body is gone or the handler throws', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        const handler = toNodeHandler(setup().whatsapp.webhook);
        const drained = await listen((req, res) => {
            req.resume().on('end', () => handler(req, res));
        });
        expect((await post(drained, compactBody)).status).toBe(500);
        expect(String(error.mock.calls[0]?.[1])).toContain('before the body parser');

        const broken = toNodeHandler(() => {
            throw new Error('secret detail');
        });
        const res = await fetch(await listen(broken));
        expect([res.status, await res.text()]).toEqual([500, '{"error":"Internal Server Error"}']);
    });

    it('answers 413 to a body far larger than Meta sends', async () => {
        const { whatsapp, received } = setup();
        const url = await listen(toNodeHandler(whatsapp.webhook));
        const status = await new Promise((resolve, reject) => {
            const req = request(url, { method: 'POST', headers: { 'content-length': 6 * 1024 * 1024 } }, (res) => {
                resolve(res.statusCode);
                req.destroy();
            });
            req.on('error', reject);
            // One byte over the limit, then wait for the answer.
            req.write('x'.repeat(5 * 1024 * 1024 + 1));
        });
        expect(status).toBe(413);
        expect(received).toEqual([]);
        expect((await post(url, compactBody)).status).toBe(200);
    });

    it('survives a client that leaves during the upload', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        const handler = toNodeHandler(setup().whatsapp.webhook);
        const handled = new Promise((resolve, reject) => {
            void listen((req, res) => {
                handler(req, res).then(resolve, reject);
                client?.destroy();
            }).then((url) => {
                client = request(url, { method: 'POST', headers: { 'content-length': 100 } });
                client.on('error', () => {});
                client.write('{');
            });
        });
        let client: ReturnType<typeof request> | undefined;
        await expect(handled).resolves.toBeUndefined();
        expect(error).toHaveBeenCalledOnce();
    });

    it('answers 500 when the response body fails', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const broken = new ReadableStream({ start: (controller) => controller.error(new Error('boom')) });
        expect((await fetch(await listen(toNodeHandler(() => new Response(broken))))).status).toBe(500);
    });

    it('keeps binary bodies and every cookie', async () => {
        const headers = new Headers({ 'content-length': '2' });
        headers.append('set-cookie', 'a=1');
        headers.append('set-cookie', 'b=2');
        const url = await listen(toNodeHandler(() => new Response(new Uint8Array([255, 0]), { headers })));
        const res = await fetch(url);
        expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([255, 0]));
        expect(res.headers.getSetCookie()).toEqual(['a=1', 'b=2']);
    });

    it('reads a stream that was switched to strings', async () => {
        const { whatsapp, received } = setup();
        const handler = toNodeHandler(whatsapp.webhook);
        const url = await listen((req, res) => handler(req.setEncoding('utf8'), res));
        expect((await post(url, prettyBody)).status).toBe(200);
        expect(received).toEqual(['hi']);
    });

    it('does not trust the request line or the Host header', async () => {
        const seen: string[] = [];
        const handler = toNodeHandler((request) => {
            seen.push(request.url);
            return new Response('ok');
        });
        const res = { statusCode: 0, headersSent: false, setHeader: () => {}, end: () => {} };
        await handler({ method: 'GET', url: '//evil.test/a?b=1', headers: { host: 'a b', ':path': '/' } }, res);
        await handler({ method: 'GET', url: '/a', headers: { host: 'api.test:3000' } }, res);
        await handler({ method: 'GET', url: '/a', headers: { ':authority': 'h2.test' } }, res);
        await handler({ method: 'GET', url: '/a', headers: {} }, res);
        expect(seen).toEqual([
            'http://localhost//evil.test/a?b=1',
            'http://api.test:3000/a',
            'http://h2.test/a',
            'http://localhost/a',
        ]);
    });
});
