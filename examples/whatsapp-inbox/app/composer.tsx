'use client';

import { SendHorizontal } from 'lucide-react';
import { useState } from 'react';
import { MessageInput } from '@/components/ui/whatsapp/message-input';

interface Props {
    placeholder: string;
    disabled?: boolean;
    /** Resolves with what went wrong, if anything did. */
    onSend: (text: string) => Promise<string | undefined>;
}

export function Composer({ placeholder, disabled, onSend }: Props) {
    const [text, setText] = useState('');
    const [error, setError] = useState<string>();
    const send = async (value: string) => {
        setError(undefined);
        const problem = await onSend(value);
        if (!problem) return;
        setError(problem);
        // Give the text back, unless the next one is already being written.
        setText((now) => now || value);
    };
    return (
        <div className="shrink-0">
            {error && (
                <p role="alert" className="bg-wa-panel-bg px-4 py-2 text-sm text-wa-text-critical">
                    {error}
                </p>
            )}
            <MessageInput
                value={text}
                onValueChange={setText}
                placeholder={placeholder}
                disabled={disabled}
                onSubmit={send}
                trailingActions={({ hasMessage, submit }) =>
                    hasMessage && (
                        <button
                            type="button"
                            onClick={submit}
                            aria-label="Send"
                            className="grid size-8 place-items-center rounded-full bg-wa-emerald-600 text-wa-always-white"
                        >
                            <SendHorizontal size={17} aria-hidden="true" />
                        </button>
                    )
                }
            />
        </div>
    );
}
