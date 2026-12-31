import { isDemo } from '@/lib/env';
import { wa } from '@/lib/whatsapp';

/** A file a customer sent. Only the server may fetch it, with the access token. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
    const { id } = await params;
    if (isDemo || !/^\d{1,32}$/.test(id)) return new Response('Not found', { status: 404 });
    try {
        const info = await wa.media.getMediaById(id);
        const file = await wa.media.downloadMedia(info.url);
        const type = info.mime_type || file.type || 'application/octet-stream';
        return new Response(file, {
            headers: {
                'Content-Type': type,
                'Cache-Control': 'private, max-age=3600',
                'X-Content-Type-Options': 'nosniff',
                // Customer files are untrusted: never open them as a page of this site.
                'Content-Security-Policy': "default-src 'none'; sandbox",
                ...(!/^(image|video|audio)\//.test(type) && { 'Content-Disposition': 'attachment' }),
            },
        });
    } catch (error) {
        console.error('[media]', error instanceof Error ? error.message : error);
        return new Response('No longer available', { status: 410 });
    }
}
