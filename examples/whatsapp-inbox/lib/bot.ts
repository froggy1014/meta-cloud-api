import type WhatsApp from 'meta-cloud-api';
import type { WhatsAppMessage } from 'meta-cloud-api';
import { business } from './business';
import { askClaude } from './claude';
import { store } from './store';
import { addressOf } from './whatsapp';

const PERSON = { id: 'person', title: 'Talk to a person' };
const WANTS_PERSON = /\b(person|human|agent|someone|staff)\b/i;

/** Your bot. Runs for every message, in the demo and in production, until a person takes over. */
export async function bot(wa: WhatsApp, message: WhatsAppMessage & { from: string }) {
    const to = message.from;
    // Nice to have: without it the answer still has to go out.
    await wa.messages.showTypingIndicator({ messageId: message.id }).catch(() => {});

    if (message.type === 'interactive') {
        const answer = message.interactive;
        const choice =
            answer.type === 'list_reply'
                ? answer.list_reply.id
                : answer.type === 'button_reply'
                  ? answer.button_reply.id
                  : undefined;
        if (choice === PERSON.id) return handOver(wa, to);
        const topic = business.topics.find(({ id }) => id === choice);
        return topic ? answerTopic(wa, to, topic.answer) : sendMenu(wa, to, business.greeting);
    }

    if (message.type !== 'text') return sendMenu(wa, to, 'I can only read text. Pick a topic, or talk to a person.');

    const text = message.text.body;
    if (WANTS_PERSON.test(text)) return handOver(wa, to);

    const reply = await askClaude(await store.messages(to));
    // Claude takes a few seconds: a person may have answered in the meantime.
    if ((await store.contact(to))?.bot === false) return;
    if (reply) await wa.messages.text({ ...addressOf(to), body: reply });
    else await sendMenu(wa, to, business.greeting);
}

/** The bot stays quiet from here on; the inbox shows the chat as waiting for a person. */
async function handOver(wa: WhatsApp, to: string) {
    await store.saveContact(to, { bot: false });
    await wa.messages.text({ ...addressOf(to), body: 'Of course. Someone from our team answers you here.' });
}

async function answerTopic(wa: WhatsApp, to: string, text: string) {
    await wa.messages.interactiveReplyButtons({
        ...addressOf(to),
        body: {
            type: 'button',
            body: { text },
            action: {
                buttons: [
                    { type: 'reply', reply: { id: 'topics', title: 'Something else' } },
                    { type: 'reply', reply: PERSON },
                ],
            },
        },
    });
}

async function sendMenu(wa: WhatsApp, to: string, text: string) {
    const rows = [...business.topics.map(({ id, title }) => ({ id, title })), PERSON];
    await wa.messages.interactiveList({
        ...addressOf(to),
        body: {
            type: 'list',
            body: { text },
            action: { button: 'See topics', sections: [{ title: 'Topics', rows }] },
        },
    });
}
