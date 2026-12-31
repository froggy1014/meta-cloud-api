import { verifyWebhookSignature } from 'meta-cloud-api';
import { after } from 'next/server';
import { processor } from '@/lib/inbox';

/** Meta calls this once, when you save the callback URL. */
export async function GET(request: Request): Promise<Response> {
    const query = new URL(request.url).searchParams;
    // Without a token of your own, anyone could confirm the address.
    if (!process.env.WEBHOOK_VERIFICATION_TOKEN)
        return new Response('Set WEBHOOK_VERIFICATION_TOKEN.', { status: 503 });
    const { status, body, headers } = await processor.processVerification(
        query.get('hub.mode'),
        query.get('hub.verify_token'),
        query.get('hub.challenge'),
    );
    return new Response(body, { status, headers });
}

/** Messages and delivery statuses. */
export async function POST(request: Request): Promise<Response> {
    const secret = process.env.APP_SECRET;
    if (!secret) return new Response('Set APP_SECRET.', { status: 503 });
    const body = await request.text();
    if (!(await verifyWebhookSignature(body, request.headers.get('x-hub-signature-256'), secret))) {
        return new Response('Invalid signature', { status: 401 });
    }
    // Meta wants a quick answer and repeats slow webhooks, so the bot runs after it.
    after(() => processor.processWebhook(new Request(request.url, { method: 'POST', body })));
    return new Response('OK');
}
