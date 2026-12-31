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
    /** `false` if it was there already: Meta repeats a webhook it is not sure about. */
    addMessage(contact: string, message: Message): Promise<boolean>;
    setStatus(contact: string, id: string, status: Status, error?: string): Promise<void>;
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
            if (messages.some((m) => m.id === message.id)) return false;
            messages.push(message);
            messages.splice(0, messages.length - MAX_MESSAGES);
            return true;
        },
        async setStatus(id, messageId, status, error) {
            const message = alive()
                .get(id)
                ?.messages.find((m) => m.id === messageId);
            if (message && isNewer(status, message.status)) Object.assign(message, { status, error });
        },
    };
}

// Scripts, because each has to happen as a whole: webhooks arrive at the same time.
const ADD_MESSAGE = `
if not redis.call('SET', KEYS[1], '1', 'NX', 'EX', ARGV[3]) then return 0 end
redis.call('RPUSH', KEYS[2], ARGV[1])
redis.call('LTRIM', KEYS[2], -tonumber(ARGV[2]), -1)
redis.call('EXPIRE', KEYS[2], ARGV[3])
return 1`;
const SET_STATUS = `
local rank = { sent = 0, delivered = 1, read = 2, failed = 3 }
local now = redis.call('HGET', KEYS[1], ARGV[1])
if now and rank[cjson.decode(now).status] >= tonumber(ARGV[3]) then return 0 end
redis.call('HSET', KEYS[1], ARGV[1], ARGV[2])
redis.call('EXPIRE', KEYS[1], ARGV[4])
return 1`;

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
            const added = await (await ready()).eval(ADD_MESSAGE, {
                keys: [`${prefix}:seen:${id}:${message.id}`, messagesKey(id)],
                arguments: [JSON.stringify(message), String(MAX_MESSAGES), String(ttlSeconds)],
            });
            return added === 1;
        },
        async setStatus(id, messageId, status, error) {
            await (await ready()).eval(SET_STATUS, {
                keys: [statusKey(id)],
                arguments: [messageId, JSON.stringify({ status, error }), String(RANK[status]), String(ttlSeconds)],
            });
        },
    };
}

// Demo chats and other numbers never mix with these, even in the same database.
const prefix = isDemo ? 'wa-demo' : `wa-live:${process.env.WA_PHONE_NUMBER_ID}`;
const create = () => (redisUrl ? redisStore(redisUrl, prefix, retention) : memoryStore(retention));

// On globalThis, so hot reload keeps the chats and the connection.
const kept = globalThis as typeof globalThis & { __inboxStore?: Store };
kept.__inboxStore ??= create();
export const store: Store = kept.__inboxStore;
