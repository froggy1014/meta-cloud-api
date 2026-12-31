import { AsyncLocalStorage } from 'node:async_hooks';
import type { ProcessedMessage, ProcessedStatus } from 'meta-cloud-api';
import { after } from 'next/server';
import { bot } from './bot';
import { isDemo } from './env';
import { previewOf } from './preview';
import { store } from './store';
import type { Status } from './types';
import { processor } from './whatsapp';

/** One account can have several numbers and send the messages of all of them here. */
const isOurs = (phoneNumberId: string) => isDemo || phoneNumberId === process.env.WA_PHONE_NUMBER_ID;

/** What went wrong while handling a webhook. The SDK only logs errors of handlers. */
const failure = new AsyncLocalStorage<{ error?: unknown }>();
const orFail =
    <Args extends unknown[]>(handler: (...args: Args) => Promise<void>) =>
    async (...args: Args) => {
        try {
            await handler(...args);
        } catch (error) {
            const current = failure.getStore();
            if (current) current.error = error;
        }
    };

/** Answers 500 when something was not saved, so that Meta sends the webhook again. */
export async function receive(request: Request): Promise<Response> {
    const current: { error?: unknown } = {};
    const { status } = await failure.run(current, () => processor.processWebhook(request));
    if (!current.error) return new Response('OK', { status });
    console.error('[webhook]', current.error instanceof Error ? current.error.message : current.error);
    return new Response('Not saved', { status: 500 });
}

/** Runs for every message, of any type: keep it, then let the bot answer if it has the chat. */
processor.onMessagePreProcess(
    orFail(async (wa, { message, profileName, phoneNumberId }: ProcessedMessage) => {
        // People with a username can write without showing their phone number.
        const from = message.from || message.from_user_id;
        if (!from || !isOurs(phoneNumberId)) return;
        // The body sits under the name of the type. Only some types can have a context.
        const { [message.type]: body = {}, context } = message as any;
        const now = Date.now();
        // Meta delivers late after an outage, and the 24 hours count from the time it was written.
        const at = Math.min(now, Number(message.timestamp) * 1000 || now);
        const isReaction = message.type === 'reaction';

        const known = await store.contact(from);
        // Before the message: if saving that fails, the retry does all of it again.
        await store.saveContact(from, {
            ...(profileName && { name: profileName }),
            lastAt: now,
            lastInboundAt: Math.max(at, known?.lastInboundAt ?? 0),
            ...(!isReaction && { preview: previewOf({ type: message.type, body }) }),
        });
        const isNew = await store.addMessage(from, {
            id: message.id,
            from: 'customer',
            at,
            type: message.type,
            body,
            contextId: context?.id,
        });
        if (!isNew || isReaction) return;
        // A wrong count must not stop the answer.
        await store.saveContact(from, { unread: 1 }).catch(() => {});
        if (known?.bot === false) return;

        const answer = () =>
            bot(wa, { ...message, from }).catch((error) =>
                console.error('[bot]', error instanceof Error ? error.message : error),
            );
        // Meta wants a quick answer and repeats slow webhooks. The demo waits, to show "typing…".
        if (isDemo) await answer();
        else after(answer);
    }),
);

processor.onStatus(
    orFail(async (_wa, { status, phoneNumberId }: ProcessedStatus) => {
        if (!isOurs(phoneNumberId)) return;
        const problem = status.errors?.[0];
        const { recipient_id, recipient_user_id } = status as { recipient_id?: string; recipient_user_id?: string };
        for (const id of [recipient_id, recipient_user_id]) {
            if (!id) continue;
            await store.setStatus(
                id,
                status.id,
                status.status as Status,
                problem && (problem.error_data?.details ?? problem.title),
            );
        }
    }),
);
