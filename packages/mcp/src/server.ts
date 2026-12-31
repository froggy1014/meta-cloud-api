import { createHash, randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type WhatsApp from 'meta-cloud-api';
import { z } from 'zod';
import { flowCode, templateCode } from '../../../website/src/builder/code.ts';
import { flowJson } from '../../../website/src/builder/flow.ts';
import type { Shared } from '../../../website/src/builder/share.ts';
import { templateJson } from '../../../website/src/builder/template.ts';
import { client, credentials, explain, NAMES, sampleFile, storedFlow, uploadSample } from './account.ts';
import {
    check,
    Drafts,
    flowInput,
    type Kind,
    readable,
    readableScreens,
    readableTemplate,
    templateInput,
    toFlow,
    toTemplate,
} from './drafts.ts';

declare const __VERSION__: string | undefined;

type TemplateBody = Parameters<WhatsApp['templates']['createTemplate']>[0];
type TemplateUpdate = Parameters<WhatsApp['templates']['updateTemplate']>[1];
type TemplateQuery = Parameters<WhatsApp['templates']['getTemplates']>[0];
type FlowBody = Parameters<WhatsApp['flows']['createFlow']>[1];
type TemplateMessage = Parameters<WhatsApp['messages']['template']>[0]['body'];

const INSTRUCTIONS = `Design WhatsApp message templates and Flows (forms inside a chat), then submit and send them from the user's own account.
1. Write the draft yourself with design_template or design_flow, in the customer's language. Fix every problem it reports before you show it.
2. Give the user the preview link. They can edit there and paste the link back: read it with open_draft.
3. submit_template, submit_flow, publish_flow and send_message change the user's account or reach real people. Call them only when the user asked for that.
4. Add the code from get_code to the user's project.
A template with a FLOW button needs the id of a published Flow, so make the Flow first.`;

const text = (...parts: (string | false | undefined)[]): CallToolResult => ({
    content: [{ type: 'text', text: parts.filter(Boolean).join('\n\n') }],
});
const pretty = (value: unknown) => JSON.stringify(value, null, 2);

const OFFLINE = { readOnlyHint: true, openWorldHint: false };
const READS = { readOnlyHint: true, openWorldHint: true };
const WRITES = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true };

const id = () => z.string().regex(/^\d+$/);
const draftName = z.string().describe('Name of the draft');
const approval = z
    .string()
    .optional()
    .describe('Leave out. Only the code an earlier call gave you, after the user said yes to exactly that question.');
const fullLink = z
    .boolean()
    .default(false)
    .describe(
        'The short link opens on this computer while this session runs. True gives a long one that always works.',
    );

/** Meta also finds names that only contain the one asked for. */
const storedTemplates = async (wa: WhatsApp, name: string) =>
    (await wa.templates.getTemplates({ name, limit: 100 })).data.filter((template) => template.name === name);

