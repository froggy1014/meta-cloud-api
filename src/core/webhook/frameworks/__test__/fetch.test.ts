import { afterEach, describe, expect, it, vi } from 'vitest';
import { type FetchWebhookConfig, type FetchWebhookHandlers, fetchWebhookHandler } from '../fetch';
import {
    baseConfig,
    compactBody,
    createEncryptedFlowPing,
    prettyBody,
    signatureHeader,
    VERIFY_TOKEN,
    verifyQuery,
} from './adapter-fixtures';

const handlers: FetchWebhookHandlers[] = [];

function setup(config: Partial<FetchWebhookConfig> = {}) {
    const whatsapp = fetchWebhookHandler({ ...baseConfig, ...config });
    handlers.push(whatsapp);
    const received: string[] = [];
    whatsapp.processor.onText((_wa, processed) => {
        received.push(processed.message.text.body);
    });
    return { whatsapp, received };
}

const get = (token: string) => new Request(`https://example.com/webhook?${verifyQuery(token)}`);
const post = (body: string, headers: Record<string, string> = {}) =>
    new Request('https://example.com/webhook', { method: 'POST', body, headers });

afterEach(() => {
    for (const whatsapp of handlers.splice(0)) whatsapp.destroy();
});

describe('fetchWebhookHandler', () => {
    it('answers the verification request, detached from the object', async () => {
        const { webhook, GET } = setup().whatsapp;
        for (const handler of [webhook, GET]) {
            const res = await handler(get(VERIFY_TOKEN));
            expect(res.status).toBe(200);
            expect(await res.text()).toBe('challenge-123');
            expect((await handler(get('wrong'))).status).toBe(403);
        }
    });

    it('dispatches a delivery from webhook and POST', async () => {
        const { whatsapp, received } = setup();
        expect((await whatsapp.webhook(post(compactBody))).status).toBe(200);
        expect((await whatsapp.POST(post(compactBody))).status).toBe(200);
        expect(received).toEqual(['hi', 'hi']);
    });

    it('checks the signature against the exact body', async () => {
        const { whatsapp, received } = setup({ verifyWebhookSignature: true });
        const signed = { 'x-hub-signature-256': await signatureHeader(prettyBody) };
        expect((await whatsapp.webhook(post(compactBody, signed))).status).toBe(401);
        expect((await whatsapp.webhook(post(prettyBody))).status).toBe(401);
        expect(received).toEqual([]);
        expect((await whatsapp.webhook(post(prettyBody, signed))).status).toBe(200);
        expect(received).toEqual(['hi']);
    });

    it('answers 400 to a signed body that is not JSON', async () => {
        const { whatsapp } = setup({ verifyWebhookSignature: true });
        const signed = { 'x-hub-signature-256': await signatureHeader('{nope') };
        expect((await whatsapp.webhook(post('{nope', signed))).status).toBe(400);
        expect((await whatsapp.webhook(post('{nope'))).status).toBe(401);
    });

    it('answers a repeated delivery with 200 and handles it once', async () => {
        const { whatsapp, received } = setup({ dedupe: true });
        for (let i = 0; i < 2; i++) expect((await whatsapp.webhook(post(compactBody))).status).toBe(200);
        expect(received).toEqual(['hi']);
    });

    it('dispatches other fields registered with on()', async () => {
        const { whatsapp } = setup();
        const events: string[] = [];
        whatsapp.processor.on('account_update', (_wa, { value }) => {
            events.push(value.event);
        });
        const change = { field: 'account_update', value: { event: 'VERIFIED_ACCOUNT' } };
        const body = { object: 'whatsapp_business_account', entry: [{ id: 'WABA_ID', changes: [change] }] };
        expect((await whatsapp.webhook(post(JSON.stringify(body)))).status).toBe(200);
        expect(events).toEqual(['VERIFIED_ACCOUNT']);
    });

    it('answers 500 when something read the request first', async () => {
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        const { whatsapp, received } = setup();
        const request = post(compactBody);
        await request.text();
        expect((await whatsapp.webhook(request)).status).toBe(500);
        expect(received).toEqual([]);
        log.mockRestore();
    });

    it('rejects other methods with 405', async () => {
        const res = await setup().whatsapp.webhook(new Request('https://example.com/webhook', { method: 'PUT' }));
        expect(res.status).toBe(405);
        expect(res.headers.get('allow')).toBe('GET, POST');
    });

    it('answers a Flow ping and rejects an unsigned one', async () => {
        const flow = await createEncryptedFlowPing();
        const { whatsapp } = setup({ privatePem: flow.privatePem });
        const res = await whatsapp.flow(post(flow.body, { 'x-hub-signature-256': await signatureHeader(flow.body) }));
        expect(res.status).toBe(200);
        expect(await flow.decryptResponse(await res.text())).toEqual({ data: { status: 'active' }, version: '3.0' });
        expect((await whatsapp.flow(post(flow.body))).status).toBe(432);
    });

    it.each([
        ['GET', 'processVerification'],
        ['POST', 'processWebhook'],
        ['flow', 'processFlow'],
    ] as const)('%s answers 500 when the processor throws', async (route, method) => {
        const { whatsapp } = setup();
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(whatsapp.processor, method).mockRejectedValueOnce(new Error('boom'));
        expect((await whatsapp[route](get(VERIFY_TOKEN))).status).toBe(500);
        log.mockRestore();
    });

    it('caches one instance per phone number until destroy()', async () => {
        const { whatsapp, received } = setup();
        expect(fetchWebhookHandler(baseConfig)).toBe(whatsapp);
        const other = setup({ phoneNumberId: 999 }).whatsapp;
        expect(other).not.toBe(whatsapp);

        whatsapp.destroy();
        await whatsapp.webhook(post(compactBody));
        expect(received).toEqual([]);
        expect(setup().whatsapp).not.toBe(whatsapp);
    });

    it('builds a new instance when a setting changes, not when only a callback does', async () => {
        const { whatsapp } = setup({ verifyWebhookSignature: false, onRequest: () => {} });
        expect(setup({ verifyWebhookSignature: false, onRequest: () => {} }).whatsapp).toBe(whatsapp);

        const strict = setup({ verifyWebhookSignature: true, webhookVerificationToken: 'rotated' }).whatsapp;
        expect(strict).not.toBe(whatsapp);
        expect((await strict.webhook(get('rotated'))).status).toBe(200);
        expect((await strict.webhook(post(compactBody))).status).toBe(401);
    });

    it('does not evict a newer instance when an old one is destroyed again', () => {
        const old = setup().whatsapp;
        old.destroy();
        const current = setup().whatsapp;
        old.destroy();
        expect(setup().whatsapp).toBe(current);
    });
});
