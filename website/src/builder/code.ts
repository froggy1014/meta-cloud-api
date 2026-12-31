/** Writes the TypeScript that creates, sends and answers what is in the builder. */
import { asksSomething, type FieldDraft, FLOW_CATEGORIES, type FlowDraft, flowJson, nameScreens } from './flow.ts';
import { sendComponents, type TemplateDraft, templateJson } from './template.ts';

export interface CodeTab {
    id: string;
    label: string;
    file: string;
    lang: 'ts' | 'json';
    code: string;
    /** What to do with it, in one line. */
    note: string;
}

const WIDTH = 88;
const TO = '15551234567';

const quote = (text: string) => `'${JSON.stringify(text).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'`;
const key = (name: string) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : quote(name));

/** Code that `literal` prints as it is, such as the name of a constant. */
class Raw {
    readonly code: string;
    constructor(code: string) {
        this.code = code;
    }
}

/** A value as Prettier would lay it out: on one line when it fits, one entry per line otherwise. */
export function literal(value: unknown, indent = 0, room = WIDTH): string {
    if (typeof value === 'string') return quote(value);
    if (value instanceof Raw) return value.code;
    if (value === null || typeof value !== 'object') return String(value);
    const list = Array.isArray(value);
    const entries = Object.entries(value).filter(([, v]) => v !== undefined);
    if (!entries.length) return list ? '[]' : '{}';
    const inner = indent + 4;
    const parts = entries.map(([k, v]) => (list ? '' : `${key(k)}: `) + literal(v, inner, room));
    const line = parts.join(', ');
    const nested = entries.some(
        ([, v]) => v && typeof v === 'object' && Object.values(v).some((x) => x && typeof x === 'object'),
    );
    if (!line.includes('\n') && !nested && indent + line.length + 8 < room) return list ? `[${line}]` : `{ ${line} }`;
    const pad = ' '.repeat(inner);
    return `${list ? '[' : '{'}\n${parts.map((part) => `${pad}${part},\n`).join('')}${' '.repeat(indent)}${list ? ']' : '}'}`;
}

const client = `import WhatsApp from 'meta-cloud-api';

// Reads CLOUD_API_ACCESS_TOKEN, WA_PHONE_NUMBER_ID
// and WA_BUSINESS_ACCOUNT_ID.
const wa = new WhatsApp();`;

const route = (handler: string) => `import { nextjsAppWebhookHandler } from 'meta-cloud-api';

const whatsapp = nextjsAppWebhookHandler({
    accessToken: process.env.CLOUD_API_ACCESS_TOKEN!,
    phoneNumberId: Number(process.env.WA_PHONE_NUMBER_ID),
    webhookVerificationToken: process.env.WEBHOOK_VERIFICATION_TOKEN!,
    appSecret: process.env.M4D_APP_SECRET!,
    verifyWebhookSignature: true,
});

${handler}

export const { GET, POST } = whatsapp;`;

