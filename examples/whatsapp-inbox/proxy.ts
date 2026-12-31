import { type NextRequest, NextResponse } from 'next/server';
import { authorizeDashboard } from './lib/dashboard-auth';

export function proxy(request: NextRequest) {
    return authorizeDashboard(request) ?? NextResponse.next();
}

// Meta cannot sign in: the webhook checks Meta's signature instead. Health only says "ok".
export const config = { matcher: ['/((?!api/webhook$|api/health$|_next/static|_next/image|favicon.ico).*)'] };
