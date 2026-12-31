/** The MCP server for agents whose user signed in. It answers 404 until ACCOUNT_MCP_ENABLED is "true". */
import type { APIRoute } from 'astro';
import { handle } from '../../../../packages/mcp/src/login/server.ts';

export const prerender = false;

export const ALL: APIRoute = ({ request }) => handle(request);
