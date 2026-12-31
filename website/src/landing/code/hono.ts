//# start
import { Hono } from 'hono';
import { fetchWebhookHandler } from 'meta-cloud-api';

const app = new Hono();
const whatsapp = fetchWebhookHandler(config);

whatsapp.processor.onText(async (wa, { message }) => {
    await wa.messages.text({ to: message.from!, body: 'Got it.' });
});

app.all('/webhook', (c) => whatsapp.webhook(c.req.raw));

export default app;
//# end
