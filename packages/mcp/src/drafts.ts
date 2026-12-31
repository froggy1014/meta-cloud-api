/** Drafts of this session: what an agent may send, where they are kept, and the link that shows them. */
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { z } from 'zod';
import {
    asksSomething,
    checkFlow,
    emptyField,
    FIELD_KINDS,
    type FieldKind,
    FLOW_CATEGORIES,
    type FlowDraft,
    flowJson,
    INPUT_TYPES,
    MAX_FIELDS,
    MAX_SCREENS,
} from '../../../website/src/builder/flow.ts';
import { fromHash, type Shared, toHash } from '../../../website/src/builder/share.ts';
import {
    BUTTONS,
    CATEGORIES,
    checkTemplate,
    fill,
    HEADERS,
    LANGUAGES,
    linkHasVariable,
    type TemplateDraft,
} from '../../../website/src/builder/template.ts';
import { unpack } from './pack.ts';

export type Kind = Shared['mode'];

const BUILDER = 'https://meta-cloud-api.site/builder/';
const keys = <T extends string>(list: readonly (readonly [T, ...unknown[]])[]) =>
    list.map(([key]) => key) as [T, ...T[]];

export const templateInput = {
    name: z.string().describe('Lowercase letters, numbers and underscores, e.g. appointment_reminder'),
    category: z
        .enum(CATEGORIES)
        .describe('UTILITY: about something the customer did or booked. MARKETING: anything promotional.'),
    language: z.enum(keys(LANGUAGES)).describe('Language the text is written in'),
    header: z
        .object({
            type: z.enum(HEADERS).describe('What stands above the body; none for no header'),
            text: z.string().default('').describe('Only for type text. Takes at most one variable.'),
        })
        .default({ type: 'none', text: '' })
        .describe('Up to 60 characters for text. Image, video and document headers take their file on submit.'),
    body: z
        .string()
        .default('')
        .describe('The message. Variables as {{first_name}} or {{1}}; not at the start or end. *bold*, _italic_.'),
    footer: z.string().default('').describe('Small text under the body, up to 60 characters, without variables'),
    buttons: z
        .array(
            z.object({
                type: z
                    .enum(BUTTONS)
                    .describe(
                        'QUICK_REPLY: answers with its label. URL: opens a link. PHONE_NUMBER: calls. COPY_CODE: copies a coupon code. FLOW: opens a Flow.',
                    ),
                text: z.string().default('').describe('Label. Leave out for COPY_CODE.'),
                value: z
                    .string()
                    .default('')
                    .describe('URL: link, may end in {{1}}. PHONE_NUMBER: number. COPY_CODE: code. FLOW: Flow id.'),
                sample: z.string().default('').describe('URL ending in {{1}}: an example of that part'),
            }),
        )
        .default([])
        .describe('Up to 10, of which 2 URL, 1 PHONE_NUMBER and 1 COPY_CODE. Keep quick replies next to each other.'),
    samples: z.record(z.string(), z.string()).default({}).describe('An example for every variable, by its name'),
    auth: z
        .object({
            warning: z.boolean().default(true).describe('Adds "do not share this code"'),
            minutes: z.number().int().default(10).describe('Minutes the code is valid, 0 to leave it out'),
            button: z
                .string()
                .default('Copy code')
                .describe('Label of the button that copies the code, up to 25 characters'),
        })
        .default({ warning: true, minutes: 10, button: 'Copy code' })
        .describe('AUTHENTICATION only. Meta writes the text of those templates.'),
};

