import type { Message } from './types';

const LABELS: Record<string, string> = {
    image: '📷 Photo',
    video: '🎬 Video',
    audio: '🎤 Voice message',
    sticker: 'Sticker',
    contacts: '👤 Contact',
};

/** One line for the chat list and for quotes. */
export function previewOf({ type, body }: Pick<Message, 'type' | 'body'>): string {
    const text: string =
        type === 'text'
            ? body.body
            : type === 'location'
              ? `📍 ${body.name ?? 'Location'}`
              : type === 'document'
                ? `📄 ${body.filename ?? 'Document'}`
                : type === 'button'
                  ? body.text
                  : type === 'interactive'
                    ? (body.button_reply?.title ??
                      body.list_reply?.title ??
                      (body.nfm_reply && 'Response sent') ??
                      body.body?.text ??
                      '')
                    : (LABELS[type] ?? type);
    return text.replace(/([*_~])(\S(?:.*?\S)?)\1/g, '$2').slice(0, 200);
}
