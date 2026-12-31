/** Opens a draft of the hosted MCP server in the builder. */
import type { APIRoute } from 'astro';
import { unpack } from '../../../../packages/mcp/src/pack.ts';

export const prerender = false;

export const GET: APIRoute = ({ params }) => {
    // Without a draft the builder says that the link is incomplete. The hash has only letters, digits, #, =, - and _.
    const hash = unpack(params.draft ?? '') ?? '#flow=';
    // A page and not a redirect: a whole draft can be longer than a header may be.
    return new Response(
        `<!doctype html><title>Opening the draft</title><script>location.replace('/builder/${hash}')</script>`,
        {
            headers: {
                'content-type': 'text/html; charset=utf-8',
                'x-robots-tag': 'noindex',
                'referrer-policy': 'no-referrer',
                'cache-control': 'no-store',
            },
        },
    );
};
