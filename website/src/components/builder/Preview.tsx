import * as React from 'react';
import { ChatBubble } from '@/components/ui/whatsapp/chat-bubble';
import { ChatHeader } from '@/components/ui/whatsapp/chat-header';
import { FlowScreen } from '@/components/ui/whatsapp/flow-screen';
import { InteractiveReplyBubble } from '@/components/ui/whatsapp/interactive-reply-bubble';
import { TemplateBubble, type TemplateButton } from '@/components/ui/whatsapp/template-bubble';
import { repeated } from '../../builder/code';
import { type FlowDraft, flowJson, nameScreens } from '../../builder/flow';
import { fill, type TemplateDraft } from '../../builder/template';

const TIME = '14:02';

interface Reply {
    id: number;
    text: string;
}

/** Keeps the last few replies, so the log does not grow forever. */
const addReply = (all: Reply[], text: string): Reply[] => [...all.slice(-4), { id: (all.at(-1)?.id ?? 0) + 1, text }];

function Chat({ business, children, sheet }: { business: string; children: React.ReactNode; sheet?: React.ReactNode }) {
    const log = React.useRef<HTMLDivElement>(null);
    const count = React.Children.toArray(children).length;
    React.useEffect(() => {
        if (count > 1) log.current?.scrollTo({ top: log.current.scrollHeight });
    }, [count]);
    return (
        <div className="wa-app bd-phone">
            <div className="wa-chat" inert={Boolean(sheet)}>
                <ChatHeader name={business} status="Business account" />
                <div className="wa-log wa-wallpaper" ref={log} role="log" aria-label="Preview of the chat">
                    {children}
                </div>
            </div>
            {sheet}
        </div>
    );
}

/** What the customer tapped, and the answer the generated webhook sends back. */
function Exchange({
    quoted,
    business,
    title,
    answer,
}: {
    quoted: string;
    business: string;
    title: string;
    answer: string;
}) {
    return (
        <>
            <div className="wa-arrive" data-from="me">
                <InteractiveReplyBubble
                    variant="outgoing"
                    title={title}
                    quotedAuthor={business}
                    quotedText={quoted.replace(/([*_~])(\S(?:.*?\S)?)\1/g, '$2')}
                    timestamp={TIME}
                    status="read"
                    showTail
                />
            </div>
            <div className="wa-arrive bd-answer">
                <ChatBubble timestamp={TIME} showTail>
                    {answer}
                </ChatBubble>
            </div>
        </>
    );
}

export function templateBubble(draft: TemplateDraft): React.ComponentProps<typeof TemplateBubble> {
    if (draft.category === 'AUTHENTICATION') {
        const { warning, minutes, button } = draft.auth;
        return {
            body: `*482913* is your verification code.${warning ? ' For your security, do not share this code.' : ''}`,
            footer: minutes ? `This code expires in ${minutes} minutes.` : undefined,
            buttons: [{ type: 'otp', label: button || 'Copy code' }],
        };
    }
    const { header, samples } = draft;
    return {
        header:
            header.type === 'none'
                ? undefined
                : {
                      type: header.type,
                      text: fill(header.text, samples),
                      documentName: header.type === 'document' ? 'invoice.pdf' : undefined,
                  },
        body: fill(draft.body, samples) || ' ',
        footer: draft.footer || undefined,
        // Links and numbers stay out of the preview: a shared draft must not be able to open them.
        buttons: draft.buttons.map(({ type, text }): TemplateButton => {
            if (type === 'COPY_CODE') return { type: 'copy_code', label: 'Copy offer code' };
            return {
                type: ({ QUICK_REPLY: 'quick_reply', URL: 'url', PHONE_NUMBER: 'phone_number', FLOW: 'flow' } as const)[
                    type
                ],
                label: text,
            };
        }),
    };
}

interface Props<T> {
    draft: T;
    business: string;
    /** Shows what the webhook would receive. */
    onEvent: (message: object) => void;
}

