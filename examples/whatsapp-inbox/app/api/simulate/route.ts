import { randomUUID } from 'node:crypto';
import type { WhatsAppMessage } from 'meta-cloud-api';
import { createMessageWebhook } from 'meta-cloud-api/testing';
import { isDemo } from '@/lib/env';
import { processor } from '@/lib/inbox';
import { visitorNumber } from '@/lib/visitor';

const TYPES = ['text', 'interactive', 'location'];

/**
 * Demo mode only: the visitor's message in the JSON Meta would post. The bot
 * cannot tell the difference.
 */
export async function POST(request: Request): Promise<Response> {
    if (!isDemo) return Response.json({ error: 'Only in demo mode' }, { status: 404 });
    const raw = await request.text();
    if (raw.length > 5000) return Response.json({ error: 'Too long' }, { status: 413 });
    const { type, body, contextId } = JSON.parse(raw) as { type: string; body: object; contextId?: string };
    if (!TYPES.includes(type) || !body || typeof body !== 'object') {
        return Response.json({ error: 'Unknown message' }, { status: 400 });
    }
    const message = {
        from: await visitorNumber(),
        id: `wamid.demo.${randomUUID()}`,
        timestamp: String(Math.floor(Date.now() / 1000)),
        type,
        [type]: body,
        ...(contextId && { context: { from: '15550100000', id: contextId } }),
    } as unknown as WhatsAppMessage;
    const payload = createMessageWebhook(message, { profileName: 'Your customer', phoneNumberId: 100000000000001 });
    const { status } = await processor.processWebhook(
        new Request(request.url, { method: 'POST', body: JSON.stringify(payload) }),
    );
    return Response.json({ ok: status === 200 }, { status });
}
