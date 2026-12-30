import type { WebhookProcessor } from 'meta-cloud-api';

declare const webhook: WebhookProcessor;

//# start
//# photo
webhook.onText(async (wa, { message }) => {
    const to = message.from!;

    await wa.messages.image({
        to,
        body: {
            link: 'https://bloomstreet.example/today.jpg',
            caption: 'Fresh this morning: lilies and orchids.',
        },
    });
    await wa.messages.interactiveReplyButtons({
        to,
        body: {
            type: 'button',
            body: { text: 'Shall I keep a bunch for you?' },
            action: {
                buttons: [
                    { type: 'reply', reply: { id: 'order', title: 'Order a bunch' } },
                    { type: 'reply', reply: { id: 'hours', title: 'Opening hours' } },
                ],
            },
        },
    });
});
//# none

//# hook
webhook.onInteractive(async (wa, { message }) => {
    const to = message.from!;
    const answer = message.interactive;

    if (answer.type === 'button_reply' && answer.button_reply.id === 'order') {
        //# order
        await wa.messages.interactiveCtaUrl({
            to,
            body: {
                type: 'cta_url',
                body: { text: 'Pay online and pick it up after 14:00.' },
                action: {
                    name: 'cta_url',
                    parameters: {
                        display_text: 'Pay for the bouquet',
                        url: 'https://bloomstreet.example/pay',
                    },
                },
            },
        });
        //# hook
    } else {
        //# hours
        await wa.messages.text({ to, body: 'Open today until 19:00.' });
        //# hook
    }
});
//# end
