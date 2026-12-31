/** Who an agent's token belongs to. Asked on every request, so a connection that was cut stops working at once. */
import {
    type AuthError,
    AuthUnknownError,
    createClient,
    isAuthRetryableFetchError,
    type SupabaseClient,
    type User,
} from '@supabase/supabase-js';
import { authFetch, settings } from './access.ts';

export type Access =
    | { ok: true; userId: string; name: string; clientId: string }
    /** login: sign in again (401). forbidden: signing in would not help (403). unavailable: ask later (503). */
    | { ok: false; reason: 'login' | 'forbidden' | 'unavailable' };

/** The sign-in service gave no real answer, which says nothing about the user. */
export function isOutage(error: AuthError | null): boolean {
    return (
        !!error &&
        (isAuthRetryableFetchError(error) ||
            error instanceof AuthUnknownError ||
            error.status === 429 ||
            (error.status ?? 0) >= 500)
    );
}

/** A name to show. The email stays out of tool results. */
export function accountName(user: Pick<User, 'user_metadata'>): string {
    const { user_name, full_name } = user.user_metadata as Record<string, unknown>;
    return [user_name, full_name].find((name): name is string => typeof name === 'string' && !!name) ?? 'your account';
}

function clientFor(token: string): SupabaseClient {
    const config = settings();
    if (!config) throw new Error('The sign-in is not configured');
    return createClient(config.url, config.key, {
        global: { fetch: authFetch, headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
}

const refused = (error: AuthError | null): Access => ({
    ok: false,
    reason: isOutage(error) ? 'unavailable' : error?.code === 'user_banned' ? 'forbidden' : 'login',
});

/**
 * The Supabase project has to be for this site alone: its tokens do not name the server they are meant for,
 * so an app connected to anything else in the project would get in here as well.
 */
export async function authenticate(token: string | null, makeClient = clientFor): Promise<Access> {
    if (!token) return { ok: false, reason: 'login' };
    const supabase = makeClient(token);
    // Checks signature and expiry. It throws on a token it cannot read at all.
    const verified = await supabase.auth.getClaims(token).catch(() => null);
    if (!verified?.data) return refused(verified?.error ?? null);
    // Only tokens an agent got through the consent page name a client. The website's own session does not count.
    const clientId = verified.data.claims.client_id;
    if (typeof clientId !== 'string' || !clientId) return { ok: false, reason: 'login' };
    // The signature stays valid after a connection is cut, so the service has to be asked too.
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return refused(error);
    return { ok: true, userId: data.user.id, name: accountName(data.user), clientId };
}

/** The user of the website's own session. An agent's token is not one: it could allow and cut other agents. */
export async function signedIn(supabase: SupabaseClient): Promise<User | 'nobody' | 'unavailable'> {
    const session = await supabase.auth.getClaims().catch(() => null);
    if (!session?.data || session.data.claims.client_id)
        return isOutage(session?.error ?? null) ? 'unavailable' : 'nobody';
    const { data, error } = await supabase.auth.getUser();
    return data.user ?? (isOutage(error) ? 'unavailable' : 'nobody');
}
