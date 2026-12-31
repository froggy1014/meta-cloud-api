/**
 * The server behind https://meta-cloud-api.site/account/mcp, where people sign in.
 * It is apart from /mcp, which takes no credentials, and answers 404 until ACCOUNT_MCP_ENABLED is "true".
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { version } from '../design.ts';
import { bearerToken, MCP_PATH, settings, siteOrigin } from './access.ts';
import { type Access, authenticate } from './auth.ts';

const METADATA_PATH = `/.well-known/oauth-protected-resource${MCP_PATH}`;
const MAX_BODY = 256 * 1024;

function createServer({ name }: Extract<Access, { ok: true }>): McpServer {
    const server = new McpServer({ name: 'whatsapp-account', version });
    server.registerTool(
        'whoami',
        {
            title: 'Connected account',
            description: 'Tells which account this agent is connected to, and which WhatsApp account belongs to it.',
            annotations: { readOnlyHint: true, openWorldHint: false },
        },
        () => ({ content: [{ type: 'text', text: JSON.stringify({ account: name, whatsapp: null }) }] }),
    );
    return server;
}

const notFound = () => new Response(null, { status: 404 });

/** Only a 401 says where to sign in. On the others an agent would sign in over and over. */
function refuse(request: Request, reason: Extract<Access, { ok: false }>['reason']): Response {
    const status = { login: 401, forbidden: 403, unavailable: 503 }[reason];
    const error = { login: 'unauthorized', forbidden: 'forbidden', unavailable: 'unavailable' }[reason];
    const metadata = `${siteOrigin(request.url)}${METADATA_PATH}`;
    return Response.json(
        { error },
        { status, headers: reason === 'login' ? { 'www-authenticate': `Bearer resource_metadata="${metadata}"` } : {} },
    );
}

export async function handle(request: Request, check: typeof authenticate = authenticate): Promise<Response> {
    if (!settings()) return notFound();
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
    const access = await check(bearerToken(request.headers.get('authorization')));
    if (!access.ok) return refuse(request, access.reason);

    const server = createServer(access);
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

/** Docs: https://www.rfc-editor.org/rfc/rfc9728 */
export function metadata(request: Request): Response {
    const config = settings();
    if (!config) return notFound();
    return Response.json({
        resource: `${siteOrigin(request.url)}${MCP_PATH}`,
        authorization_servers: [`${config.url}/auth/v1`],
        bearer_methods_supported: ['header'],
        scopes_supported: ['email'],
    });
}
