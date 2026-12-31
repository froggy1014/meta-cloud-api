//# start
import Fastify from 'fastify';
import { fetchWebhookHandler, toNodeHandler } from 'meta-cloud-api';

const app = Fastify();
const whatsapp = fetchWebhookHandler(config);

whatsapp.processor.onText(async (wa, { message }) => {
    await wa.messages.text({ to: message.from!, body: 'Got it.' });
});

const webhook = toNodeHandler(whatsapp.webhook);
app.register(async (scope) => {
    // Leave the body unread for the signature check
    scope.removeAllContentTypeParsers();
    scope.addContentTypeParser('*', (_request, _payload, done) => done(null));
    scope.all('/webhook', (request, reply) => {
        reply.hijack();
        return webhook(request.raw, reply.raw);
    });
});
//# end
