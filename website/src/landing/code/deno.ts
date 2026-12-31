//# start
import { fetchWebhookHandler } from 'npm:meta-cloud-api';

const whatsapp = fetchWebhookHandler(config);

whatsapp.processor.onText(async (wa, { message }) => {
    await wa.messages.text({ to: message.from!, body: 'Got it.' });
});

Deno.serve(whatsapp.webhook);
//# end