export function createServer(): McpServer {
    const server = new McpServer(
        { name: 'whatsapp', version: typeof __VERSION__ === 'string' ? __VERSION__ : '0.0.0' },
        { instructions: INSTRUCTIONS },
    );
    const drafts = new Drafts();

    const guard =
        <A>(run: (args: A) => Promise<CallToolResult>) =>
        async (args: A): Promise<CallToolResult> => {
            try {
                return await run(args);
            } catch (error) {
                return { ...text(explain(error)), isError: true };
            }
        };

    /** Codes for questions the agent has to ask itself, each good for one call with that same request. */
    const waiting = new Map<string, string>();

    /**
     * Asks the user before anything leaves this computer. Clients that can show a question do. With the others, or
     * when the question was closed without an answer, the call stops and the agent has to ask: it gets a code that
     * works once, for this request only. Returns the answer to give instead of going on.
     */
    async function refused(
        wa: WhatsApp,
        question: string,
        request: unknown,
        code?: string,
    ): Promise<CallToolResult | undefined> {
        // The account counts too: the .env file may name another one by the next call.
        const { CLOUD_API_ACCESS_TOKEN: token, WA_BUSINESS_ACCOUNT_ID: account, WA_PHONE_NUMBER_ID: phone } = wa.config;
        const key = createHash('sha256')
            .update(JSON.stringify([question, request, token, account, phone]))
            .digest('hex');
        if (code && waiting.get(code) === key) {
            waiting.delete(code);
            return undefined;
        }
        if (server.server.getClientCapabilities()?.elicitation) {
            const answer = await server.server
                .elicitInput(
                    { message: question, requestedSchema: { type: 'object', properties: {} } },
                    { timeout: 10 * 60_000 },
                )
                .catch(() => undefined);
            if (answer?.action === 'accept') return undefined;
            if (answer?.action === 'decline') {
                for (const [old, asked] of waiting) if (asked === key) waiting.delete(old);
                return text('The user said no. Nothing was sent. Ask what to change.');
            }
        }
        const next = randomUUID().slice(0, 8);
        waiting.set(next, key);
        return text(
            `Nothing was sent yet. Show the user this question. Only if they say yes, call again with the same arguments and approval: "${next}".`,
            question,
        );
    }

    const problemsOf = (shared: Shared) => check(shared).map(({ path, message }) => `- ${path}: ${message}`);

    async function report(shared: Shared, full = false) {
        drafts.save(shared);
        const { name } = shared.draft;
        const problems = problemsOf(shared);
        return text(
            problems.length
                ? `Draft "${name}" has problems. Fix them and design it again:\n${problems.join('\n')}`
                : `Draft "${name}" passes every check.`,
            full
                ? `Preview: ${drafts.fullLink(shared)}`
                : `Preview, on this computer while this session runs: ${await drafts.link(shared)}`,
            readable(shared),
        );
    }

    function ready<K extends Kind>(kind: K, name: string) {
        const shared = drafts.get(kind, name);
        const problems = problemsOf(shared);
        if (problems.length) throw new Error(`Draft "${name}" still has problems:\n${problems.join('\n')}`);
        return shared;
    }

    server.registerTool(
        'design_template',
        {
            title: 'Design a template',
            description:
                "Checks a message template against Meta's rules and returns a preview link. Needs no account and sends nothing. Call it again with the same name to change the draft.",
            inputSchema: { ...templateInput, fullLink },
            annotations: OFFLINE,
        },
        guard(async ({ fullLink, ...input }) => report({ mode: 'template', draft: toTemplate(input) }, fullLink)),
    );

    server.registerTool(
        'design_flow',
        {
            title: 'Design a Flow',
            description:
                "Checks a Flow, a form of one or more screens inside the chat, against Meta's rules and returns a preview link that can be filled in. Needs no account and sends nothing.",
            inputSchema: { ...flowInput, fullLink },
            annotations: OFFLINE,
        },
        guard(async ({ fullLink, ...input }) => report({ mode: 'flow', draft: toFlow(input) }, fullLink)),
    );

    server.registerTool(
        'open_draft',
        {
            title: 'Open a builder link',
            description: 'Reads a draft back from a link the user copied in the builder, with their edits.',
            inputSchema: { link: z.string().describe('The whole link, exactly as the user gave it') },
            annotations: OFFLINE,
        },
        guard(async ({ link }) => {
            const shared = drafts.open(link);
            const { content } = await report(shared);
            return { content: [...content, ...text(`${shared.mode} draft:\n${pretty(shared.draft)}`).content] };
        }),
    );

    server.registerTool(
        'get_code',
        {
            title: 'Get the TypeScript',
            description:
                'TypeScript for the meta-cloud-api SDK that sends the draft and handles the answer in a webhook. Fit it to the project instead of pasting it: its framework, its client, its handler.',
            inputSchema: {
                kind: z.enum(['template', 'flow']),
                draft: draftName,
                flowId: id().optional().describe('Id that submit_flow returned'),
                all: z.boolean().default(false).describe('Also the script that creates it and the JSON Meta takes'),
            },
            annotations: OFFLINE,
        },
        guard(async ({ kind, draft, flowId, all }) => {
            const tabs = kind === 'flow' ? flowCode(ready(kind, draft).draft) : templateCode(ready(kind, draft).draft);
            return text(
                ...tabs
                    .filter((tab) => all || tab.id === 'send' || tab.id === 'receive')
                    .map(({ file, note, lang, code }) => {
                        const filled = flowId ? code.replace('YOUR_FLOW_ID', flowId) : code;
                        return `${file}: ${note}\n\`\`\`${lang}\n${filled}\n\`\`\``;
                    }),
            );
        }),
    );

    server.registerTool(
        'check_setup',
        {
            title: 'Check the account',
            description:
                'Tells which credentials are set, without showing them, and lists the phone numbers they reach.',
            inputSchema: {},
            annotations: READS,
        },
        guard(async () => {
            const found = credentials();
            const state = Object.entries(NAMES)
                .map(([key, name]) => `- ${name}: ${found[key as keyof typeof NAMES] ? 'set' : 'missing'}`)
                .join('\n');
            if (!found.accessToken || !found.businessAcctId) {
                return text(state, 'Drafts, previews and code work without them. Submitting and sending does not.');
            }
            const { data } = await client('accessToken', 'businessAcctId').phoneNumbers.getPhoneNumbers();
            const numbers = data.map((phone) => ({
                id: phone.id,
                number: phone.display_phone_number,
                name: phone.verified_name,
                quality: phone.quality_rating,
                used: phone.id === found.phoneNumberId,
            }));
            return text(state, `Phone numbers:\n${pretty(numbers)}`);
        }),
    );

    server.registerTool(
        'submit_template',
        {
            title: 'Submit a template for review',
            description: "Sends a template draft to Meta for review, in the user's account. Asks the user first.",
            inputSchema: {
                draft: draftName,
                headerFile: z
                    .string()
                    .optional()
                    .describe('Path of a sample jpg, png, mp4 or pdf. Needed for image, video and document headers.'),
                templateId: id().optional().describe('Replace this template instead of adding one'),
                approval,
            },
            annotations: WRITES,
        },
        guard(async ({ draft: name, headerFile, templateId, approval }) => {
            const shared = ready('template', name);
            const { draft } = shared;
            const { type } = draft.header;
            const wa = client('accessToken', 'businessAcctId');
            const media = draft.category !== 'AUTHENTICATION' && type !== 'none' && type !== 'text';
            if (media && !headerFile)
                throw new Error(`Meta reviews ${type} headers with a sample file: pass headerFile`);
            const file = media && headerFile ? await sampleFile(type, headerFile) : undefined;
            if (templateId) {
                // An update carries only the content, so the rest must already match.
                const now = (await storedTemplates(wa, draft.name)).find((template) => template.id === templateId);
                if (!now)
                    throw new Error(
                        `Template ${templateId} is not called "${draft.name}". An update cannot rename it.`,
                    );
                for (const key of ['language', 'category'] as const) {
                    if ((now[key] as string) !== draft[key]) {
                        throw new Error(
                            `Template ${templateId} has ${key} ${now[key]}, which an update cannot change. The draft has ${draft[key]}.`,
                        );
                    }
                }
            }
            const what = `"${draft.name}" (${draft.category}, ${draft.language})`;
            const stop = await refused(
                wa,
                [
                    templateId
                        ? `Replace the content of template ${templateId}, ${what}, and send it for review?`
                        : `Submit ${what} to Meta for review?`,
                    `Account: ${wa.config.WA_BUSINESS_ACCOUNT_ID}`,
                    file && `Sample file: ${file.path}`,
                    readable(shared),
                ]
                    .filter(Boolean)
                    .join('\n\n'),
                [draft, templateId, file && createHash('sha256').update(file.bytes).digest('hex')],
                approval,
            );
            if (stop) return stop;

            const body = templateJson(draft, file && (await uploadSample(wa, file))) as unknown as TemplateBody;
            if (templateId) {
                await wa.templates.updateTemplate(templateId, {
                    components: body.components as TemplateUpdate['components'],
                });
                return text(`Template ${templateId} was replaced and is in review. Follow it with list_templates.`);
            }
            const created = await wa.templates.createTemplate(body);
            return text(
                `Submitted. Id ${created.id}, status ${created.status}. Follow it with list_templates; most reviews take minutes.`,
                !!created.category &&
                    created.category !== (draft.category as string) &&
                    `Meta filed it as ${created.category}, which can change its price.`,
            );
        }),
    );

    server.registerTool(
        'submit_flow',
        {
            title: 'Create a Flow',
            description:
                "Creates the Flow in the user's account as an unpublished draft, which can still be edited, and returns Meta's own preview. Asks the user first.",
            inputSchema: {
                draft: draftName,
                flowId: id().optional().describe('Update this unpublished Flow instead of adding one'),
                approval,
            },
            annotations: WRITES,
        },
        guard(async ({ draft: name, flowId, approval }) => {
            const shared = ready('flow', name);
            const wa = client('accessToken', 'businessAcctId');
            const json = flowJson(shared.draft);
            const question = flowId
                ? `Replace the screens of the unpublished Flow ${flowId}?`
                : `Create the unpublished Flow "${name}" (${shared.draft.category})?`;
            const stop = await refused(
                wa,
                `${question}\n\nAccount: ${wa.config.WA_BUSINESS_ACCOUNT_ID}\n\n${readableScreens(json)}`,
                [flowId, json],
                approval,
            );
            if (stop) return stop;

            const result = flowId
                ? { ...(await wa.flows.updateFlowJson(flowId, { file: json })), id: flowId }
                : await wa.flows.createFlow(wa.config.WA_BUSINESS_ACCOUNT_ID, {
                      name,
                      categories: [shared.draft.category] as unknown as FlowBody['categories'],
                      flow_json: JSON.stringify(json),
                  });
            // The Flow exists by now, so a failed preview must not look like a failed call.
            const preview = await wa.flows.getFlowPreview(result.id).catch(() => undefined);
            return text(
                `${flowId ? 'Updated' : 'Created'}. Flow id ${result.id}, not published.`,
                !!result.validation_errors?.length &&
                    `Meta found problems. Fix the draft and call submit_flow with this flowId:\n${pretty(result.validation_errors)}`,
                !!preview?.preview?.preview_url && `Meta's preview: ${preview.preview.preview_url}`,
            );
        }),
    );

    server.registerTool(
        'publish_flow',
        {
            title: 'Publish a Flow',
            description:
                'Publishes a Flow so customers can open it. It cannot be edited afterwards. Asks the user first.',
            inputSchema: { flowId: id(), approval },
            annotations: WRITES,
        },
        guard(async ({ flowId, approval }) => {
            const wa = client('accessToken');
            const flow = await wa.flows.getFlow(flowId);
            const content = await storedFlow(wa, flowId);
            const stop = await refused(
                wa,
                `Publish the Flow "${'name' in flow ? flow.name : flowId}" (${flowId})? A published Flow cannot be edited or deleted.\n\n${readableScreens(JSON.parse(content))}`,
                content,
                approval,
            );
            if (stop) return stop;
            if ((await storedFlow(wa, flowId)) !== content) {
                throw new Error(
                    'The Flow changed while the user was asked. Nothing was published. Call publish_flow again.',
                );
            }
            await wa.flows.publishFlow(flowId);
            return text(`Published. Use ${flowId} in get_code, in a FLOW button or in send_message.`);
        }),
    );

    server.registerTool(
        'list_templates',
        {
            title: 'List templates',
            description: "Templates in the user's account with their review status and, if rejected, the reason.",
            inputSchema: {
                name: z.string().optional(),
                status: z.enum(['APPROVED', 'PENDING', 'REJECTED', 'PAUSED', 'DISABLED']).optional(),
                content: z.boolean().default(false).describe('Also the text, buttons and examples'),
                after: z.string().optional().describe('Cursor for the next page'),
            },
            annotations: READS,
        },
        guard(async ({ content, ...filters }) => {
            const fields = `id,name,status,category,language,rejected_reason,quality_score${content ? ',components' : ''}`;
            const { data, paging } = await client('accessToken', 'businessAcctId').templates.getTemplates({
                limit: 50,
                ...filters,
                fields,
            } as unknown as TemplateQuery);
            return text(pretty(data), !!paging?.next && `More: call again with after: ${paging.cursors.after}`);
        }),
    );

    server.registerTool(
        'list_flows',
        {
            title: 'List Flows',
            description: "Flows in the user's account with their status and Meta's validation errors.",
            inputSchema: {},
            annotations: READS,
        },
        guard(async () => {
            const wa = client('accessToken', 'businessAcctId');
            return text(pretty((await wa.flows.listFlows(wa.config.WA_BUSINESS_ACCOUNT_ID)).data));
        }),
    );

    server.registerTool(
        'send_message',
        {
            title: 'Send one WhatsApp message',
            description:
                'Sends one real message to one phone number, for example to try an approved template. Asks the user first. Text and Flows reach only people who wrote in the last 24 hours. For many people, write code instead.',
            inputSchema: {
                to: z
                    .string()
                    .regex(/^\+?\d{7,15}$/)
                    .describe('Phone number with country code, given by the user'),
                message: z.discriminatedUnion('type', [
                    z.object({ type: z.literal('text'), body: z.string().min(1).max(4096) }),
                    z.object({
                        type: z.literal('template'),
                        name: z.string(),
                        language: z.string(),
                        components: z
                            .array(z.record(z.string(), z.unknown()))
                            .default([])
                            .describe('As in send.ts from get_code, with real values and a real link for media'),
                    }),
                    z.object({
                        type: z.literal('flow'),
                        flowId: id(),
                        text: z.string().min(1).max(1024),
                        button: z.string().min(1).max(30),
                        unpublished: z.boolean().default(false).describe('Try a Flow that is not published yet'),
                    }),
                ]),
                approval,
            },
            annotations: WRITES,
        },
        guard(async ({ to, message, approval }) => {
            const wa = client(
                'accessToken',
                'phoneNumberId',
                ...(message.type === 'template' ? (['businessAcctId'] as const) : []),
            );
            const { WA_PHONE_NUMBER_ID: sender, WA_BUSINESS_ACCOUNT_ID: account } = wa.config;
            const read = async () => {
                if (message.type !== 'template') return [];
                const { name, language } = message;
                const found = (await storedTemplates(wa, name)).find((t) => (t.language as string) === language);
                if (!found)
                    throw new Error(`The account has no template "${name}" in ${language}. See list_templates.`);
                // Examples are never sent, and Meta signs the link to a sample file anew on every read.
                return JSON.parse(
                    JSON.stringify(found.components ?? [], (key, value) => (key === 'example' ? undefined : value)),
                ) as object[];
            };
            const stored = await read();
            if (message.type === 'template') {
                // Meta looks the name up in the sender's account, so the text shown has to come from there.
                const { data } = await wa.phoneNumbers.getPhoneNumbers();
                if (!data.some((phone) => phone.id === String(sender))) {
                    throw new Error(
                        `Phone number ${sender} does not belong to account ${account}. Correct .env.local.`,
                    );
                }
            }
            const [shown, send]: [string, () => Promise<{ messages: { id: string }[] }>] =
                message.type === 'text'
                    ? [message.body, () => wa.messages.text({ to, body: message.body })]
                    : message.type === 'flow'
                      ? [
                            `${message.text}\n[${message.button}] opens ${message.unpublished ? 'the unpublished ' : ''}Flow ${message.flowId}`,
                            () => {
                                const { flowId, text, button, unpublished } = message;
                                return wa.messages.flow({
                                    to,
                                    text,
                                    button,
                                    flowId,
                                    ...(unpublished && { mode: 'draft' }),
                                });
                            },
                        ]
                      : [
                            `Template ${message.name} (${message.language}):\n${readableTemplate(stored)}\n\nFilled with: ${pretty(message.components)}`,
                            () => {
                                const { name, language, components } = message;
                                const body = { name, language, ...(components.length && { components }) };
                                return wa.messages.template({ to, body: body as unknown as TemplateMessage });
                            },
                        ];
            const stop = await refused(
                wa,
                `Send this WhatsApp message to ${to}, from the phone number with id ${sender}?\n\n${shown}`,
                [message, stored],
                approval,
            );
            if (stop) return stop;
            if (pretty(await read()) !== pretty(stored)) {
                throw new Error(
                    'The template changed while the user was asked. Nothing was sent. Call send_message again.',
                );
            }
            const { messages } = await send();
            return text(
                `Meta accepted it: ${messages[0]?.id}. That is not delivery yet; the status arrives at the webhook.`,
            );
        }),
    );

    return server;
}
