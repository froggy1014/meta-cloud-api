/** GitHub sends people back here after they signed in. */
import type { APIRoute } from 'astro';
import { connect, takeReturn } from '../../lib/account.ts';

export const prerender = false;

export const GET: APIRoute = async (context) => {
    const supabase = connect(context);
    if (!supabase) return new Response(null, { status: 404 });
    const code = context.url.searchParams.get('code');
    // The code only works together with a cookie this browser got when it started to sign in.
    const failed = !code || (await supabase.auth.exchangeCodeForSession(code)).error;
    // On failure the way back is kept for the next try.
    return context.redirect(failed ? '/account/signin/?failed' : takeReturn(context), 303);
};
