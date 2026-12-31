import { createHmac } from 'node:crypto';
import type { WhatsAppMessage } from 'meta-cloud-api';
import { createMessageWebhook } from 'meta-cloud-api/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

const background: (() => unknown)[] = [];
vi.mock('next/server', async (original) => ({
    ...(await original<typeof import('next/server')>()),
    after: (task: () => unknown) => background.push(task),
}));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => ({ value: 'visitor-a' }), set: () => {} }) }));

async function load<T>(path: () => Promise<T>, env: Record<string, string>): Promise<T> {
    vi.resetModules();
    for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
    return path();
}
const LIVE = { CLOUD_API_ACCESS_TOKEN: 'token', WA_PHONE_NUMBER_ID: '1', REDIS_URL: '', KV_URL: '' };
const DEMO = { CLOUD_API_ACCESS_TOKEN: '', WA_PHONE_NUMBER_ID: '' };
afterEach(() => {
    vi.unstubAllEnvs();
    // The store survives module resets, as it does hot reloads.
    delete (globalThis as { __inboxStore?: unknown }).__inboxStore;
    background.length = 0;
});

describe('the inbox in live mode', () => {
    const basic = (password: string) => ({ authorization: `Basic ${btoa(`admin:${password}`)}`, host: 'inbox.test' });
    const open = (password: string) =>
        load(() => import('../lib/dashboard-auth'), { ...LIVE, DASHBOARD_PASSWORD: password });

    it('stays closed without a password', async () => {
        const { authorizeDashboard } = await open('');
        expect(authorizeDashboard(new Request('https://inbox.test'))?.status).toBe(503);
    });

    it('accepts only the right password', async () => {
        const { authorizeDashboard } = await open('secret');
        expect(authorizeDashboard(new Request('https://inbox.test'))?.status).toBe(401);
        expect(authorizeDashboard(new Request('https://inbox.test', { headers: basic('wrong!') }))?.status).toBe(401);
        expect(authorizeDashboard(new Request('https://inbox.test', { headers: basic('secret') }))).toBeNull();
    });

    it('refuses writes from other sites', async () => {
        const { authorizeDashboard } = await open('secret');
        const post = (origin: string) =>
            authorizeDashboard(
                new Request('https://inbox.test', { method: 'POST', headers: { ...basic('secret'), origin } }),
            );
        expect(post('https://evil.test')?.status).toBe(403);
        expect(post('https://inbox.test')).toBeNull();
    });
});

describe('the webhook', () => {
    const message = (phoneNumberId: string, id: string) =>
        JSON.stringify(
            createMessageWebhook(
                { from: '15550100001', id, timestamp: '1', type: 'text', text: { body: 'Hi' } } as WhatsAppMessage,
                { phoneNumberId },
            ),
        );
    const body = message('1', 'wamid.ours');
    const sign = (text: string) => `sha256=${createHmac('sha256', 'app-secret').update(text).digest('hex')}`;
    const post = async (env: Record<string, string>, signature?: string, body = message('1', 'wamid.ours')) => {
        const { POST } = await load(() => import('../app/api/webhook/route'), { ...LIVE, ...env });
        return POST(
            new Request('https://inbox.test/api/webhook', {
                method: 'POST',
                body,
                headers: signature ? { 'x-hub-signature-256': signature } : {},
            }),
        );
    };

    it('accepts only what Meta signed', async () => {
        const signature = sign(body);
        expect((await post({ APP_SECRET: '' }, signature)).status).toBe(503);
        expect((await post({ APP_SECRET: 'app-secret' })).status).toBe(401);
        expect((await post({ APP_SECRET: 'app-secret' }, `sha256=${'0'.repeat(64)}`)).status).toBe(401);
        expect(background).toHaveLength(0);
        expect((await post({ APP_SECRET: 'app-secret' }, signature)).status).toBe(200);
        // Saved before the answer to Meta; only the bot runs after it.
        const { store } = await import('../lib/store');
        expect(await store.messages('15550100001')).toHaveLength(1);
        expect(background).toHaveLength(1);
    });

    it('ignores messages to another number of the account', async () => {
        const other = message('2', 'wamid.other');
        expect((await post({ APP_SECRET: 'app-secret' }, sign(other), other)).status).toBe(200);
        expect(background).toHaveLength(0);
    });
});

describe('demo visitors', () => {
    it('only reach their own chat', async () => {
        const { allowedContact, numberFor } = await load(() => import('../lib/visitor'), DEMO);
        expect(await allowedContact(numberFor('visitor-b'))).toBe(numberFor('visitor-a'));
    });
});
