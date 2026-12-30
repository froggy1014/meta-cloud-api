import type WhatsApp from 'meta-cloud-api';
import type { WebhookProcessor } from 'meta-cloud-api';

declare const wa: WhatsApp;
declare const webhook: WebhookProcessor;
declare const guest: string;

//# start
//# send
await wa.messages.interactiveReplyButtons({
    to: guest,
    body: {
        type: 'button',
        body: { text: 'Table for 2, Friday at 19:00. Still coming?' },
        action: {
            buttons: [
                { type: 'reply', reply: { id: 'yes', title: 'Confirm' } },
                { type: 'reply', reply: { id: 'move', title: 'Change time' } },
            ],
        },
    },
});
//# none

//# hook
webhook.onInteractive(async (wa, { message }) => {
    const to = message.from!;
    const answer = message.interactive;

    if (answer.type === 'list_reply') {
        //# moved
        const { title } = answer.list_reply;
        await wa.messages.text({ to, body: `Moved to ${title}. See you Friday.` });
        //# hook
    } else if (answer.type === 'button_reply' && answer.button_reply.id === 'yes') {
        //# yes
        await wa.messages.text({ to, body: 'Confirmed. See you Friday.' });
        //# hook
    } else {
        //# move
        await wa.messages.interactiveList({
            to,
            body: {
                type: 'list',
                body: { text: 'Which time works for you?' },
                action: {
                    button: 'See times',
                    sections: [{ title: 'Friday', rows: openTables }],
                },
            },
        });
        //# hook
    }
});
//# end

declare const openTables: { id: string; title: string }[];
