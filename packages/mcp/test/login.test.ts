import { existsSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { AuthApiError, AuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bearerToken, returnPath, settings, siteOrigin } from '../src/login/access.ts';
import { authenticate, signedIn } from '../src/login/auth.ts';
import {
    AGENT_LOGOS,
    agentLogo,
    agentName,
    decide,
    isAuthorizationId,
    loadConsent,
    redirectLabel,
    safeRedirect,
} from '../src/login/consent.ts';
import { handle, metadata } from '../src/login/server.ts';

const ADDRESS = 'https://meta-cloud-api.site/account/mcp';
const gone = new AuthApiError('gone', 403, 'session_not_found');
const down = new AuthRetryableFetchError('down', 0);
const user = { id: 'u1', email: 'mina@example.com', user_metadata: { user_name: 'mina' } };

beforeEach(() => {
    vi.stubEnv('ACCOUNT_MCP_ENABLED', 'true');
    vi.stubEnv('SUPABASE_URL', 'https://ref.supabase.co');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'public');
});
afterEach(() => vi.unstubAllEnvs());

function fake({
    claims = { sub: 'u1', client_id: 'c1' } as object | null,
    claimsError = null as unknown,
    userError = null as unknown,
    oauth = {} as Record<string, unknown>,
} = {}) {
    return {
        auth: {
            getClaims: async () => ({ data: claims && { claims }, error: claimsError }),
            getUser: async () => ({ data: { user: userError ? null : user }, error: userError }),
            oauth,
        },
    } as unknown as SupabaseClient;
}

describe('the switch', () => {
    it('is off unless everything is set', () => {
        expect(settings()).toEqual({ url: 'https://ref.supabase.co', key: 'public' });
        for (const name of ['ACCOUNT_MCP_ENABLED', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']) {
            vi.stubEnv(name, '');
            expect(settings()).toBeNull();
            vi.unstubAllEnvs();
            vi.stubEnv('ACCOUNT_MCP_ENABLED', 'true');
            vi.stubEnv('SUPABASE_URL', 'https://ref.supabase.co');
            vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'public');
        }
        vi.stubEnv('ACCOUNT_MCP_ENABLED', '1');
        expect(settings()).toBeNull();
    });

    it('hides the server and its metadata', async () => {
        vi.stubEnv('ACCOUNT_MCP_ENABLED', '');
        expect((await handle(new Request(ADDRESS, { method: 'POST' }))).status).toBe(404);
        expect(metadata().status).toBe(404);
    });
});

describe('addresses', () => {
    it('reads only bearer tokens', () => {
        expect(bearerToken('Bearer abc')).toBe('abc');
        for (const header of ['Basic abc', 'Bearer ', 'Bearer a b', null]) expect(bearerToken(header)).toBeNull();
    });

    it('knows its own address from the settings, not from the request', () => {
        expect(siteOrigin()).toBe('https://meta-cloud-api.site');
        vi.stubEnv('ACCOUNT_MCP_ORIGIN', 'http://localhost:4321');
        expect(siteOrigin()).toBe('http://localhost:4321');
    });

    it('returns after sign-in only to its own pages', () => {
        expect(returnPath('/oauth/consent?authorization_id=abc')).toBe('/oauth/consent?authorization_id=abc');
        for (const path of ['//evil.com', 'https://evil.com', '/oauth/consent?authorization_id=../x', '/x', undefined])
            expect(returnPath(path)).toBe('/account/');
    });
});

describe('checking a token', () => {
    const reason = async (over: Parameters<typeof fake>[0]) => {
        const result = await authenticate('t', () => fake(over));
        return result.ok ? 'ok' : result.reason;
    };

    it('lets a connected agent in', async () => {
        expect(await authenticate('t', () => fake())).toEqual({ ok: true, userId: 'u1', name: 'mina', clientId: 'c1' });
    });

    it('asks to sign in again without a token, or with one that is wrong, expired, revoked or from the website', async () => {
        expect(await authenticate(null)).toEqual({ ok: false, reason: 'login' });
        expect(await reason({ claims: null })).toBe('login');
        expect(await reason({ claims: { sub: 'u1' } })).toBe('login');
        expect(await reason({ userError: gone })).toBe('login');
    });

    it('refuses a banned user without asking them to sign in', async () => {
        expect(await reason({ userError: new AuthApiError('banned', 403, 'user_banned') })).toBe('forbidden');
    });

    it('does not mistake an outage for a lost sign-in', async () => {
        expect(await reason({ claims: null, claimsError: down })).toBe('unavailable');
        expect(await reason({ userError: down })).toBe('unavailable');
        expect(await reason({ userError: new AuthApiError('slow down', 429, 'over_request_rate_limit') })).toBe(
            'unavailable',
        );
        expect(await reason({ userError: new AuthApiError('broken', 500, undefined) })).toBe('unavailable');
    });
});

