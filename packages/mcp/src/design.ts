/** The tools that need no account: they check drafts, link to a preview and write the code. */
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { flowCode, templateCode } from '../../../website/src/builder/code.ts';
import { fitsLink, type Shared } from '../../../website/src/builder/share.ts';
import type { TemplateDraft } from '../../../website/src/builder/template.ts';
import { check, type Drafts, flowInput, type Kind, readable, templateInput, toFlow, toTemplate } from './drafts.ts';
import { createTemplateInput } from './handoff.ts';
import { shortLink } from './pack.ts';

declare const __VERSION__: string | undefined;
export const version = typeof __VERSION__ === 'string' ? __VERSION__ : '0.0.0';

export const text = (...parts: (string | false | undefined)[]): CallToolResult => ({
    content: [{ type: 'text', text: parts.filter(Boolean).join('\n\n') }],
});
export const pretty = (value: unknown) => JSON.stringify(value, null, 2);

const OFFLINE = { readOnlyHint: true, openWorldHint: false };

export const id = () => z.string().regex(/^\d+$/);
export const draftName = z.string().describe('Name of the draft');

const flowId = id().optional().describe('Id of the Flow in the account, which submit_flow returns');
const all = z
    .boolean()
    .default(false)
    .describe(
        "Also the script that creates it, the JSON Meta takes, and for a template the input of Meta's own MCP server",
    );
const fullLink = z
    .boolean()
    .default(false)
    .describe(
        'The short link opens on this computer while this session runs. True gives a long one that always works.',
    );

const CODE = {
    title: 'Get the TypeScript',
    description:
        'TypeScript for the meta-cloud-api SDK that sends the draft and handles the answer in a webhook, plus the endpoint and keys of a Flow with live choices. Fit it to the project instead of pasting it: its framework, its client, its handler.',
    annotations: OFFLINE,
};

export const guarded =
    (explain: (error: unknown) => string) =>
    <A>(run: (args: A) => Promise<CallToolResult>) =>
    async (args: A): Promise<CallToolResult> => {
        try {
            return await run(args);
        } catch (error) {
            return { ...text(explain(error)), isError: true };
        }
    };
const guard = guarded((error) => (error instanceof Error ? error.message : String(error)));

const problemsOf = (shared: Shared) => check(shared).map(({ path, message }) => `- ${path}: ${message}`);

function passing<S extends Shared>(shared: S): S {
    const problems = problemsOf(shared);
    if (problems.length) throw new Error(`Draft "${shared.draft.name}" still has problems:\n${problems.join('\n')}`);
    return shared;
}

/** For Meta's own MCP server, with what the user still has to supply. */
function handoff(shared: Shared) {
    const input = shared.mode === 'template' && createTemplateInput(shared.draft);
    if (!input) return [];
    const { header, buttons } = shared.draft as TemplateDraft;
    const note = [
        "The input of whatsapp_biz_create_template on Meta's own MCP server. Add waba_id.",
        header.type !== 'none' &&
            header.type !== 'text' &&
            'Add one sample file: header_media_url, header_handle or header_media_from_template_id.',
        buttons.some(({ type }) => type === 'FLOW') &&
            'flow_id has to be a published Flow of that account. Add how the button opens it: flow_action "navigate" with navigate_screen, the id of its first screen, or "data_exchange" when its endpoint picks the screen.',
    ];
    return [`create_template.json: ${note.filter(Boolean).join(' ')}\n\`\`\`json\n${pretty(input)}\n\`\`\``];
}

const code = (shared: Shared, flowId: string | undefined, all: boolean) =>
    text(
        ...(shared.mode === 'flow' ? flowCode(shared.draft) : templateCode(shared.draft))
            .filter((tab) => all || (tab.id !== 'create' && tab.id !== 'json'))
            .map(({ file, note, lang, code }) => {
                const filled = flowId ? code.replace('YOUR_FLOW_ID', flowId) : code;
                return `${file}: ${note}\n\`\`\`${lang}\n${filled}\n\`\`\``;
            }),
        ...(all ? handoff(shared) : []),
    );

/**
 * Adds the design tools and returns the lookup for a draft that passes every check.
 * The hosted server answers each request on its own and remembers nothing, so there the link stands for the draft.
 */
export function designTools(server: McpServer, drafts: Drafts, hosted = false) {
    async function report(shared: Shared, full = false) {
        if (!fitsLink(shared)) {
            throw new Error('Too large for a draft: at most 10 buttons, 200 options and 5000 characters in one text.');
        }
        drafts.save(shared);
        const { name } = shared.draft;
        const problems = problemsOf(shared);
        return text(
            problems.length
                ? `Draft "${name}" has problems. Fix them and design it again:\n${problems.join('\n')}`
                : `Draft "${name}" passes every check.`,
            hosted
                ? `Preview, to give to the user in full: ${shortLink(shared)}`
                : full
                  ? `Preview: ${drafts.fullLink(shared)}`
                  : `Preview, on this computer while this session runs: ${await drafts.link(shared)}`,
            readable(shared),
        );
    }

    const linkChoice = (hosted ? {} : { fullLink }) as { fullLink: typeof fullLink };

    server.registerTool(
        'design_template',
        {
            title: 'Design a template',
            description:
                "Checks a message template against Meta's rules and returns a preview link. Needs no account and sends nothing. Call it again with the same name to change the draft.",
            inputSchema: { ...templateInput, ...linkChoice },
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
            inputSchema: { ...flowInput, ...linkChoice },
            annotations: OFFLINE,
        },
        guard(async ({ fullLink, ...input }) => report({ mode: 'flow', draft: toFlow(input) }, fullLink)),
    );

    server.registerTool(
        'open_draft',
        {
            title: 'Open a draft link',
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

    const ready = <K extends Kind>(kind: K, name: string) => passing(drafts.get(kind, name));

    if (hosted) {
        server.registerTool(
            'get_code',
            {
                ...CODE,
                inputSchema: { link: z.string().describe('The whole preview link of the draft'), flowId, all },
            },
            guard(async ({ link, flowId, all }) => code(passing(drafts.open(link)), flowId, all)),
        );
    } else {
        server.registerTool(
            'get_code',
            { ...CODE, inputSchema: { kind: z.enum(['template', 'flow']), draft: draftName, flowId, all } },
            guard(async ({ kind, draft, flowId, all }) => code(ready(kind, draft), flowId, all)),
        );
    }

    return ready;
}
