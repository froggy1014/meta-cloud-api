/** The MCP server for chats that connect by address. A browser that opens the address gets the guide. */
import type { APIRoute } from 'astro';
import { handle } from '../../../packages/mcp/src/hosted.ts';

export const prerender = false;

export const ALL: APIRoute = ({ request, redirect }) =>
    request.method === 'GET' && request.headers.get('accept')?.includes('text/html')
        ? redirect('/getting-started/ai-agents/')
        : handle(request);
