/** The switch, the addresses and the token header of the server behind the sign-in. */
import { isAuthorizationId } from './consent.ts';

const SITE = 'https://meta-cloud-api.site';
export const MCP_PATH = '/account/mcp';

/** Null unless the switch is on and the sign-in service is configured. Everything answers 404 then. */
export function settings(): { url: string; key: string } | null {
    const { ACCOUNT_MCP_ENABLED, SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = process.env;
    return ACCOUNT_MCP_ENABLED === 'true' && url && key ? { url, key } : null;
}

export function bearerToken(header: string | null): string | null {
    return /^Bearer +(\S+)$/i.exec(header ?? '')?.[1] ?? null;
}

/** The host of a request can be made up, so only this computer is believed. */
export function siteOrigin(url: string): string {
    const { origin, hostname } = new URL(url);
    return hostname === 'localhost' || hostname === '127.0.0.1' ? origin : SITE;
}

/** Where to go after signing in: back to a waiting request, or to the account page. */
export function returnPath(path: string | undefined): string {
    const id = /^\/oauth\/consent\?authorization_id=(.+)$/.exec(path ?? '')?.[1];
    return path && isAuthorizationId(id) ? path : '/account/';
}
