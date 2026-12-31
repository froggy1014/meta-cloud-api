import { randomUUID } from 'node:crypto';
import { WebhookProcessor } from 'meta-cloud-api';
import { isDemo } from './env';
import { previewOf } from './preview';
import { store } from './store';
import type { Message } from './types';

/** Demo mode: what Meta would answer. Nothing leaves this server. */
async function fakeGraphApi(_input: unknown, init?: RequestInit): Promise<Response> {
    const { to, status } = JSON.parse(String(init?.body ?? '{}'));
    if (status) return Response.json({ success: true });
    return Response.json({
        messaging_product: 'whatsapp',
        contacts: [{ input: to, wa_id: to }],
        messages: [{ id: `wamid.demo.${randomUUID()}` }],
    });
}

/** Every message the SDK sends lands in the inbox, whoever sent it and whatever its type. */
export const recordingFetch: typeof fetch = async (input, init) => {
    const response = await (isDemo ? fakeGraphApi(input, init) : fetch(input, init));
    if (response.ok && typeof init?.body === 'string' && init.body.startsWith('{')) {
        const sent = JSON.parse(init.body);
        const id = (await response.clone().json())?.messages?.[0]?.id;
        if (id && sent.to && sent.type) {
            const message: Message = {
                id,
                from: 'business',
                at: Date.now(),
                type: sent.type,
                body: sent[sent.type],
                contextId: sent.context?.message_id,
                status: isDemo ? 'read' : 'sent',
            };
            await store.addMessage(sent.to, message);
            await store.saveContact(
                sent.to,
                sent.type === 'reaction' ? { lastAt: message.at } : { lastAt: message.at, preview: previewOf(message) },
            );
        }
    }
    return response;
};

export const processor = new WebhookProcessor({
    accessToken: process.env.CLOUD_API_ACCESS_TOKEN || 'demo',
    phoneNumberId: Number(process.env.WA_PHONE_NUMBER_ID || 100000000000001),
    businessAcctId: process.env.WA_BUSINESS_ACCOUNT_ID,
    webhookVerificationToken: process.env.WEBHOOK_VERIFICATION_TOKEN,
    // Meta repeats a webhook it is not sure about.
    dedupe: { store },
    fetch: recordingFetch,
});

export const wa = processor.getClient();
