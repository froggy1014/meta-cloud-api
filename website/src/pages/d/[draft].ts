/** Opens a draft of the hosted MCP server in the builder. */
import type { APIRoute } from 'astro';
import { unpack } from '../../../../packages/mcp/src/pack.ts';

export const prerender = false;

export const GET: APIRoute = ({ params }) => {
    const hash = unpack(params.draft ?? '');
    // Without a draft the builder says that the link is incomplete.
    const headers = {
        location: `/builder/${hash ?? '#flow='}`,
        'x-robots-tag': 'noindex',
        'cache-control': 'no-store',
    };
    return new Response(null, { status: 302, headers });
};
