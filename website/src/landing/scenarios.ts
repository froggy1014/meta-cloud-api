import { parseSample } from './code';
import booking from './code/booking.ts?raw';
import clinic from './code/clinic.ts?raw';
import delivery from './code/delivery.ts?raw';
import florist from './code/florist.ts?raw';
import support from './code/support.ts?raw';

export interface Reply {
    title: string;
    /** Step in the sample that handles this reply. */
    step: string;
    /** Webhook type Meta sends for this reply. */
    event: string;
}

/** One message from the business. Each kind is drawn by the matching wa-ui component. */
export type BotMessage =
    | { kind: 'text'; text: string }
    | { kind: 'buttons'; text: string; replies: Reply[] }
    | { kind: 'template'; text: string; footer?: string; replies: Reply[] }
    | { kind: 'list'; text: string; button: string; section: string; replies: Reply[] }
    | { kind: 'location'; name: string; address: string; latitude: number; longitude: number }
    | { kind: 'image'; src: string; alt: string; caption: string }
    | { kind: 'cta'; text: string; label: string }
    | { kind: 'document'; file: string; size: string }
    | { kind: 'call'; name: string }
    | { kind: 'reaction'; emoji: string }
    | { kind: 'system'; text: string };

export interface Scenario {
    id: keyof typeof samples;
    name: string;
    photo: string;
    /** Clock time of the first message, in minutes after midnight. */
    time: number;
    /** What the customer wrote first, when the customer starts the chat. */
    opening?: string;
    first: { step: string; messages: BotMessage[] };
    answers: Record<string, BotMessage[]>;
}

/** What the API call behind each message is, as the traffic log shows it. */
export const calls: Record<BotMessage['kind'], [endpoint: string, type: string]> = {
    text: ['POST /messages', 'text'],
    buttons: ['POST /messages', 'interactive'],
    template: ['POST /messages', 'template'],
    list: ['POST /messages', 'interactive'],
    location: ['POST /messages', 'location'],
    image: ['POST /messages', 'image'],
    cta: ['POST /messages', 'interactive'],
    document: ['POST /messages', 'document'],
    call: ['POST /messages', 'interactive'],
    reaction: ['POST /messages', 'reaction'],
    system: ['POST /thread_control', 'pass'],
};

export const samples = {
    booking: parseSample(booking),
    delivery: parseSample(delivery),
    florist: parseSample(florist),
    support: parseSample(support),
    clinic: parseSample(clinic),
};

/** Initials on one of WhatsApp's avatar colours, for businesses without a photo. */
const initials = (text: string, colour: string) =>
    `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 98 98"><rect width="98" height="98" fill="${colour}"/><text x="49" y="61" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="600" font-size="34" fill="#fff">${text}</text></svg>`,
    )}`;

export const scenarios: Scenario[] = [
    {
        id: 'booking',
        name: 'Corner Table',
        photo: '/demo/restaurant.webp',
        time: 19 * 60 + 2,
        first: {
            step: 'send',
            messages: [
                {
                    kind: 'buttons',
                    text: 'Table for 2, Friday at 19:00. Still coming?',
                    replies: [
                        { title: 'Confirm', step: 'yes', event: 'button_reply' },
                        { title: 'Change time', step: 'move', event: 'button_reply' },
                    ],
                },
            ],
        },
        answers: {
            yes: [{ kind: 'text', text: 'Confirmed. See you Friday.' }],
            move: [
                {
                    kind: 'list',
                    text: 'Which time works for you?',
                    button: 'See times',
                    section: 'Friday',
                    replies: ['18:00', '20:30', '21:00'].map((title) => ({
                        title,
                        step: 'moved',
                        event: 'list_reply',
                    })),
                },
            ],
            moved: [{ kind: 'text', text: 'Moved to {reply}. See you Friday.' }],
        },
    },
    {
        id: 'delivery',
        name: 'Northside Parcel',
        photo: initials('NP', '#7f66ff'),
        time: 18 * 60 + 47,
        first: {
            step: 'send',
            messages: [
                {
                    kind: 'template',
                    text: 'Your order is out for delivery and arrives today.',
                    replies: [
                        { title: 'Where is it?', step: 'where', event: 'button' },
                        { title: 'Leave it at my door', step: 'door', event: 'button' },
                    ],
                },
            ],
        },
        answers: {
            where: [
                {
                    kind: 'location',
                    name: 'Courier',
                    address: '1.2 km away',
                    latitude: 37.5512,
                    longitude: 126.9882,
                },
            ],
            door: [
                { kind: 'reaction', emoji: '👍' },
                { kind: 'text', text: 'The courier will leave it at your door.' },
            ],
        },
    },
    {
        id: 'florist',
        name: 'Bloom Street',
        photo: '/demo/florist.webp',
        time: 11 * 60 + 20,
        opening: 'Hi! What do you have today?',
        first: {
            step: 'photo',
            messages: [
                {
                    kind: 'image',
                    src: '/demo/bouquet.webp',
                    alt: 'A florist holding a wrapped bouquet of lilies and orchids',
                    caption: 'Fresh this morning: lilies and orchids.',
                },
                {
                    kind: 'buttons',
                    text: 'Shall I keep a bunch for you?',
                    replies: [
                        { title: 'Order a bunch', step: 'order', event: 'button_reply' },
                        { title: 'Opening hours', step: 'hours', event: 'button_reply' },
                    ],
                },
            ],
        },
        answers: {
            order: [{ kind: 'cta', text: 'Pay online and pick it up after 14:00.', label: 'Pay for the bouquet' }],
            hours: [{ kind: 'text', text: 'Open today until 19:00.' }],
        },
    },
    {
        id: 'support',
        name: 'Fieldnote Support',
        photo: initials('FS', '#028377'),
        time: 10 * 60 + 5,
        opening: 'Hi, I was charged twice this month',
        first: {
            step: 'text',
            messages: [
                {
                    kind: 'buttons',
                    text: 'Sorry about that. Check it, or talk to a person?',
                    replies: [
                        { title: 'Check the charge', step: 'check', event: 'button_reply' },
                        { title: 'Talk to a person', step: 'person', event: 'button_reply' },
                    ],
                },
            ],
        },
        answers: {
            check: [{ kind: 'text', text: 'Found it. A refund is on its way.' }],
            person: [
                { kind: 'text', text: 'Connecting you to our team.' },
                { kind: 'system', text: 'A person has taken over this chat' },
            ],
        },
    },
    {
        id: 'clinic',
        name: 'Vale Clinic',
        photo: initials('VC', '#007bfc'),
        time: 9 * 60 + 30,
        first: {
            step: 'send',
            messages: [
                {
                    kind: 'template',
                    text: 'Your results are ready.',
                    footer: 'Vale Clinic, Harbour Road',
                    replies: [
                        { title: 'Send the report', step: 'report', event: 'button' },
                        { title: 'Call me instead', step: 'call', event: 'button' },
                    ],
                },
            ],
        },
        answers: {
            report: [{ kind: 'document', file: 'Report.pdf', size: '143 kB' }],
            call: [{ kind: 'call', name: 'Vale Clinic' }],
        },
    },
];
