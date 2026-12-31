import { timingSafeEqual } from 'node:crypto';
import { isDemo } from './env';

/** Live mode: HTTP Basic, user `admin`. The browser then sends it with every request of the page. */
export function authorizeDashboard(request: Request): Response | null {
    if (isDemo) return null;
    const origin = request.headers.get('origin');
    // Behind a proxy or tunnel the scheme can differ, so compare hosts.
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && origin && hostOf(origin) !== host) {
        return new Response('Requests from other sites are not allowed.', { status: 403 });
    }
    const password = process.env.DASHBOARD_PASSWORD;
    if (!password) return new Response('Set DASHBOARD_PASSWORD to open the inbox in live mode.', { status: 503 });
    const expected = Buffer.from(`Basic ${Buffer.from(`admin:${password}`).toString('base64')}`);
    const actual = Buffer.from(request.headers.get('authorization') ?? '');
    if (actual.length === expected.length && timingSafeEqual(actual, expected)) return null;
    return new Response('Sign in to open the inbox.', {
        status: 401,
        headers: { 'WWW-Authenticate': 'Basic realm="WhatsApp inbox", charset="UTF-8"', 'Cache-Control': 'no-store' },
    });
}

function hostOf(origin: string): string | undefined {
    try {
        return new URL(origin).host;
    } catch {
        return undefined;
    }
}
