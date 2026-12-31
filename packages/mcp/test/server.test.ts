import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { ElicitRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockCloudApi, type MockCloudApi } from '../../../src/testing/index.ts';
import { fromHash, toHash } from '../../../website/src/builder/share.ts';
import { flowStarters, templateStarters } from '../../../website/src/builder/starters.ts';
import { emptyButton, type TemplateDraft } from '../../../website/src/builder/template.ts';
import { createTemplateInput } from '../src/handoff.ts';
import { handle } from '../src/hosted.ts';
import { shortLink, unpack } from '../src/pack.ts';
import { createServer } from '../src/server.ts';

const reminder = {
    name: 'visit_reminder',
    category: 'UTILITY',
    language: 'ko',
    body: '{{name}}님, 내일 {{time}} 예약이 있어요.',
    samples: { name: '민지', time: '14:00' },
    buttons: [{ type: 'QUICK_REPLY', text: '확인' }],
};
const good = { ...reminder, body: `안녕하세요, ${reminder.body}` };
const booking = {
    name: 'Book a cut',
    category: 'APPOINTMENT_BOOKING',
    message: 'Pick a time.',
    button: 'Book',
    screens: [
        {
            title: 'Your visit',
            button: 'Book',
            fields: [
                { kind: 'date', label: 'Day' },
                { kind: 'area', label: 'Notes' },
            ],
        },
    ],
};

const GRAPH = 'https://graph.facebook.com/v23.0';

let mock: MockCloudApi;
let project: string;
let close = async () => {};

/** `answer` is what the user picks when asked; without it the client cannot ask. */
async function connect(answer?: 'accept' | 'decline' | 'cancel') {
    const client = new Client(
        { name: 'test', version: '1' },
        { capabilities: answer ? { elicitation: { form: {} } } : {} },
    );
    const asked: string[] = [];
    if (answer) {
        client.setRequestHandler(ElicitRequestSchema, async ({ params }) => {
            asked.push(params.message);
            return { action: answer, ...(answer === 'accept' && { content: {} }) };
        });
    }
    const [here, there] = InMemoryTransport.createLinkedPair();
    await Promise.all([createServer().connect(there), client.connect(here)]);
    close = () => client.close();
    const call = async (name: string, args: Record<string, unknown> = {}) => {
        const result = await client.callTool({ name, arguments: args });
        const said = (result.content as { text: string }[]).map(({ text }) => text).join('\n\n');
        return { said, failed: result.isError === true };
    };
    return { client, call, asked };
}

beforeEach(() => {
    project = mkdtempSync(join(tmpdir(), 'mcp-'));
    vi.stubEnv('CLAUDE_PROJECT_DIR', project);
    vi.stubEnv('CLOUD_API_ACCESS_TOKEN', 'secret-token');
    vi.stubEnv('WA_BUSINESS_ACCOUNT_ID', '777');
    vi.stubEnv('WA_PHONE_NUMBER_ID', '555');
    mock = createMockCloudApi().install();
});
afterEach(async () => {
    mock.restore();
    vi.unstubAllEnvs();
    await close();
});

