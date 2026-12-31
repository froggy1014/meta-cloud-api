import { WINDOW_MS } from '@/lib/env';
import { store } from '@/lib/store';
import { allowedContact } from '@/lib/visitor';
import { addressOf, wa } from '@/lib/whatsapp';

/** A person answers from the inbox. The bot leaves the chat to them. */
export async function POST(request: Request): Promise<Response> {
    const { contact, text } = (await request.json()) as { contact?: string; text?: string };
    const body = typeof text === 'string' ? text.trim() : '';
    const id = await allowedContact(contact);
    const chat = id && (await store.contact(id));
    if (!id || !chat) return Response.json({ error: 'No such chat' }, { status: 404 });
    if (!body || body.length > 4096) return Response.json({ error: 'Write 1 to 4096 characters.' }, { status: 400 });
    if (Date.now() - chat.lastInboundAt > WINDOW_MS) {
        return Response.json({ error: 'More than 24 hours passed: only a template can be sent now.' }, { status: 409 });
    }
    // First, so the bot does not answer a message that arrives in between.
    await store.saveContact(id, { bot: false });
    try {
        await wa.messages.text({ ...addressOf(id), body });
        await store.saveContact(id, { unread: 0 }).catch(() => {});
        return Response.json({ ok: true });
    } catch (error) {
        console.error('[send]', error instanceof Error ? error.message : error);
        return Response.json({ error: 'WhatsApp did not accept the message. See the server log.' }, { status: 502 });
    }
}
