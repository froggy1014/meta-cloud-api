'use client';

import { Check, Circle, Copy, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface Setup {
    demo: boolean;
    claude: boolean;
    storage: 'redis' | 'memory';
    variables: { name: string; set: boolean }[];
}

export function SetupDialog({ onClose }: { onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [setup, setSetup] = useState<Setup>();
    const [copied, setCopied] = useState(false);
    const [failed, setFailed] = useState(false);
    const [callback, setCallback] = useState('');

    useEffect(() => {
        dialog.current?.showModal();
        setCallback(`${location.origin}/api/webhook`);
        fetch('/api/setup')
            .then((response) => response.json())
            .then(setSetup)
            .catch(() => setFailed(true));
    }, []);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(callback);
            setCopied(true);
        } catch {
            // The address can still be selected by hand.
        }
    };

    return (
        <dialog
            ref={dialog}
            aria-labelledby="setup-title"
            onClose={onClose}
            className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-wa-border bg-wa-panel-bg p-6 text-wa-text-primary shadow-2xl backdrop:bg-black/60"
        >
            <div className="flex items-start justify-between gap-4">
                <h2 id="setup-title" className="text-xl font-semibold">
                    Connect your number
                </h2>
                <button
                    type="button"
                    onClick={() => dialog.current?.close()}
                    aria-label="Close"
                    className="-mr-2 -mt-2 grid size-11 place-items-center rounded-full hover:bg-wa-hover"
                >
                    <X size={20} aria-hidden="true" />
                </button>
            </div>

            <ol className="mt-4 space-y-6 text-sm leading-relaxed">
                <li>
                    <h3 className="font-semibold">1. Set these variables, then redeploy or restart</h3>
                    {failed && <p className="mt-2 text-wa-text-critical">Could not read the setup of the server.</p>}
                    <ul className="mt-2 space-y-1.5">
                        {setup?.variables.map(({ name, set }) => (
                            <li key={name} className="flex items-center gap-2">
                                {set ? (
                                    <Check size={16} className="text-wa-text-success" aria-hidden="true" />
                                ) : (
                                    <Circle size={16} className="text-wa-text-secondary" aria-hidden="true" />
                                )}
                                <code className="text-[13px]">{name}</code>
                                <span className="text-wa-text-secondary">{set ? 'set' : 'missing'}</span>
                            </li>
                        ))}
                    </ul>
                </li>
                <li>
                    <h3 className="font-semibold">2. Tell Meta where to send messages</h3>
                    <p className="mt-1 text-wa-text-secondary">
                        In your Meta app, under WhatsApp, Configuration: paste this callback URL and your verify token,
                        then subscribe to <code>messages</code>.
                    </p>
                    <div className="mt-2 flex items-center gap-2 rounded-lg bg-wa-bg-deeper pl-3">
                        <code className="min-w-0 flex-1 break-all py-2 text-[13px]">{callback}</code>
                        <button
                            type="button"
                            onClick={copy}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 hover:bg-wa-hover"
                        >
                            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                            <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
                        </button>
                    </div>
                    {/^http:/.test(callback) && (
                        <p className="mt-2 text-wa-text-secondary">
                            Meta cannot reach this address. Open the inbox under its public https address to get the
                            right one.
                        </p>
                    )}
                </li>
                <li>
                    <h3 className="font-semibold">3. Write to your number from a phone</h3>
                    <p className="mt-1 text-wa-text-secondary">The chat appears here and the bot answers.</p>
                </li>
            </ol>

            {setup && (
                <p className="mt-6 border-t border-wa-border pt-4 text-sm text-wa-text-secondary">
                    {setup.storage === 'redis'
                        ? 'Chats are kept in Redis.'
                        : 'Chats are only in memory and get lost on restart. Set REDIS_URL to keep them.'}{' '}
                    {setup.claude
                        ? 'Claude answers free text.'
                        : 'The bot answers with its menu. Set ANTHROPIC_API_KEY to let Claude answer.'}
                </p>
            )}
        </dialog>
    );
}
