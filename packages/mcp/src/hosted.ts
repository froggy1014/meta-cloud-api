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
Never ask for an access token. This server cannot submit or send. Two others can, from the user's own account:
- Templates: Meta's own server, https://mcp.facebook.com/whatsapp_business_tools, where the user signs in with Meta. If its whatsapp_biz_ tools are here, get_code with all: true writes create_template.json, the input for whatsapp_biz_create_template. It creates no AUTHENTICATION templates and sends none with a FLOW button.
  Creating and sending are two decisions. For each, call the tool without confirm, show the user its whole summary with the account, and only after a new yes to exactly that call it again with the same arguments and confirm: true. If anything changes, ask again. Before you offer to send, check that this very template, by its id or by account, name and language, is APPROVED, and show the sender, the recipient and the text with the real values, never the examples.
- Flows, and templates in other apps: the server that runs on their computer, https://meta-cloud-api.site/getting-started/ai-agents/
A template with a FLOW button needs the id of a published Flow. Design the Flow first and use a placeholder id of digits until there is one.`;

const HEADERS = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type, accept, mcp-protocol-version, mcp-session-id',
};

/** Well above any draft, whose link has to fit into an address anyway. */
const MAX_BODY = 256 * 1024;

async function answer(request: Request): Promise<Response> {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
    // Every answer comes with its request, so there is no stream to open and no session to end.
    if (request.method !== 'POST') {
        const error = { code: -32000, message: 'Use POST' };
        return Response.json({ jsonrpc: '2.0', error, id: null }, { status: 405, headers: { allow: 'POST, OPTIONS' } });
    }
    const server = new McpServer({ name: 'whatsapp', version }, { instructions: INSTRUCTIONS });
    designTools(server, new Drafts(), true);
    const transport = new WebStandardStreamableHTTPServerTransport({
        enableJsonResponse: true,
        maxRequestBodySize: MAX_BODY,
    });
    await server.connect(transport);
    try {
        return await transport.handleRequest(request);
    } finally {
        await server.close();
    }
}

export async function handle(request: Request): Promise<Response> {
    const response = await answer(request);
    for (const [name, value] of Object.entries(HEADERS)) response.headers.set(name, value);
    return response;
}
