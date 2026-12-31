/** What the page shows that asks whether an app may connect. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { isOutage } from './auth.ts';

/** The id ends up in a request path, unescaped. */
export function isAuthorizationId(value: unknown): value is string {
    return typeof value === 'string' && /^[\w-]{1,128}$/.test(value);
}

const MAX_NAME = 40;

/** Apps choose their own name. Without this it could hide or reorder the text around it, or fill the page. */
export function agentName(name: string | null | undefined): string {
    const plain = [...(name ?? '').replace(/\s+/g, ' ').replace(/\p{C}/gu, '').replace(/ +/g, ' ').trim()];
    return (plain.length > MAX_NAME ? `${plain.slice(0, MAX_NAME).join('')}…` : plain.join('')) || 'An unnamed app';
}

function parse(uri: string): URL | null {
    try {
        return new URL(uri);
    } catch {
        return null;
    }
}

const LOCAL = ['localhost', '127.0.0.1', '[::1]'];

/** Shown next to the name, because an app can call itself anything. */
export function redirectLabel(uri: string): string {
    const url = parse(uri);
    if (!url) return 'An unknown address';
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return `A desktop app (${url.protocol})`;
    return LOCAL.includes(url.hostname) ? `An app on this computer (${url.host})` : url.hostname;
}

/** Files in website/public/agents. */
export const AGENT_LOGOS = [
    'claude-code',
    'claude',
    'codex',
    'openai',
    'grok',
    'gemini',
    'cursor',
    'windsurf',
    'vscode',
    'github-copilot',
    'perplexity',
] as const;
export type AgentLogo = (typeof AGENT_LOGOS)[number];

interface KnownApp {
    logo: AgentLogo;
    name: RegExp;
    local?: true;
    scheme?: string;
    hosts?: string[];
}

// The first match counts, so "Claude Code" comes before "Claude".
const KNOWN: KnownApp[] = [
    { logo: 'claude-code', name: /^claude code\b/i, local: true },
    { logo: 'claude', name: /^claude\b/i, hosts: ['claude.ai', 'claude.com'] },
    { logo: 'codex', name: /^(openai )?codex\b/i, local: true, hosts: ['chatgpt.com'] },
    {
        logo: 'openai',
        name: /^(chatgpt|openai)\b/i,
        hosts: ['chatgpt.com', 'chat.openai.com', 'platform.openai.com'],
    },
    { logo: 'grok', name: /^(grok|xai)\b/i, local: true, hosts: ['grok.com', 'x.ai'] },
    { logo: 'gemini', name: /^(google )?gemini\b/i, local: true, hosts: ['gemini.google.com'] },
    { logo: 'cursor', name: /^cursor\b/i, local: true, scheme: 'cursor:', hosts: ['cursor.com', 'www.cursor.com'] },
    { logo: 'windsurf', name: /^windsurf\b/i, local: true, scheme: 'windsurf:' },
    {
        logo: 'vscode',
        name: /^(visual studio code|vs ?code)\b/i,
        local: true,
        scheme: 'vscode:',
        hosts: ['vscode.dev'],
    },
    { logo: 'github-copilot', name: /^(github )?copilot\b/i, local: true },
    { logo: 'perplexity', name: /^perplexity\b/i, hosts: ['perplexity.ai', 'www.perplexity.ai'] },
];

/** A logo only when the name and the return address both belong to the app. Otherwise the page shows a letter. */
export function agentLogo(name: string, uri: string): AgentLogo | null {
    const url = parse(uri);
    if (!url) return null;
    const app = KNOWN.find((known) => known.name.test(name));
    if (!app) return null;
    const fits =
        url.protocol === 'https:'
            ? app.hosts?.includes(url.hostname)
            : url.protocol === 'http:'
              ? app.local && LOCAL.includes(url.hostname)
              : url.protocol === app.scheme;
    return fits ? app.logo : null;
}

const UNSAFE = ['javascript:', 'data:', 'vbscript:', 'blob:', 'file:'];

/** The address to leave for, or null when it would run code on this site or open a file. */
export function safeRedirect(uri: string): string | null {
    const url = parse(uri);
    return url && !UNSAFE.includes(url.protocol) ? url.href : null;
}

type Outcome = { kind: 'expired' } | { kind: 'unavailable' } | { kind: 'redirect'; url: string };
export type Consent =
    | Outcome
    | { kind: 'ask'; authorizationId: string; app: string; logo: AgentLogo | null; returnTo: string };

const leave = (uri: string): Outcome => {
    const url = safeRedirect(uri);
    return url ? { kind: 'redirect', url } : { kind: 'expired' };
};

/** What the page explains. It cannot ask for a yes to anything else. */
const SCOPES = ['openid', 'email', 'profile'];

export async function loadConsent(supabase: SupabaseClient, id: unknown): Promise<Consent> {
    if (!isAuthorizationId(id)) return { kind: 'expired' };
    const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
    if (error || !data) return { kind: isOutage(error) ? 'unavailable' : 'expired' };
    // The user allowed this app before.
    if ('redirect_url' in data) return leave(data.redirect_url);
    if (data.scope?.split(' ').some((scope) => scope && !SCOPES.includes(scope))) return { kind: 'expired' };
    // The logo an app brings along is left out: it could be anybody's.
    const app = agentName(data.client.name);
    const { redirect_uri: uri } = data;
    return { kind: 'ask', authorizationId: id, app, logo: agentLogo(app, uri), returnTo: redirectLabel(uri) };
}

/** Anything but a clear yes is a no. */
export async function decide(supabase: SupabaseClient, id: unknown, choice: unknown): Promise<Outcome> {
    if (!isAuthorizationId(id)) return { kind: 'expired' };
    const { oauth } = supabase.auth;
    const options = { skipBrowserRedirect: true };
    const { data, error } = await (choice === 'allow'
        ? oauth.approveAuthorization(id, options)
        : oauth.denyAuthorization(id, options));
    if (error || !data) return { kind: isOutage(error) ? 'unavailable' : 'expired' };
    return leave(data.redirect_url);
}
