import { store } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
    try {
        await store.contact('health');
        return Response.json({ ok: true });
    } catch {
        return Response.json({ ok: false }, { status: 503 });
    }
}