describe('designing', () => {
    it('reports problems, then passes the corrected draft', async () => {
        const { call } = await connect();
        expect((await call('design_template', reminder)).said).toContain('body: Start and end with words');
        const { said } = await call('design_template', good);
        expect(said).toContain('passes every check');
        expect(said).toContain('안녕하세요, 민지님, 내일 14:00');
        expect(mock.requests).toHaveLength(0);
    });

    it('links to a draft the builder can read', async () => {
        const { call } = await connect();
        for (const [tool, args, mode] of [
            ['design_template', good, 'template'],
            ['design_flow', booking, 'flow'],
        ] as const) {
            const link = (await call(tool, args)).said.match(/http:\/\/localhost\S+/)?.[0] ?? '';
            const response = await fetch(link, { redirect: 'manual' });
            const location = response.headers.get('location') ?? '';
            expect(location).toContain('https://meta-cloud-api.site/builder/#');
            expect(fromHash(new URL(location).hash)).toMatchObject({ mode, draft: { name: args.name } });
            expect((await fetch(new URL('/other', link))).status).toBe(404);
        }
    });

    it('leaves long answers optional unless told otherwise', async () => {
        const { call } = await connect();
        const { said } = await call('design_flow', booking);
        expect(said).toContain('- Notes (optional)');
        expect(said).not.toContain('- Day (optional)');
    });

    it('reads back a link edited in the builder', async () => {
        const { call } = await connect();
        const { draft } = templateStarters[0];
        const link = `https://meta-cloud-api.site/builder/${toHash({ mode: 'template', draft })}`;
        expect((await call('open_draft', { link })).said).toContain(draft.body.split('{{')[0]);
        expect((await call('get_code', { kind: 'template', draft: draft.name })).said).toContain(
            'wa.messages.template',
        );
        expect((await call('open_draft', { link: link.slice(0, 80) })).failed).toBe(true);
    });

    it('accepts every example of the builder', async () => {
        const { call } = await connect();
        for (const { draft } of templateStarters) {
            expect((await call('design_template', { ...draft })).said).toContain('passes every check');
        }
        for (const { draft } of flowStarters) {
            expect((await call('design_flow', { ...draft })).said).toContain('passes every check');
        }
    });

    it('fills the Flow id into the code', async () => {
        const { call } = await connect();
        await call('design_flow', booking);
        const { said } = await call('get_code', { kind: 'flow', draft: booking.name, flowId: '42' });
        expect(said).toContain("flowId: '42'");
        expect(said).toContain('nfm_reply');
    });
});

describe('asking first', () => {
    it.each(['decline', 'cancel', undefined] as const)('sends nothing on %s', async (answer) => {
        const { call } = await connect(answer);
        await call('design_template', good);
        await call('design_flow', booking);
        mock.on('GET', '/42/assets', () => ({ data: [{ asset_type: 'FLOW_JSON', download_url: `${GRAPH}/file` }] }));
        mock.on('GET', '/file', () => ({ screens: [] }));
        const message = { type: 'text', body: 'Hi' };
        for (const [tool, args] of [
            ['submit_template', { draft: good.name }],
            ['submit_flow', { draft: booking.name }],
            ['publish_flow', { flowId: '42' }],
            ['send_message', { to: '15551234567', message }],
        ] as const) {
            expect((await call(tool, args)).said).toMatch(/Nothing was sent/);
        }
        expect(mock.requests.filter(({ method }) => method !== 'GET')).toHaveLength(0);
    });

    it('does not let the agent overrule a no', async () => {
        const { call } = await connect('decline');
        await call('design_template', good);
        await call('submit_template', { draft: good.name, approval: 'yes' });
        expect(mock.requests).toHaveLength(0);
    });

    it.each([
        undefined,
        'cancel',
    ] as const)('gives a code that works once, for the same request (%s)', async (answer) => {
        const { call } = await connect(answer);
        await call('design_template', good);
        const submit = (approval?: string) => call('submit_template', { draft: good.name, approval });
        const code = async (guess?: string) => (await submit(guess)).said.match(/approval: "(\w+)"/)?.[1];

        const stale = await code('made-up');
        await call('design_template', { ...good, footer: 'New' });
        expect(await code(stale)).toBeTruthy();
        const fresh = await code();
        expect((await submit(fresh)).said).toContain('Submitted');
        expect((await submit(fresh)).said).toContain('Nothing was sent yet');
        expect(mock.requestsTo('POST', '/777/message_templates')).toHaveLength(1);
    });

    it('marks the tools that change something', async () => {
        const { client } = await connect();
        const { tools } = await client.listTools();
        const writes = tools.filter(({ annotations }) => !annotations?.readOnlyHint).map(({ name }) => name);
        expect(writes).toEqual(['submit_template', 'submit_flow', 'publish_flow', 'send_message']);
    });
});

