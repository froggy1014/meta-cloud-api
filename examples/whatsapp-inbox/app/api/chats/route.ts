import { isDemo } from '@/lib/env';
import { store } from '@/lib/store';
import { allowedContact } from '@/lib/visitor';

export const dynamic = 'force-dynamic';

/** The chat list, and the messages of the open chat. The page asks every few seconds. */
export async function GET(request: Request): Promise<Response> {
    const wanted = new URL(request.url).searchParams.get('contact');
    const id = await allowedContact(wanted);
    const [contacts, messages] = await Promise.all([
        isDemo ? store.contact(id as string).then((contact) => (contact ? [contact] : [])) : store.contacts(),
        id ? store.messages(id) : [],
    ]);
    return Response.json({ contacts, messages });
}

/** Marks a chat as read, or switches the bot on or off for it. */
export async function PATCH(request: Request): Promise<Response> {
    const { contact, bot, read } = (await request.json()) as { contact?: string; bot?: boolean; read?: boolean };
    const id = await allowedContact(contact);
    if (!id || !(await store.contact(id))) return Response.json({ error: 'No such chat' }, { status: 404 });
    await store.saveContact(id, { ...(typeof bot === 'boolean' && { bot }), ...(read && { unread: 0 }) });
    return Response.json({ ok: true });
}