export const flowInput = {
    name: z.string().describe('Name in WhatsApp Manager. Customers do not see it.'),
    category: z.enum(keys(FLOW_CATEGORIES)).describe('What the Flow is for; OTHER when nothing fits'),
    message: z.string().describe('The chat message that opens the Flow'),
    button: z.string().describe('Button under that message, up to 30 characters'),
    screens: z
        .array(
            z.object({
                title: z.string().describe('Title at the top of the screen, up to 30 characters'),
                button: z.string().describe('Button at the bottom, up to 35 characters, e.g. Continue or Book'),
                fields: z
                    .array(
                        z.object({
                            kind: z
                                .enum(Object.keys(FIELD_KINDS) as [FieldKind, ...FieldKind[]])
                                .describe(
                                    'heading and text only show words. input: short answer. area: long answer. date: date picker. dropdown and radio: pick one. checkbox: pick several. optin: agreement to tick.',
                                ),
                            label: z.string().describe('The question, or the text itself for heading and text'),
                            required: z
                                .boolean()
                                .optional()
                                .describe('Whether it must be answered. Left out: yes, except for area.'),
                            input: z.enum(INPUT_TYPES).default('text').describe('Keyboard for kind input'),
                            options: z.array(z.string()).default([]).describe('For dropdown, radio and checkbox'),
                            live: z
                                .boolean()
                                .optional()
                                .describe(
                                    "The choices come from the user's own server, e.g. free times for the date picked one screen earlier. Only on the last screen of two or more; options are then 2 or 3 examples. Needs an endpoint, which get_code writes.",
                                ),
                        }),
                    )
                    .max(MAX_FIELDS)
                    .describe('Texts and questions, from top to bottom'),
            }),
        )
        .min(1)
        .max(MAX_SCREENS)
        .describe('Screens in the order the customer goes through them. At least one has to ask something.'),
};

const template = z.object(templateInput);
const flow = z.object(flowInput);

export const toTemplate = (input: z.output<typeof template>): TemplateDraft => input;
export const toFlow = (input: z.output<typeof flow>): FlowDraft => ({
    ...input,
    screens: input.screens.map((screen) => ({
        ...screen,
        fields: screen.fields.map((field) => ({
            ...field,
            required: asksSomething(field.kind) && (field.required ?? emptyField(field.kind).required),
        })),
    })),
});

export const check = (shared: Shared) =>
    shared.mode === 'flow' ? checkFlow(shared.draft) : checkTemplate(shared.draft);

interface FlowPart {
    type: string;
    label?: string;
    text?: string | string[];
    required?: unknown;
    'data-source'?: unknown;
    [key: string]: unknown;
}

/** What a part does when it is used: `opens DETAILS`, `data_exchange`. */
function actions(part: FlowPart): string {
    return Object.entries(part)
        .filter(([key, value]) => /^on-.*-action$/.test(key) && value)
        .map(([, value]) => {
            const { name, next, url } = value as { name?: string; next?: { name?: string }; url?: string };
            return ` (${name === 'navigate' ? `opens ${next?.name}` : [name, url].filter(Boolean).join(' ')})`;
        })
        .join('');
}

/** The screens of a Flow JSON, ours or the one Meta holds. */
export function readableScreens(json: {
    screens: { id?: string; title?: string; layout: { children: object[] } }[];
}): string {
    const line = (part: FlowPart): string[] => {
        const inside = [part.children, part.then, part.else].filter(Array.isArray).flat() as FlowPart[];
        if (inside.length) return inside.flatMap(line);
        if (part.type === 'Footer') return [`[${part.label}]${actions(part)}`];
        const options = part['data-source'];
        const choices = Array.isArray(options)
            ? options.map(({ title }) => title).join(' / ')
            : options && '(from the server)';
        return [
            `- ${part.label ?? [part.text ?? part.type].flat().join(' ')}${choices ? `: ${choices}` : ''}${part.required === false ? ' (optional)' : ''}${actions(part)}`,
        ];
    };
    return json.screens
        .map(({ id, title, layout }) =>
            [`# ${title ?? ''} (${id})`, ...(layout.children as FlowPart[]).flatMap(line)].join('\n'),
        )
        .join('\n\n');
}

