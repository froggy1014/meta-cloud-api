import { createHash, randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type WhatsApp from 'meta-cloud-api';
import { z } from 'zod';
import { flowJson, needsEndpoint } from '../../../website/src/builder/flow.ts';
import { templateJson } from '../../../website/src/builder/template.ts';
import { client, credentials, explain, NAMES, sampleFile, storedFlow, uploadSample } from './account.ts';
import { designTools, draftName, guarded, id, pretty, text, version } from './design.ts';
import { Drafts, readable, readableScreens, readableTemplate } from './drafts.ts';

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
When choices depend on real data, such as free times, mark them live and put the get_code endpoint online before publish_flow.
A template with a FLOW button needs the id of a published Flow, so make the Flow first.`;

const READS = { readOnlyHint: true, openWorldHint: true };
const WRITES = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true };

const approval = z
    .string()
    .optional()
    .describe('Leave out. Only the code an earlier call gave you, after the user said yes to exactly that question.');

const guard = guarded(explain);

/** Meta also finds names that only contain the one asked for. */
const storedTemplates = async (wa: WhatsApp, name: string) =>
    (await wa.templates.getTemplates({ name, limit: 100 })).data.filter((template) => template.name === name);

export function createServer(): McpServer {
    const server = new McpServer({ name: 'whatsapp', version }, { instructions: INSTRUCTIONS });
    const drafts = new Drafts();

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

    const ready = designTools(server, drafts);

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
                endpoint: z
                    .url({ protocol: /^https$/ })
                    .optional()
                    .describe('Where the endpoint from get_code runs. Needed for live choices.'),
                approval,
            },
            annotations: WRITES,
        },
        guard(async ({ draft: name, flowId, endpoint, approval }) => {
            const shared = ready('flow', name);
            const live = needsEndpoint(shared.draft);
            if (live && !endpoint) {
                throw new Error(
                    'This Flow gets choices from a server. Pass its https address as endpoint; get_code writes the code.',
                );
            }
            if (endpoint && !live) throw new Error('No question of this Flow is live, so it needs no endpoint.');
            const wa = client('accessToken', 'businessAcctId');
            const json = flowJson(shared.draft);
            const question = flowId
                ? `Replace the screens of the unpublished Flow ${flowId}?`
                : `Create the unpublished Flow "${name}" (${shared.draft.category})?`;
            const stop = await refused(
                wa,
                `${question}\n\nAccount: ${wa.config.WA_BUSINESS_ACCOUNT_ID}${endpoint ? `\nAnswers go to: ${endpoint}` : ''}\n\n${readableScreens(json)}`,
                [flowId, json, endpoint],
                approval,
            );
            if (stop) return stop;

            const result = flowId
                ? { ...(await wa.flows.updateFlowJson(flowId, { file: json })), id: flowId }
                : await wa.flows.createFlow(wa.config.WA_BUSINESS_ACCOUNT_ID, {
                      name,
                      categories: [shared.draft.category] as unknown as FlowBody['categories'],
                      flow_json: JSON.stringify(json),
                      ...(endpoint && { endpoint_uri: endpoint }),
                  });
            if (flowId && endpoint) {
                await wa.flows.updateFlowMetadata(flowId, { endpoint_uri: endpoint }).catch((error) => {
                    throw new Error(
                        `The screens were replaced, but not the endpoint. Call submit_flow again. ${explain(error)}`,
                    );
                });
            }
            // The Flow exists by now, so a failed preview must not look like a failed call.
            const preview = await wa.flows.getFlowPreview(result.id).catch(() => undefined);
            return text(
                `${flowId ? 'Updated' : 'Created'}. Flow id ${result.id}, not published.`,
                !!result.validation_errors?.length &&
                    `Meta found problems. Fix the draft and call submit_flow with this flowId:\n${pretty(result.validation_errors)}`,
                live &&
                    'Before publish_flow: the endpoint from get_code has to be online, with the key that flow-keys.ts uploads.',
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
            inputSchema: {
                flowId: id().describe('Id of the unpublished Flow, from submit_flow or list_flows'),
                approval,
            },
            annotations: WRITES,
        },
        guard(async ({ flowId, approval }) => {
            const wa = client('accessToken');
            const read = async () => {
                const flow = (await wa.flows.getFlow(flowId, 'id,name,endpoint_uri')) as {
                    name?: string;
                    endpoint_uri?: string;
                };
                return { name: flow.name ?? flowId, endpoint: flow.endpoint_uri, json: await storedFlow(wa, flowId) };
            };
            const stored = await read();
            const stop = await refused(
                wa,
                `Publish the Flow "${stored.name}" (${flowId})? A published Flow cannot be edited or deleted.${stored.endpoint ? `\nAnswers go to: ${stored.endpoint}` : ''}\n\n${readableScreens(JSON.parse(stored.json))}`,
                stored,
                approval,
            );
            if (stop) return stop;
            if (pretty(await read()) !== pretty(stored)) {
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
                name: z.string().optional().describe('Only templates whose name contains this'),
                status: z
                    .enum(['APPROVED', 'PENDING', 'REJECTED', 'PAUSED', 'DISABLED'])
                    .optional()
                    .describe('Only templates with this status'),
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
                message: z
                    .discriminatedUnion('type', [
                        z.object({
                            type: z.literal('text'),
                            body: z.string().min(1).max(4096).describe('The message'),
                        }),
                        z.object({
                            type: z.literal('template'),
                            name: z.string().describe('Name of an approved template, from list_templates'),
                            language: z.string().describe('Its language code, as in list_templates, e.g. en_US'),
                            components: z
                                .array(z.record(z.string(), z.unknown()))
                                .default([])
                                .describe('As in send.ts from get_code, with real values and a real link for media'),
                        }),
                        z.object({
                            type: z.literal('flow'),
                            flowId: id().describe('Id of the Flow, from submit_flow or list_flows'),
                            text: z.string().min(1).max(1024).describe('The chat message above the button'),
                            button: z.string().min(1).max(30).describe('Label of the button that opens the Flow'),
                            unpublished: z.boolean().default(false).describe('Try a Flow that is not published yet'),
                            token: z
                                .string()
                                .optional()
                                .describe('What the endpoint of a Flow with live choices knows this customer by'),
                        }),
                    ])
                    .describe('What to send: a text, an approved template or a Flow'),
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
                                const { flowId, text, button, unpublished, token } = message;
                                return wa.messages.flow({
                                    to,
                                    text,
                                    button,
                                    flowId,
                                    token,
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
