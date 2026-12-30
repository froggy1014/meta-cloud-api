import type WhatsApp from 'meta-cloud-api';
import type { WebhookProcessor } from 'meta-cloud-api';

declare const wa: WhatsApp;
declare const webhook: WebhookProcessor;
declare const customer: string;

//# start
//# send
await wa.messages.template({
    to: customer,
    body: {
        name: 'order_out_for_delivery',
        language: { code: 'en_US', policy: 'deterministic' },
    },
});
//# none

//# hook
webhook.onButton(async (wa, { message }) => {
    const to = message.from!;

    if (message.button.text === 'Where is it?') {
        //# where
        await wa.messages.location({
            to,
            body: {
                latitude: 37.5512,
                longitude: 126.9882,
                name: 'Courier',
                address: '1.2 km away',
            },
        });
        //# hook
    } else {
        //# door
        await wa.messages.reaction({ to, messageId: message.id, emoji: '👍' });
        await wa.messages.text({ to, body: 'The courier will leave it at your door.' });
        //# hook
    }
});
//# end
