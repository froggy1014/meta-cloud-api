import * as React from 'react';
import { ChatBubble } from '@/components/ui/whatsapp/chat-bubble';

/** A compose bar that already holds a command: sending it copies the command. */
export default function CommandChat({ command }: { command: string }) {
    const [state, setState] = React.useState<'draft' | 'copied' | 'blocked'>('draft');

    async function send() {
        try {
            await navigator.clipboard.writeText(command);
            setState('copied');
        } catch {
            setState('blocked');
        }
    }

    return (
        <div className="wa-command">
            <div className="wa-command-log" aria-live="polite">
                <ChatBubble showTail>Run this and you get a bot to talk to, no Meta account needed.</ChatBubble>
                {state !== 'draft' && (
                    <div className="wa-arrive">
                        <ChatBubble showTail>
                            {state === 'copied'
                                ? 'Copied. Paste it in your terminal.'
                                : 'Your browser blocked copying. Select the command below.'}
                        </ChatBubble>
                    </div>
                )}
            </div>
            <div className="wa-command-bar">
                <code>{command}</code>
                <button type="button" className="wa-send" onClick={send} aria-label="Copy the command">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                        <path d="M8 3h10a2 2 0 0 1 2 2v12h-2V5H8V3zM5 7h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
