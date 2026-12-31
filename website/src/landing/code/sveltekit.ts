//# start
// src/routes/webhook/+server.ts
import type { RequestEvent } from '@sveltejs/kit';
import { fetchWebhookHandler } from 'meta-cloud-api';

const whatsapp = fetchWebhookHandler(config);

whatsapp.processor.onText(async (wa, { message }) => {
    await wa.messages.text({ to: message.from!, body: 'Got it.' });
});

export const GET = ({ request }: RequestEvent) => whatsapp.webhook(request);
export const POST = GET;
//# end
