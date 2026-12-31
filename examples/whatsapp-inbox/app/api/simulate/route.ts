import { randomUUID } from 'node:crypto';
import type { WhatsAppMessage } from 'meta-cloud-api';
import { createMessageWebhook } from 'meta-cloud-api/testing';
import { isDemo } from '@/lib/env';
import { receive } from '@/lib/inbox';
import { visitorNumber } from '@/lib/visitor';

const text = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, 1000) : '');

/** Only what the phone on the page can send, and only the fields it has. */
function read(type: unknown, body: any): object | undefined {
    if (type === 'text') return text(body?.body) ? { body: text(body.body) } : undefined;
    if (type === 'location') {
        const { latitude, longitude } = body ?? {};
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return undefined;
        return { latitude, longitude, name: text(body.name), address: text(body.address) };
    }
    if (type === 'interactive' && ['button_reply', 'list_reply'].includes(body?.type)) {
        const reply = { id: text(body[body.type]?.id), title: text(body[body.type]?.title) };
        return reply.id && reply.title ? { type: body.type, [body.type]: reply } : undefined;
    }
    return undefined;
}

/**
 * Demo mode only: the visitor's message in the JSON Meta would post. The bot
 * cannot tell the difference.
 */
export async function POST(request: Request): Promise<Response> {
    if (!isDemo) return Response.json({ error: 'Only in demo mode' }, { status: 404 });
    const raw = await request.text();
    if (raw.length > 5000) return Response.json({ error: 'Too long' }, { status: 413 });
    const sent = (() => {
        try {
            return JSON.parse(raw);
        } catch {
            return undefined;
        }
    })();
    const type: string = sent?.type;
    const contextId = text(sent?.contextId);
    const body = read(type, sent?.body);
    if (!body) return Response.json({ error: 'Unknown message' }, { status: 400 });
    const message = {
        from: await visitorNumber(),
        id: `wamid.demo.${randomUUID()}`,
        timestamp: String(Math.floor(Date.now() / 1000)),
        type,
        [type]: body,
        ...(contextId && { context: { from: '15550100000', id: contextId } }),
    } as unknown as WhatsAppMessage;
    const payload = createMessageWebhook(message, { profileName: 'Your customer', phoneNumberId: 100000000000001 });
    const { status } = await receive(new Request(request.url, { method: 'POST', body: JSON.stringify(payload) }));
    return Response.json({ ok: status === 200 }, { status });
}