export function TemplatePreview({ draft, business, onEvent }: Props<TemplateDraft>) {
    const [taps, setTaps] = React.useState<Reply[]>([]);
    const bubble = templateBubble(draft);
    return (
        <Chat business={business}>
            <TemplateBubble
                {...bubble}
                timestamp={TIME}
                onButtonClick={(button) => {
                    if (button.type !== 'quick_reply') return;
                    setTaps((all) => addReply(all, button.label));
                    onEvent({ type: 'button', button: { payload: button.label, text: button.label } });
                }}
            />
            {taps.map(({ id, text: title }) => (
                <Exchange
                    key={id}
                    quoted={bubble.body}
                    business={business}
                    title={title}
                    answer={`You chose: ${title}`}
                />
            ))}
        </Chat>
    );
}

export function FlowPreview({
    draft,
    business,
    onEvent,
    screen,
    onScreen,
    open,
    onOpen,
}: Props<FlowDraft> & {
    screen: number;
    onScreen: (index: number) => void;
    open: boolean;
    onOpen: (open: boolean) => void;
}) {
    const [answers, setAnswers] = React.useState<Reply[]>([]);
    const [round, setRound] = React.useState(0);
    const flow = React.useMemo(() => flowJson(draft), [draft]);
    const sheet = React.useRef<HTMLDivElement>(null);
    // Editing opens and closes the sheet too, and must not take the focus away from the form.
    const tapped = React.useRef(false);
    React.useEffect(() => {
        if (!tapped.current) return;
        tapped.current = false;
        if (open) sheet.current?.focus();
        else document.querySelector<HTMLElement>('.bd-phone .wa-chat button')?.focus();
    }, [open]);
    const show = (next: boolean) => {
        tapped.current = true;
        onOpen(next);
    };
    return (
        <Chat
            business={business}
            sheet={
                open && (
                    <div className="bd-sheet">
                        <FlowScreen
                            key={round}
                            ref={sheet}
                            tabIndex={-1}
                            flow={flow}
                            businessName={business}
                            screen={flow.screens[screen]?.id}
                            onScreenChange={(id) => onScreen(flow.screens.findIndex((s) => s.id === id))}
                            onClose={() => show(false)}
                            onDataExchange={async (request) => {
                                onEvent({
                                    version: '3.0',
                                    action: 'data_exchange',
                                    ...request,
                                    flow_token: 'unused',
                                });
                                // Long enough to notice that a server is asked. It answers with the example choices.
                                await new Promise((resolve) => setTimeout(resolve, 600));
                                const next = flow.screens.findIndex(({ id }) => id === request.screen) + 1;
                                return next < flow.screens.length
                                    ? { screen: flow.screens[next].id }
                                    : {
                                          screen: 'SUCCESS',
                                          data: { extension_message_response: { params: request.data } },
                                      };
                            }}
                            onComplete={(payload) => {
                                const told = repeated(nameScreens(draft).flatMap(({ fields }) => fields));
                                const answer = told && payload[told.name];
                                setAnswers((all) =>
                                    addReply(all, Array.isArray(answer) ? answer.join(', ') : String(answer ?? '')),
                                );
                                onEvent({
                                    type: 'interactive',
                                    interactive: {
                                        type: 'nfm_reply',
                                        nfm_reply: {
                                            name: 'flow',
                                            body: 'Sent',
                                            response_json: JSON.stringify({ ...payload, flow_token: 'unused' }),
                                        },
                                    },
                                });
                                show(false);
                                onScreen(0);
                                setRound(round + 1);
                            }}
                        />
                    </div>
                )
            }
        >
            <TemplateBubble
                body={draft.message || ' '}
                buttons={[{ type: 'flow', label: draft.button }]}
                timestamp={TIME}
                onButtonClick={() => show(true)}
            />
            {answers.map(({ id, text }) => (
                <Exchange
                    key={id}
                    quoted={draft.message}
                    business={business}
                    title="Response sent"
                    answer={text ? `Got it: ${text}` : 'Got it.'}
                />
            ))}
        </Chat>
    );
}