describe('signing in to the website', () => {
    it('knows the user, and tells an outage from nobody', async () => {
        expect(await signedIn(fake({ claims: { sub: 'u1' } }))).toMatchObject({ id: 'u1' });
        expect(await signedIn(fake({ claims: { sub: 'u1' }, userError: gone }))).toBe('nobody');
        expect(await signedIn(fake({ claims: { sub: 'u1' }, userError: down }))).toBe('unavailable');
        expect(await signedIn(fake({ claims: null }))).toBe('nobody');
        expect(await signedIn(fake({ claims: null, claimsError: down }))).toBe('unavailable');
    });

    it("does not take an agent's token, which could then allow and cut other agents", async () => {
        expect(await signedIn(fake({ claims: { sub: 'u1', client_id: 'c1' } }))).toBe('nobody');
    });
});

describe('the server behind the sign-in', () => {
    const post = (reason: 'login' | 'forbidden' | 'unavailable') =>
        handle(new Request(ADDRESS, { method: 'POST' }), async () => ({ ok: false, reason }));

    it('answers 401 with the way to sign in, and 403 and 503 without it', async () => {
        const login = await post('login');
        expect(login.status).toBe(401);
        expect(login.headers.get('www-authenticate')).toBe(
            'Bearer resource_metadata="https://meta-cloud-api.site/.well-known/oauth-protected-resource/account/mcp"',
        );
        for (const [reason, status] of [
            ['forbidden', 403],
            ['unavailable', 503],
        ] as const) {
            const response = await post(reason);
            expect(response.status).toBe(status);
            expect(response.headers.has('www-authenticate')).toBe(false);
        }
    });

    it('lets agents in a browser read its answers', async () => {
        const preflight = await handle(new Request(ADDRESS, { method: 'OPTIONS' }));
        expect(preflight.status).toBe(204);
        expect(preflight.headers.get('access-control-allow-headers')).toContain('authorization');
        for (const { headers } of [preflight, await post('login'), metadata()])
            expect(headers.get('access-control-allow-origin')).toBe('*');
        expect((await post('login')).headers.get('access-control-expose-headers')).toBe('www-authenticate');
    });

    it('takes only POST', async () => {
        expect((await handle(new Request(ADDRESS))).status).toBe(405);
    });

    it('names the authorization server', async () => {
        vi.stubEnv('SUPABASE_URL', 'https://ref.supabase.co/');
        expect(await metadata().json()).toEqual({
            resource: ADDRESS,
            authorization_servers: ['https://ref.supabase.co/auth/v1'],
            bearer_methods_supported: ['header'],
            scopes_supported: ['email'],
        });
    });

    it('has one tool, which tells whose account it is and not the email', async () => {
        const client = new Client({ name: 'test', version: '1' });
        const fetch = (url: string | URL, init?: RequestInit) =>
            handle(new Request(url, init), async () => ({ ok: true, userId: 'u1', name: 'mina', clientId: 'c1' }));
        await client.connect(new StreamableHTTPClientTransport(new URL(ADDRESS), { fetch }));
        expect((await client.listTools()).tools.map(({ name }) => name)).toEqual(['whoami']);
        const { content } = await client.callTool({ name: 'whoami', arguments: {} });
        expect(JSON.parse((content as { text: string }[])[0].text)).toEqual({ account: 'mina', whatsapp: null });
        await client.close();
    });
});

