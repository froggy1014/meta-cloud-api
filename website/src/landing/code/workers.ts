//# start
import { fetchWebhookHandler } from 'meta-cloud-api';

export default {
    fetch(request: Request, env: Env) {
        // Cached per phone number, so this is the same instance every time.
        const whatsapp = fetchWebhookHandler(configFrom(env));

        whatsapp.processor.onText(async (wa, { message }) => {
            await wa.messages.text({ to: message.from!, body: 'Got it.' });
        });

        return whatsapp.webhook(request);
    },
};
//# end
