//# start
// app/api/webhook/route.ts
import { nextjsAppWebhookHandler } from 'meta-cloud-api';

const whatsapp = nextjsAppWebhookHandler(config);

whatsapp.processor.onText(async (wa, { message }) => {
    await wa.messages.text({ to: message.from!, body: 'Got it.' });
});

export const { GET, POST } = whatsapp;
//# end