describe('the consent page', () => {
    it('shows where the app returns to', () => {
        for (const [uri, label] of [
            ['https://claude.ai/api/mcp/auth_callback', 'claude.ai'],
            ['http://localhost:54212/callback', 'An app on this computer (localhost:54212)'],
            ['http://[::1]:9/cb', 'An app on this computer ([::1]:9)'],
            ['https://claude.ai.evil.com/cb', 'claude.ai.evil.com'],
            ['https://claude.ai@evil.com/cb', 'evil.com'],
            ['cursor://anysphere/cb', 'A desktop app (cursor:)'],
            ['nonsense', 'An unknown address'],
        ])
            expect(redirectLabel(uri)).toBe(label);
    });

    it('gives a logo only when the name and the address both fit', () => {
        for (const [name, uri, logo] of [
            ['Claude Code (whatsapp)', 'http://localhost:5/cb', 'claude-code'],
            ['Claude', 'https://claude.ai/api/mcp/auth_callback', 'claude'],
            ['ChatGPT', 'https://chatgpt.com/connector_platform_oauth_redirect', 'openai'],
            ['Codex', 'http://127.0.0.1:5/callback', 'codex'],
            ['Grok', 'https://grok.com/cb', 'grok'],
            ['Gemini CLI MCP Client', 'http://localhost:7777/oauth/callback', 'gemini'],
            ['Cursor', 'cursor://anysphere.cursor-mcp/oauth/callback', 'cursor'],
            ['Windsurf', 'http://localhost:5/cb', 'windsurf'],
            ['Visual Studio Code', 'https://vscode.dev/redirect', 'vscode'],
            ['GitHub Copilot CLI', 'http://127.0.0.1:5/', 'github-copilot'],
            ['Perplexity', 'https://www.perplexity.ai/rest/cb', 'perplexity'],
            ['GitHub Copilot', 'https://github.com/anybody/cb', null],
            ['Claude Code', 'https://evil.com/cb', null],
            ['Claude', 'https://claude.ai.evil.com/cb', null],
            ['Claude', 'https://claude.ai@evil.com/cb', null],
            ['Claude', 'http://claude.ai/cb', null],
            ['Grokking', 'https://grok.com/cb', null],
            ['Cursor', 'vscode://cb', null],
            ['Claude', 'nonsense', null],
        ] as const)
            expect(agentLogo(name, uri)).toBe(logo);
        for (const logo of AGENT_LOGOS)
            expect(existsSync(new URL(`../../../website/public/agents/${logo}.svg`, import.meta.url))).toBe(true);
    });

    it('never leaves for an address that runs code', () => {
        for (const uri of [
            'javascript:alert(1)',
            'java\nscript:alert(1)',
            'data:text/html,x',
            'blob:x',
            'file:///x',
            'x',
        ])
            expect(safeRedirect(uri)).toBeNull();
        for (const uri of ['https://claude.ai/cb?code=1', 'http://localhost:1/cb', 'cursor://x/cb'])
            expect(safeRedirect(uri)).toBe(uri);
    });

    it('accepts only ids that fit into a path', () => {
        expect(isAuthorizationId('abcXYZ09-_')).toBe(true);
        for (const id of ['', '../user', 'a?b', 'a%2fb', 'a'.repeat(129), undefined, null])
            expect(isAuthorizationId(id)).toBe(false);
    });

    it('keeps the name an app gives itself short and plain', () => {
        expect(agentName('  ')).toBe('An unnamed app');
        expect(agentName('\u202E\u200B')).toBe('An unnamed app');
        expect(agentName(' Claude\u202E \n Code ')).toBe('Claude Code');
        expect(agentName('a'.repeat(500))).toBe(`${'a'.repeat(40)}…`);
    });

    it('leaves for the address it checked', () => {
        expect(safeRedirect('https://claude.ai/c\nb')).toBe('https://claude.ai/cb');
    });

    it('asks, passes on an earlier yes, and explains the rest', async () => {
        const details = {
            authorization_id: 'a1',
            redirect_uri: 'https://claude.ai/cb',
            client: { id: 'c1', name: 'Claude', uri: '', logo_uri: 'https://evil.com/x.svg' },
        };
        const load = (result: object, id: unknown = 'a1') =>
            loadConsent(fake({ oauth: { getAuthorizationDetails: async () => result } }), id);
        expect(await load({ data: details, error: null })).toEqual({
            kind: 'ask',
            authorizationId: 'a1',
            app: 'Claude',
            logo: 'claude',
            returnTo: 'claude.ai',
        });
        const redirect = (redirect_url: string) => load({ data: { redirect_url }, error: null });
        expect(await redirect('https://claude.ai/cb?code=1')).toEqual({
            kind: 'redirect',
            url: 'https://claude.ai/cb?code=1',
        });
        expect(await load({ data: { ...details, scope: 'openid email profile' }, error: null })).toMatchObject({
            kind: 'ask',
        });
        // The page could not say what these allow.
        expect(await load({ data: { ...details, scope: 'email phone' }, error: null })).toEqual({ kind: 'expired' });
        expect(await redirect('javascript:alert(1)')).toEqual({ kind: 'expired' });
        expect(await load({ data: null, error: gone })).toEqual({ kind: 'expired' });
        expect(await load({ data: null, error: down })).toEqual({ kind: 'unavailable' });
        const never = vi.fn();
        await loadConsent(fake({ oauth: { getAuthorizationDetails: never } }), '../user');
        expect(never).not.toHaveBeenCalled();
    });

    it('approves only on a clear yes', async () => {
        const answer = async () => ({ data: { redirect_url: 'https://claude.ai/cb' }, error: null });
        const approveAuthorization = vi.fn(answer);
        const denyAuthorization = vi.fn(answer);
        const supabase = fake({ oauth: { approveAuthorization, denyAuthorization } });
        for (const choice of ['deny', '', null]) await decide(supabase, 'a1', choice);
        expect(approveAuthorization).not.toHaveBeenCalled();
        expect(denyAuthorization).toHaveBeenCalledTimes(3);
        expect(await decide(supabase, 'a1', 'allow')).toEqual({ kind: 'redirect', url: 'https://claude.ai/cb' });
        expect(approveAuthorization).toHaveBeenCalledWith('a1', { skipBrowserRedirect: true });
    });
});
