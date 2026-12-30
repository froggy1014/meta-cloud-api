import type { WebhookProcessor } from 'meta-cloud-api';

declare const webhook: WebhookProcessor;

//# start
//# text
webhook.onText(async (wa, { message }) => {
    await wa.messages.interactiveReplyButtons({
        to: message.from!,
        body: {
            type: 'button',
            body: { text: 'Sorry about that. Check it, or talk to a person?' },
            action: {
                buttons: [
                    { type: 'reply', reply: { id: 'check', title: 'Check the charge' } },
                    { type: 'reply', reply: { id: 'person', title: 'Talk to a person' } },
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

    if (answer.type === 'button_reply' && answer.button_reply.id === 'person') {
        //# person
        await wa.messages.text({ to, body: 'Connecting you to our team.' });
        await wa.threadControl.pass({
            to,
            control_pass: { target_role: 'customer_service' },
        });
        //# hook
    } else {
        //# check
        await wa.messages.text({ to, body: 'Found it. A refund is on its way.' });
        //# hook
    }
});
//# end