describe('the account', () => {
    it('submits what was shown', async () => {
        const { call, asked } = await connect('accept');
        await call('design_template', good);
        expect((await call('submit_template', { draft: good.name })).said).toContain('status PENDING');
        expect(asked[0]).toContain('안녕하세요, 민지님');
        expect(mock.requestsTo('POST', '/777/message_templates')[0].body).toMatchObject({
            name: 'visit_reminder',
            parameter_format: 'NAMED',
        });
    });

    it('refuses a draft with problems before asking', async () => {
        const { call, asked } = await connect('accept');
        await call('design_template', reminder);
        expect((await call('submit_template', { draft: reminder.name })).failed).toBe(true);
        expect(asked).toHaveLength(0);
    });

    it('uploads the sample file of a media header', async () => {
        mock.on('GET', '/app', () => ({ id: '99' }));
        mock.on('POST', '/99/uploads', () => ({ id: 'upload:abc' }));
        mock.on('POST', '/upload:abc', () => ({ h: 'handle-1' }));
        writeFileSync(join(project, 'photo.png'), 'png');
        const { call } = await connect('accept');
        await call('design_template', { ...good, header: { type: 'image' } });
        expect((await call('submit_template', { draft: good.name })).said).toContain('pass headerFile');
        expect((await call('submit_template', { draft: good.name, headerFile: 'clip.mp4' })).failed).toBe(true);
        const { said } = await call('submit_template', { draft: good.name, headerFile: 'photo.png' });
        expect(said).toContain('Submitted');
        expect(mock.requestsTo('POST', '/99/uploads')[0].query).toMatchObject({
            file_length: '3',
            file_type: 'image/png',
        });
        expect(JSON.stringify(mock.requestsTo('POST', '/777/message_templates')[0].body)).toContain('handle-1');
    });

    it('creates, updates and publishes a Flow', async () => {
        mock.on('POST', '/777/flows', () => ({ id: '42', success: true, validation_errors: [] }));
        mock.on('POST', '/42/assets', () => ({ success: true, validation_errors: [{ message: 'Bad' }] }));
        mock.on('POST', '/42/publish', () => ({ success: true }));
        let version = 1;
        let endpoint = 'https://example.com/flow';
        const stored = () => JSON.stringify({ version, screens: [{ title: 'Your visit', layout: { children: [] } }] });
        mock.on('GET', '/42/assets', () => ({ data: [{ asset_type: 'FLOW_JSON', download_url: `${GRAPH}/file` }] }));
        mock.on('GET', '/file', () => new Response(stored()));
        mock.on('GET', '/42', ({ query }) =>
            query.fields?.includes('endpoint_uri')
                ? { id: '42', name: 'Book a cut', endpoint_uri: endpoint }
                : { id: '42', preview: { preview_url: 'https://meta/p' } },
        );
        const { call, asked } = await connect('accept');
        await call('design_flow', booking);
        const created = await call('submit_flow', { draft: booking.name });
        expect(created.said).toContain('Flow id 42, not published');
        expect(created.said).toContain('https://meta/p');
        expect(mock.requestsTo('POST', '/777/flows')[0].body).toMatchObject({ categories: '["APPOINTMENT_BOOKING"]' });
        expect((await call('submit_flow', { draft: booking.name, flowId: '42' })).said).toContain(
            'Meta found problems',
        );
        expect((await call('publish_flow', { flowId: '42' })).said).toContain('Published');
        expect(asked.at(-1)).toMatch(/"Book a cut" \(42\)[\s\S]*# Your visit/);

        mock.on('GET', '/file', () => new Response(`${stored()}${' '.repeat(version++)}`));
        expect((await call('publish_flow', { flowId: '42' })).said).toContain('changed while');
        expect(mock.requestsTo('POST', '/42/publish')).toHaveLength(1);
        expect(asked.at(-1)).toContain(`Answers go to: ${endpoint}`);
        mock.on('GET', '/file', () => {
            endpoint = `${endpoint}/other`;
            return new Response(stored());
        });
        expect((await call('publish_flow', { flowId: '42' })).said).toContain('changed while');
        expect(mock.requestsTo('POST', '/42/publish')).toHaveLength(1);
    });

    it('sends a Flow with live choices only with its endpoint', async () => {
        mock.on('POST', '/777/flows', () => ({ id: '42', success: true, validation_errors: [] }));
        mock.on('POST', '/42/assets', () => ({ success: true, validation_errors: [] }));
        mock.on('POST', '/42', () => ({ success: true }));
        mock.on('GET', '/42', () => ({ id: '42' }));
        const { call, asked } = await connect('accept');
        const live = flowStarters.find(({ id }) => id === 'live')?.draft as (typeof flowStarters)[0]['draft'];
        const endpoint = 'https://example.com/api/flow';
        expect((await call('design_flow', { ...live })).said).toContain('- Time: (from the server)');
        expect((await call('submit_flow', { draft: live.name })).said).toContain('as endpoint');
        expect(mock.requests).toHaveLength(0);
        expect((await call('submit_flow', { draft: live.name, endpoint })).said).toContain('Before publish_flow');
        expect(asked.at(-1)).toContain(`Answers go to: ${endpoint}`);
        expect(mock.requestsTo('POST', '/777/flows')[0].body).toMatchObject({ endpoint_uri: endpoint });
        await call('submit_flow', { draft: live.name, endpoint, flowId: '42' });
        expect(mock.requestsTo('POST', '/42')[0].body).toMatchObject({ endpoint_uri: endpoint });
        expect((await call('submit_flow', { draft: live.name, flowId: '42' })).said).toContain('as endpoint');
        mock.on('POST', '/42', () => new Response('{}', { status: 400 }));
        expect((await call('submit_flow', { draft: live.name, endpoint, flowId: '42' })).said).toContain(
            'replaced, but not the endpoint',
        );
        const { said } = await call('get_code', { kind: 'flow', draft: live.name });
        for (const file of ['send.ts', 'app/api/flow/route.ts', 'flow-keys.ts']) expect(said).toContain(`${file}:`);

        await call('design_flow', booking);
        expect((await call('submit_flow', { draft: booking.name, endpoint })).said).toContain('needs no endpoint');
    });

    it('replaces a template only when the update can carry the whole draft', async () => {
        let language = 'ko';
        mock.on('GET', '/777/message_templates', () => ({
            data: [{ id: '31', name: good.name, language, category: 'UTILITY' }],
        }));
        mock.on('POST', '/31', () => ({ success: true }));
        const { call } = await connect('accept');
        await call('design_template', good);
        expect((await call('submit_template', { draft: good.name, templateId: '31' })).said).toContain('was replaced');
        language = 'en_US';
        expect((await call('submit_template', { draft: good.name, templateId: '31' })).said).toContain('cannot change');
        expect((await call('submit_template', { draft: good.name, templateId: '32' })).said).toContain('is not called');
        expect(mock.requestsTo('POST', '/31')).toHaveLength(1);
        expect(mock.requestsTo('POST', '/32')).toHaveLength(0);
    });

    it('refuses ids that would send the token elsewhere', async () => {
        vi.stubEnv('WA_BUSINESS_ACCOUNT_ID', 'https://evil.example/x');
        const { call } = await connect();
        expect((await call('list_templates')).said).toContain('WA_BUSINESS_ACCOUNT_ID must be digits only');
        expect(mock.requests).toHaveLength(0);
    });

    it('sends each kind of message', async () => {
        const { call, asked } = await connect('accept');
        const parts = [
            { type: 'BODY', text: 'Hello {{1}}' },
            { type: 'BUTTONS', buttons: [{ type: 'URL', text: 'Shop', url: 'https://shop.example' }] },
        ];
        mock.on('GET', '/777/message_templates', () => ({
            data: [{ name: 'hello', language: 'ko', components: parts }],
        }));
        mock.on('GET', '/777/phone_numbers', () => ({ data: [{ id: '555' }] }));
        const to = '15551234567';
        const components = [{ type: 'body', parameters: [{ type: 'text', text: 'Ana' }] }];
        await call('send_message', { to, message: { type: 'text', body: 'Hi' } });
        await call('send_message', { to, message: { type: 'template', name: 'hello', language: 'ko', components } });
        await call('send_message', {
            to,
            message: { type: 'flow', flowId: '42', text: 'T', button: 'B', unpublished: true, token: 'ana' },
        });
        expect(asked[1]).toMatch(/Hello \{\{1\}\}[\s\S]*\[Shop: https:\/\/shop\.example\][\s\S]*Ana/);
        expect(asked[2]).toContain('the unpublished Flow 42');
        expect(mock.sentMessages()).toMatchObject([
            { type: 'text', text: { body: 'Hi' } },
            { type: 'template', template: { name: 'hello', language: { code: 'ko' }, components } },
            {
                type: 'interactive',
                interactive: { action: { parameters: { flow_id: '42', mode: 'draft', flow_token: 'ana' } } },
            },
        ]);
    });

    it('sends a template only as it was shown, from its own account', async () => {
        let body = 'Hello';
        let phone = '556';
        mock.on('GET', '/777/phone_numbers', () => ({ data: [{ id: phone }] }));
        // Meta signs the link to the sample file anew on every read.
        let reads = 0;
        const header = () => ({
            type: 'HEADER',
            format: 'IMAGE',
            example: { header_handle: [`https://cdn/x?${++reads}`] },
        });
        mock.on('GET', '/777/message_templates', () => ({
            data: [{ name: 'hello', language: 'ko', components: [header(), { type: 'BODY', text: body }] }],
        }));
        const { call } = await connect();
        const send = async (approval?: string) =>
            (
                await call('send_message', {
                    to: '15551234567',
                    message: { type: 'template', name: 'hello', language: 'ko' },
                    approval,
                })
            ).said;
        expect(await send()).toContain('does not belong');
        phone = '555';
        const code = (await send()).match(/approval: "(\w+)"/)?.[1];
        body = 'Changed';
        expect(await send(code)).toContain('Nothing was sent yet');
        body = 'Hello';
        expect(await send(code)).toContain('Meta accepted it');
        expect(mock.sentMessages()).toHaveLength(1);
    });

    it('does not carry an approval over to another account', async () => {
        const { call } = await connect();
        const message = { type: 'text', body: 'Hi' };
        const send = (approval?: string) => call('send_message', { to: '15551234567', message, approval });
        const code = (await send()).said.match(/approval: "(\w+)"/)?.[1];
        vi.stubEnv('WA_PHONE_NUMBER_ID', '556');
        expect((await send(code)).said).toContain('id 556');
        expect(mock.sentMessages()).toHaveLength(0);
    });

    it('refuses sample files that are too large', async () => {
        writeFileSync(join(project, 'big.png'), Buffer.alloc(5 * 1024 * 1024 + 1));
        const { call, asked } = await connect('accept');
        await call('design_template', { ...good, header: { type: 'image' } });
        const { said } = await call('submit_template', { draft: good.name, headerFile: 'big.png' });
        expect(said).toContain('up to 5 MB');
        expect(asked).toHaveLength(0);
    });

    it('asks Meta for the reason of a rejection', async () => {
        const { call } = await connect();
        await call('list_templates', { status: 'REJECTED' });
        expect(mock.requests[0].query.fields).toContain('rejected_reason');
        expect(mock.requests[0].query.status).toBe('REJECTED');
    });

    it("passes on Meta's explanation", async () => {
        mock.fail('POST', '/777/message_templates', { code: 100, message: 'Invalid', error_user_msg: 'Name is taken' });
        const { call } = await connect('accept');
        await call('design_template', good);
        const { said, failed } = await call('submit_template', { draft: good.name });
        expect(failed).toBe(true);
        expect(said).toContain('Name is taken');
    });

    it('reads .env.local without showing the token', async () => {
        vi.stubEnv('CLOUD_API_ACCESS_TOKEN', '');
        const { call } = await connect();
        expect((await call('list_flows')).said).toContain('Missing CLOUD_API_ACCESS_TOKEN');
        expect((await call('check_setup')).said).toContain('CLOUD_API_ACCESS_TOKEN: missing');
        writeFileSync(join(project, '.env.local'), 'CLOUD_API_ACCESS_TOKEN=from-file');
        mock.on('GET', '/777/phone_numbers', () => ({ data: [{ id: '555', verified_name: 'Salon' }] }));
        const { said } = await call('check_setup');
        expect(said).toContain('CLOUD_API_ACCESS_TOKEN: set');
        expect(said).toContain('"used": true');
        expect(said).not.toContain('from-file');
        expect(mock.requests.at(-1)?.headers.authorization).toBe('Bearer from-file');
    });

    it('ignores values left as in .env.sample', async () => {
        vi.stubEnv('CLOUD_API_ACCESS_TOKEN', '');
        const { call } = await connect();
        const rest = 'CLOUD_API_VERSION=<YOUR_CLOUD_API_VERSION>';
        writeFileSync(join(project, '.env.local'), `CLOUD_API_ACCESS_TOKEN=<YOUR_CLOUD_API_ACCESS_TOKEN>\n${rest}`);
        expect((await call('check_setup')).said).toContain('CLOUD_API_ACCESS_TOKEN: missing');
        writeFileSync(join(project, '.env.local'), `CLOUD_API_ACCESS_TOKEN=from-file\n${rest}`);
        mock.on('GET', '/777/phone_numbers', () => ({ data: [] }));
        expect((await call('check_setup')).failed).toBeFalsy();
        expect(mock.requests).toHaveLength(1);
    });
});

describe('the hosted server', () => {
    const ADDRESS = 'https://meta-cloud-api.site/mcp';

    it('designs without an account and remembers nothing', async () => {
        const client = new Client({ name: 'test', version: '1' });
        const fetch = (url: string | URL, init?: RequestInit) => handle(new Request(url, init));
        await client.connect(new StreamableHTTPClientTransport(new URL(ADDRESS), { fetch }));
        const call = async (name: string, args: Record<string, unknown>) =>
            ((await client.callTool({ name, arguments: args })).content as { text: string }[])[0].text;

        const { tools } = await client.listTools();
        expect(tools.map(({ name }) => name)).toEqual(['design_template', 'design_flow', 'open_draft', 'get_code']);
        const link = (await call('design_flow', booking)).match(/https:\S+\/d\/\S+/)?.[0] ?? '';
        expect(await call('get_code', { link, flowId: '42' })).toContain("flowId: '42'");
        expect(await call('open_draft', { link })).toContain('Book a cut');
        const broken = (await call('design_template', reminder)).match(/https:\S+\/d\/\S+/)?.[0];
        expect(await call('get_code', { link: broken })).toContain('still has problems');
        expect(mock.requests).toHaveLength(0);
        await client.close();
    });

    it("hands a template over to Meta's own server without calling anyone", async () => {
        const outbound = vi.fn(() => Promise.reject(new Error('The hosted server must not call out')));
        vi.stubGlobal('fetch', outbound);
        const client = new Client({ name: 'test', version: '1' });
        const fetch = (url: string | URL, init?: RequestInit) => handle(new Request(url, init));
        await client.connect(new StreamableHTTPClientTransport(new URL(ADDRESS), { fetch }));
        const instructions = client.getInstructions() ?? '';
        for (const rule of ['whatsapp_biz_', 'access token', 'confirm: true', 'APPROVED'])
            expect(instructions).toContain(rule);

        const { tools } = await client.listTools();
        const inputs = tools.flatMap(({ inputSchema }) => Object.keys(inputSchema.properties ?? {}));
        expect(inputs.filter((name) => /token|secret|account|password/i.test(name))).toEqual([]);

        const design = await client.callTool({
            name: 'design_template',
            arguments: {
                ...good,
                buttons: [
                    { type: 'URL', text: 'Move it', value: 'https://example.com/v/{{1}}', sample: 'a-1' },
                    { type: 'QUICK_REPLY', text: 'OK' },
                ],
            },
        });
        const link = (design.content as { text: string }[])[0].text.match(/https:\S+\/d\/\S+/)?.[0];
        const { content } = await client.callTool({ name: 'get_code', arguments: { link, all: true } });
        const said = (content as { text: string }[])[0].text;
        const input = JSON.parse(said.match(/create_template\.json:.*\n```json\n([\s\S]*?)\n```/)?.[1] ?? '');
        expect(input).toEqual({
            template_name: 'visit_reminder',
            language: 'ko',
            category: 'UTILITY',
            parameter_format: 'NAMED',
            body_text: good.body,
            body_named_example: { name: '민지', time: '14:00' },
            buttons: [
                { type: 'URL', text: 'Move it', url: 'https://example.com/v/{{1}}', url_example: 'a-1' },
                { type: 'QUICK_REPLY', text: 'OK' },
            ],
        });

        const flow = await client.callTool({
            name: 'design_template',
            arguments: { ...good, buttons: [{ type: 'FLOW', text: 'Book', value: '42' }] },
        });
        const flowLink = (flow.content as { text: string }[])[0].text.match(/https:\S+\/d\/\S+/)?.[0];
        const flowCode = await client.callTool({ name: 'get_code', arguments: { link: flowLink, all: true } });
        expect((flowCode.content as { text: string }[])[0].text).toContain(
            'flow_action "navigate" with navigate_screen',
        );

        expect(outbound).not.toHaveBeenCalled();
        await client.close();
    });

    it("fills Meta's tool for numbered variables, media and other buttons", () => {
        const [{ draft: starter }] = templateStarters;
        const draft: TemplateDraft = {
            ...starter,
            category: 'MARKETING',
            header: { type: 'text', text: 'Hi {{1}}!' },
            body: 'Order {{2}} for {{1}} is here.',
            footer: 'Bye',
            samples: { 1: 'Mina', 2: 'A-7' },
            buttons: [
                { ...emptyButton('PHONE_NUMBER'), text: 'Call', value: '+15550100' },
                { ...emptyButton('COPY_CODE'), value: 'SAVE10' },
                { ...emptyButton('FLOW'), text: 'Book', value: '42' },
            ],
        };
        expect(createTemplateInput(draft)).toMatchObject({
            header_text: 'Hi {{1}}!',
            header_example: 'Mina',
            body_example: ['Mina', 'A-7'],
            footer_text: 'Bye',
            buttons: [
                { type: 'PHONE_NUMBER', text: 'Call', phone_number: '+15550100' },
                { type: 'COPY_CODE', example: 'SAVE10' },
                { type: 'FLOW', text: 'Book', flow_id: '42' },
            ],
        });
        const image = createTemplateInput({ ...draft, header: { type: 'image', text: '' } });
        expect(image).toMatchObject({ header_format: 'IMAGE' });
        expect(image).not.toHaveProperty('header_text');
        expect(createTemplateInput({ ...draft, category: 'AUTHENTICATION' })).toBeNull();
        const named = { ...draft, header: { type: 'text', text: 'Hi {{name}}!' }, body: 'Hello.' } as const;
        expect(createTemplateInput({ ...named, samples: { name: 'Mina' } })).toMatchObject({
            parameter_format: 'NAMED',
            header_named_example: { name: 'Mina' },
        });
    });

    it('hands a draft over to the server on the computer', async () => {
        const { call } = await connect();
        const link = shortLink({ mode: 'template', draft: templateStarters[0].draft });
        expect((await call('open_draft', { link })).said).toContain('passes every check');
    });

    it('opens only whole drafts', () => {
        for (const { draft } of flowStarters) {
            const code = shortLink({ mode: 'flow', draft }).split('/d/')[1];
            expect(fromHash(unpack(code) ?? '')).toMatchObject({ mode: 'flow', draft });
            expect(unpack(code.slice(0, -20))).toBeNull();
        }
        expect(unpack(deflateRawSync('x'.repeat(1_000_000)).toString('base64url'))).toBeNull();
        expect(unpack(deflateRawSync('{"mode":"other","draft":{}}').toString('base64url'))).toBeNull();
    });

    it('stops at drafts no link can carry', async () => {
        const { call } = await connect();
        const [screen] = booking.screens;
        const options = Array.from({ length: 201 }, (_, i) => `${i}`);
        const fields = [{ kind: 'input', label: 'Name', options }];
        const large = await call('design_flow', { ...booking, screens: [{ ...screen, fields }] });
        expect(large.failed).toBe(true);
        const started = performance.now();
        const spaces = await call('design_template', { ...good, body: `{{${' '.repeat(200_000)}` });
        expect(spaces.said).toContain('Too large');
        await call('design_template', { ...good, body: `a {{${' '.repeat(4_900)}` });
        expect(performance.now() - started).toBeLessThan(1000);
    });

    it('refuses what it cannot read', async () => {
        const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
        const post = (body: string) => handle(new Request(ADDRESS, { method: 'POST', body, headers }));
        expect((await post('no')).status).toBe(400);
        expect((await post(`"${'가'.repeat(100_000)}"`)).status).toBe(413);
        expect((await handle(new Request(ADDRESS))).status).toBe(405);
        const preflight = await handle(new Request(ADDRESS, { method: 'OPTIONS' }));
        expect(preflight.headers.get('access-control-allow-origin')).toBe('*');
    });
});
