import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { MAX_MESSAGES, memoryStore, redisStore } from '../lib/store';
import type { Message } from '../lib/types';

const text = (id: string, from: Message['from'] = 'customer'): Message => ({
    id,
    from,
    at: Date.now(),
    type: 'text',
    body: { body: id },
});

// Both stores must behave the same. Redis runs when TEST_REDIS_URL is set.
const url = process.env.TEST_REDIS_URL;
const stores = [
    ['memory', () => memoryStore(60)] as const,
    ...(url ? [['redis', () => redisStore(url, `test-${randomUUID()}`, 60)] as const] : []),
];

describe.each(stores)('%s store', (_name, create) => {
    it('keeps contacts, newest first, and counts unread messages', async () => {
        const store = create();
        const now = Date.now();
        await store.saveContact('a', { name: 'Ana', lastAt: now - 1000, unread: 1 });
        await store.saveContact('b', { lastAt: now, unread: 1 });
        await store.saveContact('b', { unread: 1 });
        expect((await store.contacts()).map(({ id, name, unread, bot }) => [id, name, unread, bot])).toEqual([
            ['b', 'b', 2, true],
            ['a', 'Ana', 1, true],
        ]);
        await store.saveContact('b', { unread: 0, bot: false });
        expect(await store.contact('b')).toMatchObject({ unread: 0, bot: false, lastAt: now });
        expect(await store.contact('nobody')).toBeUndefined();
    });

    it('keeps the newest messages of each chat apart', async () => {
        const store = create();
        for (let i = 0; i < MAX_MESSAGES + 5; i++) await store.addMessage('a', text(`m${i}`));
        await store.addMessage('b', text('other'));
        const messages = await store.messages('a');
        expect(messages).toHaveLength(MAX_MESSAGES);
        expect(messages[0].id).toBe('m5');
        expect(await store.messages('b')).toHaveLength(1);
    });

    it('never moves a status back', async () => {
        const store = create();
        await store.addMessage('a', text('m', 'business'));
        await store.setStatus('a', 'm', 'read');
        await store.setStatus('a', 'm', 'delivered');
        expect((await store.messages('a'))[0].status).toBe('read');
    });

    it('keeps the highest status when updates arrive together', async () => {
        const store = create();
        await store.addMessage('a', text('m', 'business'));
        await Promise.all((['read', 'delivered', 'sent'] as const).map((status) => store.setStatus('a', 'm', status)));
        expect((await store.messages('a'))[0].status).toBe('read');
    });

    it('adds a repeated message once', async () => {
        const store = create();
        const added = await Promise.all([store.addMessage('a', text('m')), store.addMessage('a', text('m'))]);
        expect(added.sort()).toEqual([false, true]);
        expect(await store.messages('a')).toHaveLength(1);
    });
});
