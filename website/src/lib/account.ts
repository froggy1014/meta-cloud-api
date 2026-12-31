/** The website's own sign-in, for the pages under /account and /oauth. */
import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { APIContext } from 'astro';
import { returnPath, settings, siteOrigin } from '../../../packages/mcp/src/login/access.ts';
import { isOutage } from '../../../packages/mcp/src/login/auth.ts';

type Context = Pick<APIContext, 'request' | 'cookies'>;

const RETURN_COOKIE = 'account-return';

const cookieOptions = () => ({
    path: '/',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: siteOrigin().startsWith('https:'),
});

/** Null while the sign-in is switched off. */
export function connect({ request, cookies }: Context): SupabaseClient | null {
    const config = settings();
    if (!config) return null;
    return createServerClient(config.url, config.key, {
        cookies: {
            getAll: () =>
                parseCookieHeader(request.headers.get('cookie') ?? '').map(({ name, value = '' }) => ({ name, value })),
            setAll: (all) => {
                for (const { name, value, options } of all)
                    cookies.set(name, value, { ...options, ...cookieOptions() });
            },
        },
    });
}

export async function signedIn(supabase: SupabaseClient): Promise<User | 'nobody' | 'unavailable'> {
    const { data, error } = await supabase.auth.getUser();
    return data.user ?? (isOutage(error) ? 'unavailable' : 'nobody');
}

/** A form of this site. Another site must not be able to press "Allow" for the user. */
export const isOwnForm = (request: Request) => request.headers.get('origin') === siteOrigin();

/** Remembers a waiting request while the user signs in elsewhere. */
export function rememberReturn({ cookies }: Pick<Context, 'cookies'>, path: string) {
    cookies.set(RETURN_COOKIE, returnPath(path), { ...cookieOptions(), maxAge: 600 });
}

export function takeReturn({ cookies }: Pick<Context, 'cookies'>): string {
    const path = returnPath(cookies.get(RETURN_COOKIE)?.value);
    cookies.delete(RETURN_COOKIE, { path: '/' });
    return path;
}

/** These pages show an account, so nobody may keep, frame or index them. */
export function protect(headers: Headers) {
    headers.set('cache-control', 'private, no-store');
    headers.set('x-robots-tag', 'noindex');
    headers.set('x-frame-options', 'DENY');
    // Not "no-referrer": browsers then send "Origin: null" with our own forms.
    headers.set('referrer-policy', 'same-origin');
    // No form-action: it would also stop the redirect to the app after "Allow".
    headers.set(
        'content-security-policy',
        "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'",
    );
}
