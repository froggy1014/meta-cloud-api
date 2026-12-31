'use client';

import { useEffect, useRef } from 'react';
import type { Message } from '@/lib/types';
import { MessageView } from './message-view';

interface Props {
    messages: Message[];
    business: string;
    customer: string;
    side: Message['from'];
    label: string;
    onReply?: (reply: object, contextId: string) => void;
    onShareLocation?: (contextId: string) => void;
    children?: React.ReactNode;
}

export function Thread({ messages, label, children, ...view }: Props) {
    const log = useRef<HTMLDivElement>(null);
    const newest = messages.at(-1)?.id;
    // To the newest message: when one arrives, and when this pane appears or changes size.
    // biome-ignore lint/correctness/useExhaustiveDependencies: `newest` stands for a new message
    useEffect(() => {
        const element = log.current;
        if (!element) return;
        const observer = new ResizeObserver(() => element.scrollTo({ top: element.scrollHeight }));
        observer.observe(element);
        return () => observer.disconnect();
    }, [newest]);

    const byId = new Map(messages.map((message) => [message.id, message]));
    const reactions = new Map<string, string>();
    for (const { type, body } of messages) if (type === 'reaction') reactions.set(body.message_id, body.emoji ?? '');

    return (
        <div
            ref={log}
            role="log"
            aria-label={label}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area must be reachable with the keyboard
            tabIndex={0}
            className="wa-wallpaper flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-4"
        >
            {messages
                .filter(({ type }) => type !== 'reaction')
                .map((message) => (
                    <MessageView
                        key={message.id}
                        {...view}
                        message={message}
                        quoted={message.contextId ? byId.get(message.contextId) : undefined}
                        reaction={reactions.get(message.id)}
                    />
                ))}
            {children}
        </div>
    );
}
