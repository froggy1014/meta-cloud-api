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

let count = 0;
async function receive(from: string, type: string, body: object, id = `wamid.${++count}`) {
    const message = { from, id, timestamp: '1', type, [type]: body } as unknown as WhatsAppMessage;
    await inbox.processor.processWebhook(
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
});
