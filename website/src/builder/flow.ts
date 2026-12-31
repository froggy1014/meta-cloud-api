/** A Flow as the builder edits it, its checks, and the Flow JSON it becomes. */
import type { FlowDefinition } from '../components/ui/whatsapp/flow-screen.tsx';
import type { Problem } from './template.ts';

export const FLOW_VERSION = '7.3';

export const FLOW_CATEGORIES = [
    ['APPOINTMENT_BOOKING', 'Appointment booking', 'AppointmentBooking'],
    ['LEAD_GENERATION', 'Lead generation', 'LeadGeneration'],
    ['CONTACT_US', 'Contact us', 'ContactUs'],
    ['CUSTOMER_SUPPORT', 'Customer support', 'CustomerSupport'],
    ['SURVEY', 'Survey', 'Survey'],
    ['SIGN_UP', 'Sign up', 'SignUp'],
    ['OTHER', 'Other', 'Other'],
] as const;

export const FIELD_KINDS = {
    heading: { label: 'Heading', type: 'TextSubheading', max: 80 },
    text: { label: 'Text', type: 'TextBody', max: 4096 },
    input: { label: 'Short answer', type: 'TextInput', max: 20 },
    area: { label: 'Long answer', type: 'TextArea', max: 20 },
    date: { label: 'Date', type: 'DatePicker', max: 40 },
    dropdown: { label: 'Dropdown', type: 'Dropdown', max: 20 },
    radio: { label: 'Pick one', type: 'RadioButtonsGroup', max: 30 },
    checkbox: { label: 'Pick several', type: 'CheckboxGroup', max: 30 },
    optin: { label: 'Agreement', type: 'OptIn', max: 120 },
} as const;

export const INPUT_TYPES = ['text', 'number', 'email', 'phone'] as const;

export type FieldKind = keyof typeof FIELD_KINDS;

export interface FieldDraft {
    kind: FieldKind;
    /** Question, or the text itself for headings and text. */
    label: string;
    required: boolean;
    input: (typeof INPUT_TYPES)[number];
    /** Choices, for dropdowns and pick-one or pick-several questions. */
    options: string[];
    /** The choices come from the business's own server when the screen opens. `options` are then only examples. */
    live?: boolean;
}

export interface ScreenDraft {
    title: string;
    fields: FieldDraft[];
    /** Label of the button at the bottom. */
    button: string;
}

export interface FlowDraft {
    name: string;
    category: (typeof FLOW_CATEGORIES)[number][0];
    /** The chat message that opens the Flow. */
    message: string;
    button: string;
    screens: ScreenDraft[];
}

export const hasOptions = (kind: FieldKind) => kind === 'dropdown' || kind === 'radio' || kind === 'checkbox';
export const isLive = (field: Pick<FieldDraft, 'kind' | 'live'>) => hasOptions(field.kind) && field.live === true;
/** Whether the Flow talks to the business's server while it is open. */
export const needsEndpoint = (draft: FlowDraft) => draft.screens.some(({ fields }) => fields.some(isLive));
/** Meta takes 50 parts on a screen, and the button is one. */
export const MAX_FIELDS = 49;
export const MAX_SCREENS = 8;
const MAX_OPTINS = 5;
export const maxOptions = (kind: FieldKind) => (kind === 'dropdown' ? 200 : 20);
export const asksSomething = (kind: FieldKind) => kind !== 'heading' && kind !== 'text';

export const emptyField = (kind: FieldKind): FieldDraft => ({
    kind,
    label: {
        heading: 'A few details',
        text: 'Tell people what happens next.',
        input: 'Name',
        area: 'Notes',
        date: 'Date',
        dropdown: 'Time',
        radio: 'Pick one',
        checkbox: 'Pick any',
        optin: 'I agree to be contacted',
    }[kind],
    required: kind !== 'area' && asksSomething(kind),
    input: 'text',
    options: hasOptions(kind) ? ['First choice', 'Second choice'] : [],
});

const slug = (text: string) =>
    text
        .normalize('NFKD')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 40);

function unique(wanted: string, taken: Set<string>, suffix: (n: number) => string): string {
    let name = wanted;
    for (let n = 2; taken.has(name); n++) name = `${wanted}_${suffix(n)}`;
    taken.add(name);
    return name;
}

