//# start
import { fetchWebhookHandler } from 'meta-cloud-api';

const whatsapp = fetchWebhookHandler(config);

whatsapp.processor.onText(async (wa, { message }) => {
    await wa.messages.text({ to: message.from!, body: 'Got it.' });
});

Bun.serve({
    routes: { '/webhook': whatsapp.webhook },
});
//# end