/** A template as Meta stores it, with its variables open. */
export function readableTemplate(components: object[]): string {
    return (components as Record<string, any>[])
        .map(({ type, format, text, buttons, cards }) => {
            if (buttons) {
                return buttons
                    .map((b: Record<string, string>) => {
                        const target = b.url ?? b.phone_number ?? (b.flow_id && `Flow ${b.flow_id}`);
                        return `[${b.text ?? b.type}${target ? `: ${target}` : ''}]`;
                    })
                    .join('\n');
            }
            if (cards)
                return cards.map((card: { components: object[] }) => readableTemplate(card.components)).join('\n---\n');
            return text ?? `(${String(format ?? type).toLowerCase()})`;
        })
        .join('\n\n');
}

/** The words a customer reads, for approvals and summaries. */
export function readable({ mode, draft }: Shared): string {
    if (mode === 'flow') return `${draft.message}\n[${draft.button}]\n\n${readableScreens(flowJson(draft))}`;
    if (draft.category === 'AUTHENTICATION') {
        const { warning, minutes, button } = draft.auth;
        return [
            `(code) is your verification code.${warning ? ' For your security, do not share this code.' : ''}`,
            ...(minutes ? [`This code expires in ${minutes} minutes.`] : []),
            `[${button}]`,
        ].join('\n');
    }
    const { header, body, footer, buttons, samples } = draft;
    return [
        header.type === 'text' ? fill(header.text, samples) : header.type !== 'none' && `(${header.type})`,
        fill(body, samples),
        footer,
        buttons
            .map((button) => {
                const { type, text, value } = button;
                if (type === 'COPY_CODE') return `[Copy code ${value}]`;
                if (type === 'QUICK_REPLY') return `[${text}]`;
                const target = linkHasVariable(button) ? value.replace('{{1}}', button.sample) : value;
                return `[${text}: ${type === 'FLOW' ? 'Flow ' : ''}${target}]`;
            })
            .join('\n'),
    ]
        .filter(Boolean)
        .join('\n\n');
}

export class Drafts {
    private readonly saved = new Map<string, Shared>();
    private server?: Promise<Server>;

    save(shared: Shared): Shared {
        this.saved.set(`/${shared.mode}/${encodeURIComponent(shared.draft.name)}`, shared);
        return shared;
    }

    /** Reads a link copied from the builder, so edits made there come back, or one from the hosted server. */
    open(link: string): Shared {
        const short = link.match(/\/d\/([\w-]+)/);
        const at = link.indexOf('#');
        const hash = at >= 0 ? link.slice(at).trim() : short && unpack(short[1]);
        const shared = hash ? fromHash(hash) : null;
        if (!shared || shared === 'broken') {
            throw new Error(
                'That is not a complete draft link. Copy it again in full; in the builder, "Copy link" gives it.',
            );
        }
        return this.save(shared);
    }

    get<K extends Kind>(mode: K, name: string): Extract<Shared, { mode: K }> {
        const shared = this.saved.get(`/${mode}/${encodeURIComponent(name)}`);
        if (!shared) throw new Error(`No ${mode} draft is called "${name}" in this session. Use design_${mode} first.`);
        return shared as Extract<Shared, { mode: K }>;
    }

    fullLink = (shared: Shared) => BUILDER + toHash(shared);

    /**
     * A short link on this computer that opens the draft in the builder. The full link holds the whole draft,
     * which is a lot for a model to repeat without a mistake.
     */
    async link({ mode, draft }: Shared): Promise<string> {
        this.server ??= new Promise((resolve, reject) => {
            const server = createServer((request, response) => {
                const local = /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(request.headers.host ?? '');
                const shared = local ? this.saved.get(request.url ?? '') : undefined;
                if (shared) response.writeHead(302, { location: this.fullLink(shared), 'cache-control': 'no-store' });
                else response.writeHead(404);
                response.end();
            });
            server.once('error', reject);
            server.listen(0, '127.0.0.1', () => resolve(server));
            server.unref();
        });
        const { port } = (await this.server).address() as AddressInfo;
        return `http://localhost:${port}/${mode}/${encodeURIComponent(draft.name)}`;
    }
}
