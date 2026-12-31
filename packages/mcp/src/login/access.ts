/** The switch, the addresses and the token header of the server behind the sign-in. */
import { isAuthorizationId } from './consent.ts';

const SITE = 'https://meta-cloud-api.site';
export const MCP_PATH = '/account/mcp';

/** Null unless the switch is on and the sign-in service is configured. Everything answers 404 then. */
export function settings(): { url: string; key: string } | null {
    const { ACCOUNT_MCP_ENABLED, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY: key } = process.env;
    const url = SUPABASE_URL?.replace(/\/+$/, '');
    return ACCOUNT_MCP_ENABLED === 'true' && url && key ? { url, key } : null;
}

/** Gives up in time to answer 503. Otherwise a service that hangs takes the whole request with it. */
export const authFetch: typeof fetch = (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(8000) });

export function bearerToken(header: string | null): string | null {
    return /^Bearer +(\S+)$/i.exec(header ?? '')?.[1] ?? null;
}

/**
 * This site's own address. It is not read from the request, whose host can be made up and is "localhost" on Vercel
 * for a host Astro does not know. Set ACCOUNT_MCP_ORIGIN to try the sign-in on your own computer.
 */
export function siteOrigin(): string {
    return process.env.ACCOUNT_MCP_ORIGIN || SITE;
}

/** Where to go after signing in: back to a waiting request, or to the account page. */
export function returnPath(path: string | undefined): string {
    const id = /^\/oauth\/consent\?authorization_id=(.+)$/.exec(path ?? '')?.[1];
    return path && isAuthorizationId(id) ? path : '/account/';
}
