'use client';

import { ArrowLeft, Bot, Settings, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ChatHeader } from '@/components/ui/whatsapp/chat-header';
import { ChatListItem } from '@/components/ui/whatsapp/chat-list-item';
import { SystemMessageBubble } from '@/components/ui/whatsapp/system-message-bubble';
import { TypingIndicator } from '@/components/ui/whatsapp/typing-indicator';
import type { Contact, Message } from '@/lib/types';
import { Composer } from './composer';
import { SetupDialog } from './setup';
import { Thread } from './thread';
import { post, useChats } from './use-chats';

const WINDOW_MS = 24 * 60 * 60 * 1000;
const time = (at: number) => {
    const date = new Date(at);
    const today = date.toDateString() === new Date().toDateString();
    return today
        ? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
        : date.toLocaleDateString([], { day: 'numeric', month: 'short' });
};

export default function Inbox({ demo, business }: { demo: boolean; business: string }) {
    const [openId, setOpenId] = useState<string>();
    const [setup, setSetup] = useState(false);
    // On a phone one of the panes is visible.
    const [pane, setPane] = useState<'phone' | 'list' | 'chat'>(demo ? 'phone' : 'list');
    const { contacts, messages, offline, refresh } = useChats(openId);
    const open = contacts?.find(({ id }) => id === openId);
    const waiting = contacts?.filter(({ bot, unread }) => !bot && unread).length ?? 0;

    // The demo has one chat: show it as soon as it exists.
    const onlyChat = demo ? contacts?.[0]?.id : undefined;
    useEffect(() => {
        if (onlyChat) setOpenId(onlyChat);
    }, [onlyChat]);

    const reading = pane === 'chat' || (typeof window !== 'undefined' && innerWidth >= 1024);
    const unread = open?.unread;
    useEffect(() => {
        if (openId && unread && reading && document.visibilityState === 'visible') {
            post('/api/chats', { contact: openId, read: true }, 'PATCH').then(refresh);
        }
    }, [openId, unread, reading, refresh]);

    return (
        <div className="flex h-dvh flex-col bg-wa-bg-deeper">
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-wa-border bg-wa-panel-bg px-4 py-2">
                <div className="min-w-0">
                    <h1 className="truncate text-[15px] font-semibold">{business}</h1>
                    <p role="status" className="truncate text-xs text-wa-text-secondary">
                        {offline
                            ? 'No connection to the server. Trying again…'
                            : waiting
                              ? `${waiting} waiting for a person`
                              : demo
                                ? 'Demo: nothing is sent to WhatsApp'
                                : 'Connected to WhatsApp'}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setSetup(true)}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold ${demo ? 'bg-[#25D366] text-[#073b20] hover:bg-[#20bd5b]' : 'text-wa-text-secondary hover:bg-wa-hover'}`}
                >
                    <Settings size={17} aria-hidden="true" /> {demo ? 'Connect your number' : 'Setup'}
                </button>
            </header>

            {demo && (
                // biome-ignore lint/a11y/useSemanticElements: a toolbar, not a form
                <div
                    role="group"
                    aria-label="View"
                    className="flex shrink-0 border-b border-wa-border bg-wa-panel-bg lg:hidden"
                >
                    {(['phone', 'chat'] as const).map((name) => (
                        <button
                            key={name}
                            type="button"
                            aria-pressed={name === 'phone' ? pane === 'phone' : pane !== 'phone'}
                            onClick={() => setPane(name)}
                            className={`min-h-11 flex-1 border-b-2 text-sm font-medium ${(name === 'phone') === (pane === 'phone') ? 'border-wa-emerald-600' : 'border-transparent text-wa-text-secondary'}`}
                        >
                            {name === 'phone' ? 'Customer’s phone' : 'Your inbox'}
                        </button>
                    ))}
                </div>
            )}

            <main className="flex min-h-0 flex-1">
                <nav
                    aria-label="Chats"
                    className={`w-full shrink-0 overflow-y-auto border-wa-border bg-wa-panel-bg py-2 lg:block lg:w-[300px] lg:border-r ${pane === 'list' ? '' : 'hidden'}`}
                >
                    {contacts?.map((contact) => (
                        <ChatListItem
                            key={contact.id}
                            render={<button type="button" aria-current={contact.id === openId ? 'true' : undefined} />}
                            className="w-[calc(100%-1rem)] text-left"
                            name={contact.name}
                            lastMessage={contact.preview}
                            timestamp={time(contact.lastAt)}
                            unreadCount={contact.unread}
                            isSelected={contact.id === openId}
                            onClick={() => {
                                setOpenId(contact.id);
                                setPane('chat');
                            }}
                        />
                    ))}
                    {contacts?.length === 0 && (
                        <p className="px-5 py-4 text-sm leading-relaxed text-wa-text-secondary">
                            {demo
                                ? 'No chats yet. Write something on the customer’s phone.'
                                : 'No chats yet. Write to your number from a phone.'}
                        </p>
                    )}
                </nav>

                {open ? (
                    <Conversation
                        key={open.id}
                        contact={open}
                        messages={messages}
                        business={business}
                        refresh={refresh}
                        onBack={demo ? undefined : () => setPane('list')}
                        className={pane === 'chat' ? 'flex' : 'hidden lg:flex'}
                    />
                ) : (
                    <section
                        className={`wa-wallpaper flex-1 items-center justify-center p-8 lg:flex ${pane === 'chat' ? 'flex' : 'hidden'}`}
                    >
                        <p className="max-w-xs rounded-lg bg-wa-panel-bg px-4 py-3 text-center text-sm text-wa-text-secondary">
                            {contacts?.length ? 'Pick a chat.' : 'Chats with your customers open here.'}
                        </p>
                    </section>
                )}

                {demo && (
                    <Phone
                        messages={messages}
                        business={business}
                        bot={open?.bot ?? true}
                        refresh={refresh}
                        className={pane === 'phone' ? 'flex' : 'hidden lg:flex'}
                    />
                )}
            </main>
            {setup && <SetupDialog onClose={() => setSetup(false)} />}
        </div>
    );
}

interface ConversationProps {
    contact: Contact;
    messages: Message[];
    business: string;
    refresh: () => Promise<void>;
    onBack?: () => void;
    className: string;
}

function Conversation({ contact, messages, business, refresh, onBack, className }: ConversationProps) {
    const closed = Date.now() - contact.lastInboundAt > WINDOW_MS;
    const [error, setError] = useState<string>();
    const setBot = async (bot: boolean) => {
        setError(await post('/api/chats', { contact: contact.id, bot }, 'PATCH'));
        await refresh();
    };
    return (
        <section aria-label={`Chat with ${contact.name}`} className={`min-w-0 flex-1 flex-col ${className}`}>
            <div className="flex shrink-0 items-center bg-wa-panel-header-bg">
                {onBack && (
                    <button
                        type="button"
                        onClick={onBack}
                        aria-label="Back to the chats"
                        className="grid size-11 shrink-0 place-items-center lg:hidden"
                    >
                        <ArrowLeft size={20} aria-hidden="true" />
                    </button>
                )}
                <ChatHeader
                    className="min-w-0 flex-1"
                    name={contact.name}
                    status={contact.bot ? 'The bot answers' : 'You answer, the bot is quiet'}
                    customActions={
                        <button
                            type="button"
                            onClick={() => setBot(!contact.bot)}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-wa-border px-4 text-sm font-medium hover:bg-wa-hover"
                        >
                            {contact.bot ? (
                                <UserRound size={17} aria-hidden="true" />
                            ) : (
                                <Bot size={17} aria-hidden="true" />
                            )}
                            {contact.bot ? 'Take over' : 'Back to the bot'}
                        </button>
                    }
                />
            </div>
            {error && (
                <p role="alert" className="bg-wa-panel-bg px-4 py-2 text-sm text-wa-text-critical">
                    {error}
                </p>
            )}
            <Thread
                label={`Messages with ${contact.name}`}
                messages={messages}
                business={business}
                customer={contact.name}
                side="business"
            >
                {!contact.bot && (
                    <SystemMessageBubble>A person has this chat. The bot stays quiet.</SystemMessageBubble>
                )}
            </Thread>
            <Composer
                placeholder={closed ? 'Closed: 24 hours passed since their last message' : 'Answer as a person'}
                disabled={closed}
                onSend={async (text) => {
                    const problem = await post('/api/send', { contact: contact.id, text });
                    await refresh();
                    return problem;
                }}
            />
        </section>
    );
}

interface PhoneProps {
    messages: Message[];
    business: string;
    bot: boolean;
    refresh: () => Promise<void>;
    className: string;
}

const SUGGESTIONS = ['Hi!', 'When are you open?', 'Can I talk to a person?'];

/** Demo mode: the customer's side, played by the visitor. */
function Phone({ messages, business, bot, refresh, className }: PhoneProps) {
    const [pending, setPending] = useState(0);
    const send = async (type: string, body: object, contextId?: string) => {
        setPending((n) => n + 1);
        // Shows their message while the bot is still busy.
        setTimeout(refresh, 250);
        const problem = await post('/api/simulate', { type, body, contextId });
        await refresh();
        setPending((n) => n - 1);
        return problem;
    };
    const write = (text: string) => send('text', { body: text });
    return (
        <section
            aria-label="The customer’s phone"
            className={`min-w-0 flex-1 flex-col lg:my-4 lg:mr-4 lg:ml-4 lg:max-w-[380px] lg:overflow-hidden lg:rounded-[2rem] lg:border-[6px] lg:border-[#1f2c33] lg:shadow-xl ${className}`}
        >
            <ChatHeader name={business} status={pending && bot ? 'typing…' : 'You are the customer here'} />
            <Thread
                label="The customer’s chat"
                messages={messages}
                business={business}
                customer="You"
                side="customer"
                onReply={(reply, contextId) => send('interactive', reply, contextId)}
                onShareLocation={(contextId) =>
                    send(
                        'location',
                        { latitude: 51.4571, longitude: -2.5823, name: 'Home', address: '7 Harbour Street' },
                        contextId,
                    )
                }
            >
                {pending > 0 && bot && <TypingIndicator />}
            </Thread>
            {messages.length === 0 && (
                <div className="flex shrink-0 flex-wrap gap-2 bg-wa-conversation-bg px-4 py-3">
                    {SUGGESTIONS.map((text) => (
                        <button
                            key={text}
                            type="button"
                            onClick={() => write(text)}
                            className="min-h-11 rounded-full border border-wa-border bg-wa-panel-bg px-4 text-sm hover:bg-wa-hover"
                        >
                            {text}
                        </button>
                    ))}
                </div>
            )}
            <Composer placeholder="Write as the customer" onSend={write} />
        </section>
    );
}
