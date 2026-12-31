import type { ProcessedMessage, ProcessedStatus } from 'meta-cloud-api';
import { bot } from './bot';
import { previewOf } from './preview';
import { store } from './store';
import type { Status } from './types';
import { processor } from './whatsapp';

/** Runs for every message, of any type: keep it, then let the bot answer if it has the chat. */
processor.onMessagePreProcess(async (wa, { message, profileName }: ProcessedMessage) => {
    const from = message.from;
    if (!from) return;
    // The body sits under the name of the type. Only some types can have a context.
    const { [message.type]: body = {}, context } = message as any;
    const at = Date.now();
    const isReaction = message.type === 'reaction';

    await store.addMessage(from, {
        id: message.id,
        from: 'customer',
        at,
        type: message.type,
        body,
        contextId: context?.id,
    });
    await store.saveContact(from, {
        ...(profileName && { name: profileName }),
        lastAt: at,
        lastInboundAt: at,
        ...(!isReaction && { preview: previewOf({ type: message.type, body }), unread: 1 }),
    });
    if (isReaction || (await store.contact(from))?.bot === false) return;

    try {
        await bot(wa, { ...message, from });
    } catch (error) {
        console.error('[bot]', error instanceof Error ? error.message : error);
    }
});

processor.onStatus(async (_wa, { status }: ProcessedStatus) => {
    const problem = status.errors?.[0];
    await store.setStatus(
        status.recipient_id ?? '',
        status.id,
        status.status as Status,
        problem && (problem.error_data?.details ?? problem.title),
    );
});

export { processor };
