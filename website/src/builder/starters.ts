import type { FlowDraft } from './flow.ts';
import type { ButtonDraft, TemplateDraft } from './template.ts';

interface Starter<T> {
    id: string;
    label: string;
    /** Business that sends it in the preview. */
    business: string;
    draft: T;
}

const auth = { warning: true, minutes: 10, button: 'Copy code' };
const quick = (text: string): ButtonDraft => ({ type: 'QUICK_REPLY', text, value: '', sample: '' });

export const templateStarters: Starter<TemplateDraft>[] = [
    {
        id: 'delivery',
        label: 'Delivery update',
        business: 'Northside Parcel',
        draft: {
            name: 'delivery_today',
            category: 'UTILITY',
            language: 'en_US',
            header: { type: 'text', text: 'Arriving today' },
            body: 'Hi {{first_name}}, order *{{order}}* is out for delivery and arrives between {{window}} today.',
            footer: '',
            buttons: [
                quick('Leave it at my door'),
                quick('I’m not home'),
                { type: 'URL', text: 'Track the van', value: 'https://example.com/track/{{1}}', sample: '4821' },
            ],
            samples: { first_name: 'Ana', order: '#4821', window: '14:00 and 16:00' },
            auth,
        },
    },
    {
        id: 'reminder',
        label: 'Appointment reminder',
        business: 'Vale Clinic',
        draft: {
            name: 'appointment_reminder',
            category: 'UTILITY',
            language: 'en_US',
            header: { type: 'none', text: '' },
            body: 'Hi {{first_name}}, you have an appointment with {{doctor}} on {{day}} at {{time}}.\n\nCan you make it?',
            footer: 'Vale Clinic, 12 Harbour Street',
            buttons: [quick('Yes, I’ll be there'), quick('Change the time')],
            samples: { first_name: 'Sam', doctor: 'Dr. Okafor', day: 'Friday', time: '09:30' },
            auth,
        },
    },
    {
        id: 'offer',
        label: 'Offer with a code',
        business: 'Bloom Street',
        draft: {
            name: 'spring_offer',
            category: 'MARKETING',
            language: 'en_US',
            header: { type: 'image', text: '' },
            body: 'Tulips are in, {{first_name}}! 🌷\n\nTake *20% off* any bouquet until Sunday.',
            footer: 'Reply STOP to opt out',
            buttons: [
                { type: 'COPY_CODE', text: '', value: 'TULIP20', sample: '' },
                { type: 'URL', text: 'Shop bouquets', value: 'https://example.com/tulips', sample: '' },
            ],
            samples: { first_name: 'Mina' },
            auth,
        },
    },
    {
        id: 'code',
        label: 'Login code',
        business: 'Fieldnote',
        draft: {
            name: 'login_code',
            category: 'AUTHENTICATION',
            language: 'en_US',
            header: { type: 'none', text: '' },
            body: '',
            footer: '',
            buttons: [],
            samples: {},
            auth,
        },
    },
    {
        id: 'invoice',
        label: 'Invoice',
        business: 'Harbour Studio',
        draft: {
            name: 'invoice_ready',
            category: 'UTILITY',
            language: 'en_US',
            header: { type: 'document', text: '' },
            body: 'Hi {{first_name}}, your invoice for {{month}} is attached. The total is {{amount}}, due on {{due}}.',
            footer: '',
            buttons: [
                { type: 'URL', text: 'Pay online', value: 'https://example.com/pay/{{1}}', sample: 'INV-2093' },
                { type: 'PHONE_NUMBER', text: 'Call billing', value: '+15551234567', sample: '' },
            ],
            samples: { first_name: 'Leo', month: 'March', amount: '$240.00', due: 'April 14' },
            auth,
        },
    },
];

