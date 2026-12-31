//# start
// src/pages/webhook.ts
import type { APIRoute } from 'astro';
import { fetchWebhookHandler } from 'meta-cloud-api';

const whatsapp = fetchWebhookHandler(config);

whatsapp.processor.onText(async (wa, { message }) => {
    await wa.messages.text({ to: message.from!, body: 'Got it.' });
});

export const prerender = false;
export const ALL: APIRoute = ({ request }) => whatsapp.webhook(request);
//# end
