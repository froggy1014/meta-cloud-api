//# start
import { Hono } from 'hono';
import { honoWebhookHandler } from 'meta-cloud-api';

const app = new Hono();
const whatsapp = honoWebhookHandler(config);

whatsapp.processor.onText(async (wa, { message }) => {
    await wa.messages.text({ to: message.from!, body: 'Got it.' });
});

app.all('/webhook', whatsapp.webhook);

export default app;
//# end
