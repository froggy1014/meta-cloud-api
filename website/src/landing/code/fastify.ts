//# start
import Fastify from 'fastify';
import { fastifyWebhookHandler } from 'meta-cloud-api';

const app = Fastify();
await app.register(import('fastify-raw-body'), { field: 'rawBody', global: true, encoding: 'utf8' });

const whatsapp = fastifyWebhookHandler(config);

whatsapp.processor.onText(async (wa, { message }) => {
    await wa.messages.text({ to: message.from!, body: 'Got it.' });
});

app.route({ method: ['GET', 'POST'], url: '/webhook', handler: whatsapp.webhook });
//# end
