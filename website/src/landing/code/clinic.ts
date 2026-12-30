import type WhatsApp from 'meta-cloud-api';
import type { WebhookProcessor } from 'meta-cloud-api';

declare const wa: WhatsApp;
declare const webhook: WebhookProcessor;
declare const patient: string;

//# start
//# send
await wa.messages.template({
    to: patient,
    body: {
        name: 'results_ready',
        language: { code: 'en_US', policy: 'deterministic' },
    },
});
//# none

//# hook
webhook.onButton(async (wa, { message }) => {
    const to = message.from!;

    if (message.button.text === 'Send the report') {
        //# report
        await wa.messages.document({
            to,
            body: {
                link: 'https://clinic.example/report.pdf',
                filename: 'Report.pdf',
            },
        });
        //# hook
    } else {
        //# call
        await wa.messages.interactive({
            to,
            body: {
                type: 'call_permission_request',
                body: { text: 'Can we call you about your results?' },
                action: { name: 'call_permission_request' },
            },
        });
        //# hook
    }
});
//# end
