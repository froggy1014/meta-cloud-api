import { createClient } from 'redis';
import { isDemo, redisUrl, retention } from './env';
import type { Contact, Message, Status } from './types';

/** Messages kept per chat. */
export const MAX_MESSAGES = 200;

export interface Store {
    contacts(): Promise<Contact[]>;
    contact(id: string): Promise<Contact | undefined>;
    /** Creates the contact if needed. `unread` is added to the count, or resets it when 0. */
    saveContact(id: string, change: Partial<Omit<Contact, 'id'>>): Promise<void>;
    messages(contact: string): Promise<Message[]>;
    addMessage(contact: string, message: Message): Promise<void>;
    setStatus(contact: string, id: string, status: Status, error?: string): Promise<void>;
    /** For the SDK: `true` only for the first of several deliveries of a webhook. */
    setIfAbsent(key: string, ttlSeconds: number): Promise<boolean>;
}

const RANK: Record<Status, number> = { sent: 0, delivered: 1, read: 2, failed: 3 };
/** Webhooks can arrive out of order: a status never goes back. */
const isNewer = (next: Status, now: Status | undefined) => RANK[next] > RANK[now ?? 'sent'];

const newContact = (id: string): Contact => ({
    id,
    name: id,
    lastAt: 0,
    lastInboundAt: 0,
    preview: '',
    unread: 0,
    bot: true,
});

/** For local use and the demo. Lost on restart, and not shared between instances. */
export function memoryStore(ttlSeconds: number): Store {
    const chats = new Map<string, { contact: Contact; messages: Message[] }>();
    const seen = new Map<string, number>();
    const alive = () => {
        const oldest = Date.now() - ttlSeconds * 1000;
        for (const [id, { contact }] of chats) if (contact.lastAt && contact.lastAt < oldest) chats.delete(id);
        return chats;
    };
    const chat = (id: string) => {
        const found = alive().get(id) ?? { contact: newContact(id), messages: [] };
        chats.set(id, found);
        return found;
    };
    return {
        contacts: async () =>
            [...alive().values()].map(({ contact }) => ({ ...contact })).sort((a, b) => b.lastAt - a.lastAt),
        contact: async (id) => {
            const found = alive().get(id)?.contact;
            return found && { ...found };
        },
        async saveContact(id, { unread, ...change }) {
            const { contact } = chat(id);
            Object.assign(contact, change);
            if (unread !== undefined) contact.unread = unread === 0 ? 0 : contact.unread + unread;
        },
        messages: async (id) => (alive().get(id)?.messages ?? []).map((message) => ({ ...message })),
        async addMessage(id, message) {
            const { messages } = chat(id);
            messages.push(message);
            messages.splice(0, messages.length - MAX_MESSAGES);
        },
        async setStatus(id, messageId, status, error) {
            const message = alive()
                .get(id)
                ?.messages.find((m) => m.id === messageId);
            if (message && isNewer(status, message.status)) Object.assign(message, { status, error });
        },
        async setIfAbsent(key, ttl) {
            const now = Date.now();
            for (const [k, until] of seen) if (until < now) seen.delete(k);
            if (seen.has(key)) return false;
            seen.set(key, now + ttl * 1000);
            return true;
        },
    };
}

/** Any Redis, including Upstash over `rediss://`. */
export function redisStore(url: string, prefix: string, ttlSeconds: number): Store {
    const redis = createClient({ url });
    redis.on('error', (error) => console.error('[redis]', error.message));
    let connecting: Promise<unknown> | undefined;
    const ready = async () => {
        if (!redis.isOpen) connecting = undefined;
        connecting ??= redis.connect();
        await connecting;
        return redis;
    };

    const index = `${prefix}:contacts`;
    const contactKey = (id: string) => `${prefix}:contact:${id}`;
    const messagesKey = (id: string) => `${prefix}:messages:${id}`;
    const statusKey = (id: string) => `${prefix}:status:${id}`;

    const parse = (id: string, hash: Record<string, string>): Contact | undefined =>
        hash.lastAt === undefined && hash.bot === undefined
            ? undefined
            : {
                  id,
                  name: hash.name ?? id,
                  lastAt: Number(hash.lastAt ?? 0),
                  lastInboundAt: Number(hash.lastInboundAt ?? 0),
                  preview: hash.preview ?? '',
                  unread: Number(hash.unread ?? 0),
                  bot: hash.bot !== '0',
              };

    return {
        async contacts() {
            const client = await ready();
            await client.zRemRangeByScore(index, 0, Date.now() - ttlSeconds * 1000);
            const ids = await client.zRange(index, 0, 199, { REV: true });
            const hashes = await Promise.all(ids.map((id) => client.hGetAll(contactKey(id))));
            return hashes.flatMap((hash, i) => parse(ids[i], hash) ?? []);
        },
        contact: async (id) => parse(id, await (await ready()).hGetAll(contactKey(id))),
        async saveContact(id, { unread, bot, ...change }) {
            const client = await ready();
            const fields = Object.fromEntries(
                Object.entries({ ...change, ...(bot !== undefined && { bot: bot ? '1' : '0' }) })
                    .filter(([, value]) => value !== undefined)
                    .map(([key, value]) => [key, String(value)]),
            );
            const multi = client.multi();
            if (Object.keys(fields).length) multi.hSet(contactKey(id), fields);
            if (unread === 0) multi.hSet(contactKey(id), 'unread', '0');
            else if (unread) multi.hIncrBy(contactKey(id), 'unread', unread);
            if (change.lastAt) multi.zAdd(index, { score: change.lastAt, value: id });
            multi.expire(contactKey(id), ttlSeconds);
            await multi.exec();
        },
        async messages(id) {
            const client = await ready();
            const [rows, states] = await Promise.all([
                client.lRange(messagesKey(id), 0, -1),
                client.hGetAll(statusKey(id)),
            ]);
            return rows.map((row) => {
                const message: Message = JSON.parse(row);
                const state = states[message.id];
                return state ? { ...message, ...JSON.parse(state) } : message;
            });
        },
        async addMessage(id, message) {
            const client = await ready();
            await client
                .multi()
                .rPush(messagesKey(id), JSON.stringify(message))
                .lTrim(messagesKey(id), -MAX_MESSAGES, -1)
                .expire(messagesKey(id), ttlSeconds)
                .exec();
        },
        async setStatus(id, messageId, status, error) {
            const client = await ready();
            const now = await client.hGet(statusKey(id), messageId);
            if (!isNewer(status, now ? JSON.parse(now).status : undefined)) return;
            await client
                .multi()
                .hSet(statusKey(id), messageId, JSON.stringify({ status, error }))
                .expire(statusKey(id), ttlSeconds)
                .exec();
        },
        async setIfAbsent(key, ttl) {
            const client = await ready();
            return (
                (await client.set(`${prefix}:seen:${key}`, '1', {
                    condition: 'NX',
                    expiration: { type: 'EX', value: ttl },
                })) === 'OK'
            );
        },
    };
}

// Demo chats never mix with real ones, even in the same database.
const create = () =>
    redisUrl ? redisStore(redisUrl, isDemo ? 'wa-demo' : 'wa-live', retention) : memoryStore(retention);

// On globalThis, so hot reload keeps the chats and the connection.
const kept = globalThis as typeof globalThis & { __inboxStore?: Store };
kept.__inboxStore ??= create();
export const store: Store = kept.__inboxStore;
