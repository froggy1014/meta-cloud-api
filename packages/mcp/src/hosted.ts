/**
 * The server behind https://meta-cloud-api.site/mcp, for chats that connect by address and cannot start a program.
 * It has only the design tools: it takes no credentials, reaches no account and keeps no draft.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { designTools, version } from './design.ts';
import { Drafts } from './drafts.ts';

const INSTRUCTIONS = `Design WhatsApp message templates and Flows (forms inside a chat). Nothing here reaches a WhatsApp account.
1. Write the draft yourself with design_template or design_flow, in the customer's language. Fix every problem it reports before you show it.
2. Give the user the whole preview link. They can edit there and paste the link back: read it with open_draft.
3. get_code takes that link and returns the TypeScript.
Never ask for an access token. To submit and send from their own account, the user adds the server that runs on their computer: https://meta-cloud-api.site/getting-started/ai-agents/
A template with a FLOW button needs the id of a published Flow. Design the Flow first and use a placeholder id of digits until there is one.`;

const HEADERS = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type, accept, mcp-protocol-version, mcp-session-id',
};

/** Well above any draft, whose link has to fit into an address anyway. */
const MAX_BODY = 256 * 1024;

const refuse = (status: number, message: string, headers = {}) =>
    Response.json({ jsonrpc: '2.0', error: { code: -32000, message }, id: null }, { status, headers });

async function answer(request: Request): Promise<Response> {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
    // Every answer comes with its request, so there is no stream to open and no session to end.
    if (request.method !== 'POST') return refuse(405, 'Use POST', { allow: 'POST, OPTIONS' });
    const body = await request.text();
    if (body.length > MAX_BODY) return refuse(413, 'Request too large');
    let parsedBody: unknown;
    try {
        parsedBody = JSON.parse(body);
    } catch {
        return refuse(400, 'Not JSON');
    }
    const server = new McpServer({ name: 'whatsapp', version }, { instructions: INSTRUCTIONS });
    designTools(server, new Drafts(), true);
    const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
    await server.connect(transport);
    try {
        return await transport.handleRequest(request, { parsedBody });
    } finally {
        await server.close();
    }
}

export async function handle(request: Request): Promise<Response> {
    const response = await answer(request);
    for (const [name, value] of Object.entries(HEADERS)) response.headers.set(name, value);
    return response;
}
