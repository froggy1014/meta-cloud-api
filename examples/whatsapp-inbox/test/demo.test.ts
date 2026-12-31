import type { WhatsAppMessage } from 'meta-cloud-api';
import { createMessageWebhook } from 'meta-cloud-api/testing';
import { beforeAll, describe, expect, it, vi } from 'vitest';

let inbox: typeof import('../lib/inbox');
let store: import('../lib/store').Store;

beforeAll(async () => {
    for (const name of ['CLOUD_API_ACCESS_TOKEN', 'WA_PHONE_NUMBER_ID', 'ANTHROPIC_API_KEY', 'REDIS_URL', 'KV_URL']) {
        vi.stubEnv(name, '');
    }
    inbox = await import('../lib/inbox');
    ({ store } = await import('../lib/store'));
});

vi.mock('../lib/claude', () => ({ askClaude: (...args: unknown[]) => askClaude(...args) }));
const askClaude = vi.fn(async (..._: unknown[]): Promise<string | undefined> => undefined);

let count = 0;
const now = () => String(Math.floor(Date.now() / 1000));
async function receive(from: string, type: string, body: object, id = `wamid.${++count}`, more: object = {}) {
    const message = { from, id, timestamp: now(), type, [type]: body, ...more } as unknown as WhatsAppMessage;
    return inbox.receive(
        new Request('http://localhost/api/webhook', {
            method: 'POST',
            body: JSON.stringify(createMessageWebhook(message, { profileName: 'Ana' })),
        }),
    );
}

describe('a chat in demo mode', () => {
    it('answers with the menu and records both sides', async () => {
        await receive('15550100001', 'text', { body: 'Hi' });
        const [question, menu] = await store.messages('15550100001');
        expect(question).toMatchObject({ from: 'customer', body: { body: 'Hi' } });
        expect(menu).toMatchObject({ from: 'business', type: 'interactive', body: { type: 'list' } });
        expect(await store.contact('15550100001')).toMatchObject({ name: 'Ana', bot: true, unread: 1 });
    });

    it('answers the row that was picked', async () => {
        const { business } = await import('../lib/business');
        const topic = business.topics[0];
        await receive('15550100002', 'interactive', {
            type: 'list_reply',
            list_reply: { id: topic.id, title: topic.title },
        });
        expect((await store.messages('15550100002'))[1].body.body.text).toBe(topic.answer);
    });

    it('stays quiet after handing the chat to a person', async () => {
        await receive('15550100003', 'text', { body: 'I want a person' });
        expect((await store.contact('15550100003'))?.bot).toBe(false);
        const before = (await store.messages('15550100003')).length;
        await receive('15550100003', 'text', { body: 'Hello?' });
        expect(await store.messages('15550100003')).toHaveLength(before + 1);
    });

    it('handles a repeated webhook once', async () => {
        await receive('15550100004', 'text', { body: 'Hi' }, 'wamid.same');
        await receive('15550100004', 'text', { body: 'Hi' }, 'wamid.same');
        expect(await store.messages('15550100004')).toHaveLength(2);
    });

    it('keeps types the bot does not know', async () => {
        await receive('15550100005', 'image', { id: '1', mime_type: 'image/jpeg', sha256: 'x', caption: 'Look' });
        expect((await store.messages('15550100005'))[0]).toMatchObject({ type: 'image', body: { caption: 'Look' } });
    });

    it('does not send the answer of the bot when a person took over meanwhile', async () => {
        askClaude.mockImplementationOnce(async () => {
            await store.saveContact('15550100006', { bot: false });
            return 'Too late';
        });
        await receive('15550100006', 'text', { body: 'Hi' });
        expect(await store.messages('15550100006')).toHaveLength(1);
    });

    it('asks Meta to repeat a webhook that was not saved', async () => {
        const failing = vi.spyOn(store, 'addMessage').mockRejectedValueOnce(new Error('Redis is away'));
        const first = await receive('15550100007', 'text', { body: 'Hi' }, 'wamid.again');
        failing.mockRestore();
        const second = await receive('15550100007', 'text', { body: 'Hi' }, 'wamid.again');
        expect([first.status, second.status]).toEqual([500, 200]);
        expect(await store.messages('15550100007')).toHaveLength(2);
    });

    it('counts the 24 hours from the time a late message was written', async () => {
        const written = Math.floor(Date.now() / 1000) - 90_000;
        await receive('15550100008', 'text', { body: 'Hi' }, undefined, { timestamp: String(written) });
        expect((await store.contact('15550100008'))?.lastInboundAt).toBe(written * 1000);
    });

    it('answers people who hide their phone number', async () => {
        await receive('', 'text', { body: 'Hi' }, undefined, { from: undefined, from_user_id: 'US.123' });
        expect(await store.messages('US.123')).toHaveLength(2);
    });

    it('reports a sent message as sent even if it could not be saved', async () => {
        const { wa } = await import('../lib/whatsapp');
        const failing = vi.spyOn(store, 'addMessage').mockRejectedValueOnce(new Error('Redis is away'));
        await expect(wa.messages.text({ to: '15550100009', body: 'Hi' })).resolves.toBeDefined();
        failing.mockRestore();
    });
});

describe('the phone on the page', () => {
    it('can only send complete messages', async () => {
        vi.doMock('next/headers', () => ({ cookies: async () => ({ get: () => ({ value: 'v' }), set: () => {} }) }));
        const { POST } = await import('../app/api/simulate/route');
        const send = async (body: string) =>
            (await POST(new Request('http://localhost/api/simulate', { method: 'POST', body }))).status;
        expect(await send('not json')).toBe(400);
        expect(await send('{"type":"text","body":{"body":{"a":1}}}')).toBe(400);
        expect(await send('{"type":"interactive","body":{"type":"nfm_reply"}}')).toBe(400);
        expect(await send('{"type":"text","body":{"body":"Hi"}}')).toBe(200);
    });
});