/** Spreadsheet-style letters: screen ids may not contain digits. */
const letters = (n: number): string =>
    (n > 26 ? letters(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + ((n - 1) % 26));

export interface NamedField extends FieldDraft {
    /** Key of the answer. */
    name: string;
    choices: { id: string; title: string }[];
}

export interface NamedScreen extends ScreenDraft {
    id: string;
    fields: NamedField[];
}

/** Derives screen ids, answer keys and option ids from the labels, unique across the Flow. */
export function nameScreens(draft: FlowDraft): NamedScreen[] {
    // Meta reserves these. `flow_token` comes back next to the answers, errors next to the choices.
    const ids = new Set(['SUCCESS']);
    const names = new Set(['flow_token', 'error_message', 'extension_message_response']);
    return draft.screens.map((screen) => ({
        ...screen,
        id: unique(
            slug(screen.title)
                .toUpperCase()
                .replace(/[^A-Z]+/g, '_')
                .replace(/^_+|_+$/g, '') || 'SCREEN',
            ids,
            letters,
        ),
        fields: screen.fields.map((field) => {
            const taken = new Set<string>();
            const key = slug(field.label);
            return {
                ...field,
                name: asksSomething(field.kind) ? unique(/^[a-z]/.test(key) ? key : 'answer', names, String) : '',
                choices: field.options.map((title) => ({ id: unique(slug(title) || 'choice', taken, String), title })),
            };
        }),
    }));
}

export function flowJson(draft: FlowDraft): FlowDefinition {
    const screens = nameScreens(draft);
    const endpoint = needsEndpoint(draft);
    return {
        version: FLOW_VERSION,
        ...(endpoint && {
            data_api_version: '3.0',
            routing_model: Object.fromEntries(
                screens.map(({ id }, i) => [id, screens.slice(i + 1, i + 2).map((s) => s.id)]),
            ),
        }),
        screens: screens.map((screen, i) => {
            const last = i === screens.length - 1;
            const answers = screens
                .slice(0, i + 1)
                .flatMap(({ id, fields }) =>
                    fields
                        .filter((field) => field.name)
                        .map(({ name }) => [
                            name,
                            id === screen.id ? `\${form.${name}}` : `\${screen.${id}.form.${name}}`,
                        ]),
                );
            const payload = Object.fromEntries(answers);
            const live = screen.fields.filter(isLive);
            // The server fills the next screen, and checks the answers once more before the Flow closes.
            const asksServer = endpoint && (last || screens[i + 1].fields.some(isLive));
            return {
                id: screen.id,
                title: screen.title,
                ...(live.length && {
                    data: Object.fromEntries(
                        live.map(({ name, choices }) => [
                            name,
                            {
                                type: 'array',
                                items: {
                                    type: 'object',
                                    properties: { id: { type: 'string' }, title: { type: 'string' } },
                                },
                                __example__: choices,
                            },
                        ]),
                    ),
                }),
                ...(last && { terminal: true }),
                layout: {
                    type: 'SingleColumnLayout',
                    children: [
                        ...screen.fields.map((field) => {
                            const { type } = FIELD_KINDS[field.kind];
                            if (!field.name) return { type, text: field.label };
                            return {
                                type,
                                name: field.name,
                                label: field.label,
                                ...(field.kind === 'input' && { 'input-type': field.input }),
                                required: field.required,
                                ...(field.choices.length && {
                                    'data-source': isLive(field) ? `\${data.${field.name}}` : field.choices,
                                }),
                            };
                        }),
                        {
                            type: 'Footer',
                            label: screen.button,
                            'on-click-action': asksServer
                                ? { name: 'data_exchange', payload }
                                : last
                                  ? { name: 'complete', payload }
                                  : {
                                        name: 'navigate',
                                        next: { type: 'screen', name: screens[i + 1].id },
                                        payload: {},
                                    },
                        },
                    ],
                },
            };
        }),
    };
}

export function checkFlow(draft: FlowDraft): Problem[] {
    const problems: Problem[] = [];
    const text = (path: string, value: string, max: number) => {
        if (!value.trim()) problems.push({ path, message: 'Write something here' });
        else if (value.length > max) problems.push({ path, message: `Shorten it to ${max} characters` });
    };
    text('name', draft.name, 200);
    text('message', draft.message, 1024);
    text('button', draft.button, 30);
    if (!draft.screens.some((s) => s.fields.some((f) => asksSomething(f.kind)))) {
        problems.push({ path: 'screens', message: 'Ask at least one question' });
    }
    draft.screens.forEach((screen, s) => {
        text(`screens.${s}.title`, screen.title, 30);
        text(`screens.${s}.button`, screen.button, 35);
        if (screen.fields.filter(({ kind }) => kind === 'optin').length > MAX_OPTINS)
            problems.push({ path: `screens.${s}`, message: `A screen takes ${MAX_OPTINS} agreements` });
        screen.fields.forEach((field, f) => {
            const path = `screens.${s}.fields.${f}`;
            text(`${path}.label`, field.label, FIELD_KINDS[field.kind].max);
            if (field.live && !hasOptions(field.kind))
                problems.push({ path: `${path}.label`, message: 'Only questions with choices can ask your server' });
            if (!hasOptions(field.kind)) return;
            if (field.live && !draft.screens[1])
                problems.push({
                    path: `${path}.options`,
                    message: 'Add a screen before this one: your server chooses from its answers',
                });
            else if (field.live && s < draft.screens.length - 1)
                problems.push({
                    path: `${path}.options`,
                    message: 'Move this to the last screen, where a choice that was just taken can be picked again',
                });
            const max = maxOptions(field.kind);
            if (!field.options.length) problems.push({ path: `${path}.options`, message: 'Add a choice' });
            else if (field.options.length > max)
                problems.push({ path: `${path}.options`, message: `Keep it to ${max} choices` });
            else if (field.options.some((o) => !o.trim()))
                problems.push({ path: `${path}.options`, message: 'Fill in every choice' });
            else if (field.options.some((o) => o.length > 30))
                problems.push({ path: `${path}.options`, message: 'Shorten choices to 30 characters' });
        });
    });
    return problems;
}