export function templateCode(draft: TemplateDraft): CodeTab[] {
    const json = templateJson(draft);
    const media = draft.category !== 'AUTHENTICATION' && !['none', 'text'].includes(draft.header.type);
    const components = sendComponents(draft);
    const body = { name: draft.name, language: draft.language, ...(components.length && { components }) };
    const create = `const template = await wa.templates.createTemplate(${literal(templateJson(draft, new Raw('handle')))});`;
    const replies = draft.category === 'AUTHENTICATION' ? [] : draft.buttons.filter((b) => b.type === 'QUICK_REPLY');

    const tabs: CodeTab[] = [
        {
            id: 'send',
            label: 'Send',
            file: 'send.ts',
            lang: 'ts',
            note: 'Works once Meta has approved the template.',
            code: `${client}

await wa.messages.template({
    to: '${TO}',
    body: ${literal(body, 4)},
});`,
        },
        {
            id: 'create',
            label: 'Create',
            file: 'create-template.ts',
            lang: 'ts',
            note: 'Run it once. Meta usually reviews a template within minutes.',
            code: `${client}
${media ? `\n// Upload a sample file with Meta's Resumable Upload API to get its handle.\nconst handle = '<HEADER_HANDLE>';\n` : ''}
${create}

console.log(template.id, template.status);`,
        },
    ];
    if (replies.length) {
        const branches = replies.map(
            ({ text }) => `    if (message.button.text === ${quote(text)}) {
        await wa.messages.text({ to: message.from!, body: 'You chose: ${quote(text).slice(1, -1)}' });
    }`,
        );
        tabs.push({
            id: 'receive',
            label: 'Receive',
            file: 'app/api/webhook/route.ts',
            lang: 'ts',
            note: 'Meta calls this route when someone taps a quick reply.',
            code: route(`whatsapp.processor.onButton(async (wa, { message }) => {
${branches.join('\n')}
});`),
        });
    }
    tabs.push({
        id: 'json',
        label: 'JSON',
        file: 'template.json',
        lang: 'json',
        note: 'The request body Meta takes, for any language.',
        code: JSON.stringify(json, null, 2),
    });
    return tabs;
}

/** TypeScript type of each answer in the reply. */
const answerType = (kind: string) => ({ checkbox: 'string[]', optin: 'boolean' })[kind] ?? 'string';

/** The answer the generated webhook repeats back: one everybody gives, if there is one. */
export function repeated<T extends Pick<FieldDraft, 'kind' | 'required'>>(fields: T[]): T | undefined {
    const words = fields.filter(({ kind }) => asksSomething(kind) && kind !== 'optin');
    return words.find(({ required }) => required) ?? words[0];
}

export function flowCode(draft: FlowDraft): CodeTab[] {
    const screens = nameScreens(draft);
    const fields = screens.flatMap((s) => s.fields).filter((f) => asksSomething(f.kind));
    const category = FLOW_CATEGORIES.find(([id]) => id === draft.category)?.[2] ?? 'Other';
    const told = repeated(fields);
    const answer = told && `answers.${told.name}`;
    const gotIt = `\`Got it: \${${answer}${told?.kind === 'checkbox' ? ".join(', ')" : ''}}\``;
    const given = told?.kind === 'checkbox' ? `${answer}?.length` : answer;
    const thanks = !told ? "'Got it.'" : told.required ? gotIt : `${given} ? ${gotIt} : 'Got it.'`;
    return [
        {
            id: 'send',
            label: 'Send',
            file: 'send.ts',
            lang: 'ts',
            note: 'Use the id that Create prints.',
            code: `${client}

await wa.messages.flow(${literal({ to: TO, text: draft.message, button: draft.button, flowId: 'YOUR_FLOW_ID' })});`,
        },
        {
            id: 'create',
            label: 'Create',
            file: 'create-flow.ts',
            lang: 'ts',
            note: 'Save the JSON tab as flow.json first, then run this once.',
            code: `import { readFile } from 'node:fs/promises';
import WhatsApp, { FlowCategoryEnum } from 'meta-cloud-api';

// Reads CLOUD_API_ACCESS_TOKEN, WA_PHONE_NUMBER_ID
// and WA_BUSINESS_ACCOUNT_ID.
const wa = new WhatsApp();

const flow = await wa.flows.createFlow(process.env.WA_BUSINESS_ACCOUNT_ID!, {
    name: ${quote(draft.name)},
    categories: [FlowCategoryEnum.${category}],
    flow_json: await readFile('flow.json', 'utf8'),
});
if (flow.validation_errors?.length) throw new Error(JSON.stringify(flow.validation_errors));

await wa.flows.publishFlow(flow.id);
console.log(flow.id);`,
        },
        {
            id: 'receive',
            label: 'Receive',
            file: 'app/api/webhook/route.ts',
            lang: 'ts',
            note: 'Meta calls this route when someone finishes the Flow.',
            code: route(`interface Answers {
${fields.map((f) => `    ${f.name}${f.required ? '' : '?'}: ${answerType(f.kind)};`).join('\n')}
}

whatsapp.processor.onInteractive(async (wa, { message }) => {
    if (message.interactive.type !== 'nfm_reply') return;
    const answers: Answers = JSON.parse(message.interactive.nfm_reply.response_json);
    await wa.messages.text({ to: message.from!, body: ${thanks} });
});`),
        },
        {
            id: 'json',
            label: 'JSON',
            file: 'flow.json',
            lang: 'json',
            note: 'The Flow itself. It also pastes into the editor in WhatsApp Manager.',
            code: JSON.stringify(flowJson(draft), null, 2),
        },
    ];
}

export type Token = [
    kind: '' | 'comment' | 'string' | 'keyword' | 'constant' | 'function' | 'punctuation',
    text: string,
];

const TOKENS =
    /(\/\/.*)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)|\b(import|from|export|const|await|async|new|if|return|throw|interface|typeof)\b|\b(true|false|null|\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\()|([{}[\]();,.:?!=<>|&+]+)/g;
const KINDS: Token[0][] = ['comment', 'string', 'keyword', 'constant', 'function', 'punctuation'];

/** Colours for generated code. It only has to know what the functions above can write. */
export function highlight(code: string): Token[] {
    const tokens: Token[] = [];
    let end = 0;
    for (const match of code.matchAll(TOKENS)) {
        if (match.index > end) tokens.push(['', code.slice(end, match.index)]);
        tokens.push([KINDS[match.slice(1).findIndex((group) => group !== undefined)], match[0]]);
        end = match.index + match[0].length;
    }
    if (end < code.length) tokens.push(['', code.slice(end)]);
    return tokens;
}
