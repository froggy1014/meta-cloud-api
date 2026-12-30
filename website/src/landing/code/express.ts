//# start
import express from 'express';
import { expressWebhookHandler } from 'meta-cloud-api';

const app = express();
app.use(express.json({ verify: (req, _res, raw) => Object.assign(req, { rawBody: raw.toString() }) }));

const whatsapp = expressWebhookHandler(config);

whatsapp.processor.onText(async (wa, { message }) => {
    await wa.messages.text({ to: message.from!, body: 'Got it.' });
});

app.get('/webhook', whatsapp.GET);
app.post('/webhook', whatsapp.POST);
//# end