export const flowStarters: Starter<FlowDraft>[] = [
    {
        id: 'booking',
        label: 'Table booking',
        business: 'Corner Table',
        draft: {
            name: 'Table booking',
            category: 'APPOINTMENT_BOOKING',
            message: 'Pick a day and time and we’ll hold a table for you.',
            button: 'Book a table',
            screens: [
                {
                    title: 'Book a table',
                    button: 'Continue',
                    fields: [
                        {
                            kind: 'heading',
                            label: 'When should we expect you?',
                            required: false,
                            input: 'text',
                            options: [],
                        },
                        { kind: 'date', label: 'Date', required: true, input: 'text', options: [] },
                        {
                            kind: 'dropdown',
                            label: 'Time',
                            required: true,
                            input: 'text',
                            options: ['18:00', '19:00', '20:30'],
                        },
                        {
                            kind: 'radio',
                            label: 'Seating',
                            required: true,
                            input: 'text',
                            options: ['Indoor', 'Terrace'],
                        },
                    ],
                },
                {
                    title: 'Your details',
                    button: 'Book table',
                    fields: [
                        { kind: 'input', label: 'Name', required: true, input: 'text', options: [] },
                        { kind: 'area', label: 'Anything to know?', required: false, input: 'text', options: [] },
                    ],
                },
            ],
        },
    },
    {
        id: 'live',
        label: 'Live times',
        business: 'Fade & Co',
        draft: {
            name: 'Haircut booking',
            category: 'APPOINTMENT_BOOKING',
            message: 'Pick a day and we’ll show you the times that are still free.',
            button: 'Book a cut',
            screens: [
                {
                    title: 'Book a cut',
                    button: 'See free times',
                    fields: [
                        { kind: 'date', label: 'Date', required: true, input: 'text', options: [] },
                        {
                            kind: 'radio',
                            label: 'Barber',
                            required: true,
                            input: 'text',
                            options: ['Anyone', 'Mina', 'Leo'],
                        },
                    ],
                },
                {
                    title: 'Free times',
                    button: 'Book this time',
                    fields: [
                        {
                            kind: 'radio',
                            label: 'Time',
                            required: true,
                            input: 'text',
                            options: ['10:00', '11:30', '15:00'],
                            live: true,
                        },
                        { kind: 'input', label: 'Name', required: true, input: 'text', options: [] },
                    ],
                },
            ],
        },
    },
    {
        id: 'feedback',
        label: 'Feedback',
        business: 'Northside Parcel',
        draft: {
            name: 'Delivery feedback',
            category: 'SURVEY',
            message: 'Your parcel has arrived. How did we do?',
            button: 'Rate the delivery',
            screens: [
                {
                    title: 'Your delivery',
                    button: 'Send feedback',
                    fields: [
                        {
                            kind: 'radio',
                            label: 'How was it?',
                            required: true,
                            input: 'text',
                            options: ['Great', 'Fine', 'Not good'],
                        },
                        {
                            kind: 'checkbox',
                            label: 'What went well?',
                            required: false,
                            input: 'text',
                            options: ['On time', 'Friendly courier', 'Careful handling'],
                        },
                        { kind: 'area', label: 'Tell us more', required: false, input: 'text', options: [] },
                    ],
                },
            ],
        },
    },
    {
        id: 'support',
        label: 'Support request',
        business: 'Fieldnote',
        draft: {
            name: 'Support request',
            category: 'CUSTOMER_SUPPORT',
            message: 'Tell us what happened and the right person will pick it up.',
            button: 'Open a request',
            screens: [
                {
                    title: 'What do you need',
                    button: 'Continue',
                    fields: [
                        {
                            kind: 'dropdown',
                            label: 'Topic',
                            required: true,
                            input: 'text',
                            options: ['Billing', 'Login', 'Something is broken'],
                        },
                        { kind: 'area', label: 'What happened?', required: true, input: 'text', options: [] },
                    ],
                },
                {
                    title: 'How to reach you',
                    button: 'Send request',
                    fields: [
                        { kind: 'input', label: 'Email', required: true, input: 'email', options: [] },
                        {
                            kind: 'optin',
                            label: 'You can contact me about this request',
                            required: true,
                            input: 'text',
                            options: [],
                        },
                    ],
                },
            ],
        },
    },
    {
        id: 'quote',
        label: 'Quote request',
        business: 'Harbour Studio',
        draft: {
            name: 'Quote request',
            category: 'LEAD_GENERATION',
            message: 'Answer three questions and we’ll send a price today.',
            button: 'Get a quote',
            screens: [
                {
                    title: 'Your project',
                    button: 'Request a quote',
                    fields: [
                        {
                            kind: 'text',
                            label: 'It takes about a minute.',
                            required: false,
                            input: 'text',
                            options: [],
                        },
                        {
                            kind: 'checkbox',
                            label: 'What do you need?',
                            required: true,
                            input: 'text',
                            options: ['Photos', 'Video', 'Editing'],
                        },
                        { kind: 'date', label: 'Shoot date', required: true, input: 'text', options: [] },
                        { kind: 'input', label: 'Budget', required: false, input: 'number', options: [] },
                    ],
                },
            ],
        },
    },
];
