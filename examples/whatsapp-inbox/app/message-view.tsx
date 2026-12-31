'use client';

import { ChatBubble } from '@/components/ui/whatsapp/chat-bubble';
import { CtaUrlBubble } from '@/components/ui/whatsapp/cta-url-bubble';
import { FileAttachmentBubble } from '@/components/ui/whatsapp/file-attachment-bubble';
import { ImageBubble } from '@/components/ui/whatsapp/image-bubble';
import { InteractiveButtonBubble } from '@/components/ui/whatsapp/interactive-button-bubble';
import { InteractiveReplyBubble } from '@/components/ui/whatsapp/interactive-reply-bubble';
import { ListMessageBubble } from '@/components/ui/whatsapp/list-message-bubble';
import { LocationBubble } from '@/components/ui/whatsapp/location-bubble';
import { MessageText } from '@/components/ui/whatsapp/message-text';
import { ReactionsDisplay } from '@/components/ui/whatsapp/reaction';
import { previewOf } from '@/lib/preview';
import type { Message } from '@/lib/types';

const clock = (at: number) => new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

function formAnswers(json?: string): string | undefined {
    try {
        const { flow_token: _, ...answers } = JSON.parse(json ?? '{}');
        const values = Object.values(answers).map((value) =>
            typeof value === 'object' ? JSON.stringify(value) : value,
        );
        return values.join(', ') || undefined;
    } catch {
        return undefined;
    }
}

interface Props {
    message: Message;
    quoted?: Message;
    reaction?: string;
    business: string;
    customer: string;
    /** Whose phone this is: their own messages are on the right. */
    side: Message['from'];
    /** The customer taps a button or picks a row. Without it buttons only show. */
    onReply?: (reply: object, contextId: string) => void;
    onShareLocation?: (contextId: string) => void;
}

/** Draws a Cloud API message, as sent or received, with the matching wa-ui component. */
export function MessageView(props: Props) {
    const { message, reaction, side } = props;
    const mine = message.from === side;
    return (
        <div>
            <Bubble {...props} />
            {reaction && (
                <div className={`relative -mt-1.5 flex ${mine ? 'justify-end pr-2' : 'pl-2'}`}>
                    <ReactionsDisplay reactions={[{ emoji: reaction }]} />
                </div>
            )}
            {message.error && mine && (
                <p className="pt-1 text-right text-xs text-wa-text-critical">Not delivered: {message.error}</p>
            )}
        </div>
    );
}

function Bubble({ message, quoted, business, customer, side, onReply, onShareLocation }: Props) {
    const { id, type, body } = message;
    const mine = message.from === side;
    const common = {
        variant: mine ? ('outgoing' as const) : ('incoming' as const),
        timestamp: clock(message.at),
        status: mine ? (message.status ?? 'read') : undefined,
        showTail: true,
    };
    const file = body.id ? `/api/media/${body.id}` : body.link;
    const tap = (reply: { id?: string; title: string }) =>
        onReply?.({ type: 'button_reply', button_reply: { id: reply.id, title: reply.title } }, id);

    switch (type) {
        case 'text':
            return (
                <ChatBubble {...common}>
                    <MessageText text={body.body} />
                </ChatBubble>
            );
        case 'image':
        case 'sticker':
            return <ImageBubble {...common} src={file} caption={body.caption} />;
        case 'document':
            return (
                <FileAttachmentBubble
                    {...common}
                    fileName={body.filename ?? 'document'}
                    fileType={body.filename?.split('.').pop() ?? 'file'}
                    downloadUrl={file}
                    caption={body.caption}
                />
            );
        case 'location':
            return <LocationBubble {...common} {...body} />;
        case 'button':
        case 'interactive':
            break;
        default:
            return (
                <ChatBubble {...common}>
                    {file ? (
                        <a href={file} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                            {previewOf(message)}
                        </a>
                    ) : (
                        previewOf(message)
                    )}
                </ChatBubble>
            );
    }

    switch (body.type) {
        case 'button':
            return (
                <InteractiveButtonBubble
                    {...common}
                    body={body.body.text}
                    footer={body.footer?.text}
                    buttons={body.action.buttons.map((b: { reply: { id: string; title: string } }) => b.reply)}
                    onButtonClick={tap}
                />
            );
        case 'list':
            return (
                <ListMessageBubble
                    {...common}
                    body={body.body.text}
                    buttonLabel={body.action.button}
                    sections={body.action.sections}
                    onRowSelect={(row) =>
                        onReply?.({ type: 'list_reply', list_reply: { id: row.id, title: row.title } }, id)
                    }
                />
            );
        case 'location_request_message':
            return (
                <InteractiveButtonBubble
                    {...common}
                    body={body.body.text}
                    buttons={[{ title: 'Send location' }]}
                    onButtonClick={() => onShareLocation?.(id)}
                />
            );
        case 'cta_url':
            return (
                <CtaUrlBubble
                    {...common}
                    body={body.body.text}
                    displayText={body.action.parameters.display_text}
                    url={body.action.parameters.url}
                />
            );
        case 'flow':
            return (
                <InteractiveButtonBubble
                    {...common}
                    body={body.body.text}
                    buttons={[{ title: body.action.parameters.flow_cta }]}
                />
            );
        default: {
            // The customer's answer to one of these.
            return (
                <InteractiveReplyBubble
                    {...common}
                    title={previewOf(message)}
                    description={formAnswers(body.nfm_reply?.response_json)}
                    quotedAuthor={quoted && (quoted.from === side ? 'You' : side === 'customer' ? business : customer)}
                    quotedText={quoted && previewOf(quoted)}
                />
            );
        }
    }
}
