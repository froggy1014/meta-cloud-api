import * as React from 'react';
import { CallPermissionBubble } from '@/components/ui/whatsapp/call-permission';
import { ChatBubble, type MessageStatus } from '@/components/ui/whatsapp/chat-bubble';
import { ChatHeader } from '@/components/ui/whatsapp/chat-header';
import { ChatListItem } from '@/components/ui/whatsapp/chat-list-item';
import { CtaUrlBubble } from '@/components/ui/whatsapp/cta-url-bubble';
import { DateSeparator } from '@/components/ui/whatsapp/date-separator';
import { FileAttachmentBubble } from '@/components/ui/whatsapp/file-attachment-bubble';
import { FilterChips } from '@/components/ui/whatsapp/filter-chips';
import { ImageBubble } from '@/components/ui/whatsapp/image-bubble';
import { InteractiveButtonBubble } from '@/components/ui/whatsapp/interactive-button-bubble';
import { InteractiveReplyBubble } from '@/components/ui/whatsapp/interactive-reply-bubble';
import { ListMessageBubble } from '@/components/ui/whatsapp/list-message-bubble';
import { LocationBubble } from '@/components/ui/whatsapp/location-bubble';
import { MessageInput } from '@/components/ui/whatsapp/message-input';
import { SystemMessageBubble } from '@/components/ui/whatsapp/system-message-bubble';
import { TemplateBubble } from '@/components/ui/whatsapp/template-bubble';
import { TypingIndicator } from '@/components/ui/whatsapp/typing-indicator';
import { type BotMessage, calls, type Reply, type Scenario } from '../../landing/scenarios';

type Entry =
    | { id: number; from: 'bot'; time: string; message: BotMessage }
    | { id: number; from: 'me'; time: string; text: string; quote?: string; status: MessageStatus; reaction?: string };

interface Traffic {
    id: number;
    out: boolean;
    name: string;
    detail: string;
}

interface Chat {
    entries: Entry[];
    traffic: Traffic[];
    step: string;
    typing: boolean;
    unread: number;
    /** Minutes passed since the first message, so timestamps move forward. */
    clock: number;
}

type Props = { scenarios: Scenario[] } & Record<string, unknown>;

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let nextId = 1;
const clockTime = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

function firstChat(scenario: Scenario): Chat {
    const time = clockTime(scenario.time);
    const entries: Entry[] = scenario.first.messages.map((message, i) => ({ id: -i - 1, from: 'bot', time, message }));
    const traffic: Traffic[] = scenario.first.messages.map(({ kind }, i) => ({
        id: -i - 1,
        out: true,
        name: calls[kind][0],
        detail: calls[kind][1],
    }));
    if (scenario.opening) {
        entries.unshift({ id: -9, from: 'me', time, text: scenario.opening, status: 'read' });
        traffic.unshift({ id: -9, out: false, name: 'webhook', detail: 'text' });
    }
    return {
        entries,
        traffic,
        step: scenario.first.step,
        typing: false,
        unread: scenario.first.messages.length,
        clock: scenario.time,
    };
}

function preview(entry: Entry | undefined): string {
    if (!entry) return '';
    if (entry.from === 'me') return entry.text;
    const m = entry.message;
    if ('text' in m) return m.text;
    if (m.kind === 'image') return `📷 ${m.caption}`;
    if (m.kind === 'document') return `📄 ${m.file}`;
    if (m.kind === 'location') return `📍 ${m.name}`;
    if (m.kind === 'call') return 'Can we call you?';
    return '';
}

interface BotBubbleProps {
    entry: Entry & { from: 'bot' };
    onReply: (reply: Reply, quote: string) => void;
    /** Says what a tap would do where the demo has nothing real to open. */
    onNote: (text: string) => void;
}

function BotBubble({ entry, onReply, onNote }: BotBubbleProps) {
    const { message: m, time } = entry;
    switch (m.kind) {
        case 'text':
            return (
                <ChatBubble timestamp={time} showTail>
                    {m.text}
                </ChatBubble>
            );
        case 'buttons':
            return (
                <InteractiveButtonBubble
                    body={m.text}
                    timestamp={time}
                    buttons={m.replies.map(({ title }) => ({ title }))}
                    onButtonClick={({ title }) => {
                        const reply = m.replies.find((r) => r.title === title);
                        if (reply) onReply(reply, m.text);
                    }}
                />
            );
        case 'template':
            return (
                <TemplateBubble
                    body={m.text}
                    footer={m.footer}
                    timestamp={time}
                    buttons={m.replies.map(({ title }) => ({ type: 'quick_reply', label: title }))}
                    onButtonClick={(button) => {
                        const reply = m.replies.find((r) => 'label' in button && r.title === button.label);
                        if (reply) onReply(reply, m.text);
                    }}
                />
            );
        case 'list':
            return (
                <ListMessageBubble
                    body={m.text}
                    buttonLabel={m.button}
                    timestamp={time}
                    sections={[{ title: m.section, rows: m.replies.map(({ title }) => ({ title })) }]}
                    onRowSelect={({ title }) => {
                        const reply = m.replies.find((r) => r.title === title);
                        if (reply) onReply(reply, m.text);
                    }}
                />
            );
        case 'location':
            return <LocationBubble {...m} mapImageUrl="/demo/map.svg" timestamp={time} />;
        case 'image':
            return <ImageBubble src={m.src} alt={m.alt} caption={m.caption} timestamp={time} />;
        case 'cta':
            return (
                // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: only relays clicks of the real button inside
                <div
                    onClick={(e) => {
                        if ((e.target as Element).closest('button')) onNote('Your payment page opens here.');
                    }}
                >
                    <CtaUrlBubble body={m.text} displayText={m.label} timestamp={time} />
                </div>
            );
        case 'document':
            return (
                <FileAttachmentBubble
                    fileName={m.file}
                    fileSize={m.size}
                    fileType="pdf"
                    timestamp={time}
                    onDownload={() => onNote('Your PDF downloads here.')}
                />
            );
        case 'call':
            return (
                <CallPermissionBubble
                    bizName={m.name}
                    timestamp={time}
                    onChoose={(choice) =>
                        onNote(
                            choice === 'not_now'
                                ? `${m.name} can't call you.`
                                : `${m.name} can now call you. Your webhook gets the answer.`,
                        )
                    }
                />
            );
        case 'system':
            return <SystemMessageBubble>{m.text}</SystemMessageBubble>;
        default:
            return null;
    }
}

/** Moves the marker to the code that runs at this step and scrolls it into view. */
function pointAt(pane: HTMLElement, step: string) {
    const pre = pane.querySelector('pre');
    if (!pre) return;
    let bar = pre.querySelector<HTMLElement>('.marker');
    if (!bar) {
        bar = document.createElement('span');
        bar.className = 'marker';
        pre.prepend(bar);
    }
    const lines = [...pre.querySelectorAll<HTMLElement>('.line')];
    const start = lines.findIndex((l) => l.dataset.step === step);
    pre.classList.toggle('running', start >= 0);
    const first = lines[start];
    if (!first) return;
    let end = start;
    // A blank line inside a step carries no step name; it ends at the first line of another step.
    for (let i = start + 1; i < lines.length; i++) {
        const name = lines[i]?.dataset.step;
        if (name === step) end = i;
        else if (name) break;
    }
    const last = lines[end] ?? first;
    lines.forEach((line, i) => {
        line.classList.toggle('active', i >= start && i <= end);
    });
    const height = last.offsetTop + last.offsetHeight - first.offsetTop;
    bar.style.transform = `translateY(${first.offsetTop}px) scaleY(${height})`;
    pane.scrollTo({
        top: Math.max(0, first.offsetTop - Math.max(20, (pane.clientHeight - height) / 2)),
        behavior: still() ? 'auto' : 'smooth',
    });
}

/** What the self-playing tour taps in each chat, until the visitor takes over. */
const tour: [chat: string, taps: string[]][] = [
    ['booking', ['Change time', '20:30']],
    ['delivery', ['Leave it at my door']],
    ['florist', ['Order a bunch']],
    ['clinic', ['Send the report']],
    ['support', ['Talk to a person']],
];

/** The newest reply with this title that the chat still offers. */
function findReply(chat: Chat | undefined, title: string): { reply: Reply; quote: string; button: string } | undefined {
    for (const entry of chat?.entries.toReversed() ?? []) {
        if (entry.from !== 'bot' || !('replies' in entry.message)) continue;
        const m = entry.message;
        const reply = m.replies.find((r) => r.title === title);
        if (reply) return { reply, quote: m.text, button: m.kind === 'list' ? m.button : title };
    }
}

/** Sends a spark along an arc from one element to another inside the app. */
function spark(app: HTMLElement | null, from: Element | null | undefined, to: Element | null | undefined) {
    if (!app || !from || !to || still()) return;
    const box = app.getBoundingClientRect();
    const centre = (el: Element) => {
        const r = el.getBoundingClientRect();
        return [
            Math.min(r.left + Math.min(r.width / 2, 120), box.right - 12) - box.left,
            r.top + Math.min(r.height / 2, 14) - box.top,
        ] as const;
    };
    const [x0, y0] = centre(from);
    const [x1, y1] = centre(to);
    // Several dots on the same path, each a little later and smaller, read as one spark with a tail.
    for (let i = 0; i < 14; i++) {
        const dot = document.createElement('i');
        dot.className = 'wa-spark';
        app.append(dot);
        const lift = Math.min(90, Math.abs(x1 - x0) / 4);
        const frames = Array.from({ length: 13 }, (_, k) => {
            const t = k / 12;
            const x = x0 + (x1 - x0) * t;
            const y = y0 + (y1 - y0) * t - lift * 4 * t * (1 - t);
            return {
                transform: `translate(${x}px, ${y}px) scale(${1 - i * 0.06})`,
                opacity: k === 12 ? 0 : 1 - i * 0.06,
            };
        });
        dot.animate(frames, {
            duration: 520,
            delay: i * 11,
            easing: 'cubic-bezier(0.5, 0, 0.2, 1)',
            fill: 'both',
        }).finished.then(
            () => dot.remove(),
            () => dot.remove(),
        );
    }
}

export default function WhatsAppDemo({ scenarios, ...slots }: Props) {
    const [chats, setChats] = React.useState<Record<string, Chat>>(() =>
        Object.fromEntries(scenarios.map((s, i) => [s.id, i ? firstChat(s) : { ...firstChat(s), unread: 0 }])),
    );
    const [openId, setOpenId] = React.useState<string>(scenarios[0]?.id ?? '');
    /** Phones show the list or the chat, like the app does. */
    const [view, setView] = React.useState<'list' | 'chat'>('list');
    const [filter, setFilter] = React.useState('all');
    const [touring, setTouring] = React.useState(false);
    const appRef = React.useRef<HTMLDivElement>(null);
    const latest = React.useRef(chats);
    latest.current = chats;
    const shown = React.useRef(openId);
    shown.current = openId;
    const logRef = React.useRef<HTMLDivElement>(null);
    const codeRef = React.useRef<HTMLDivElement>(null);
    const headRef = React.useRef<HTMLDivElement>(null);
    const listRef = React.useRef<HTMLUListElement>(null);
    /** A newer run in the same chat cancels the steps still waiting in the old one. */
    const runs = React.useRef<Record<string, number>>({});

    const scenario = scenarios.find((s) => s.id === openId) ?? scenarios[0];
    const chat = chats[openId];

    React.useEffect(() => {
        const stop = runs.current;
        return () => {
            for (const id of Object.keys(stop)) stop[id] = -1;
        };
    }, []);

    const step = chat?.step ?? '';
    // biome-ignore lint/correctness/useExhaustiveDependencies: `view` decides whether the pane is laid out yet
    React.useEffect(() => {
        const pane = codeRef.current?.querySelector<HTMLElement>(`[data-code="${openId}"] .lp-code`);
        if (pane) pointAt(pane, step);
    }, [openId, step, view]);

    const actions = React.useRef({ open, send, restart, findButton });
    actions.current = { open, send, restart, findButton };

    // The tour starts by itself unless the visitor prefers less motion, and ends at their first tap or key.
    React.useEffect(() => setTouring(!still()), []);
    React.useEffect(() => {
        const app = appRef.current;
        if (!touring || !app) return;
        let live = true;
        let visible = false;
        const seen = new IntersectionObserver(
            ([e]) => {
                visible = (e?.intersectionRatio ?? 0) >= 0.35;
            },
            { threshold: 0.35 },
        );
        seen.observe(app);
        const wait = async (ms: number) => {
            await new Promise((done) => setTimeout(done, ms));
            while (live && (!visible || document.hidden)) await new Promise((done) => setTimeout(done, 250));
            return live;
        };
        (async () => {
            for (let i = 0; live; i++) {
                const [id, taps] = tour[i % tour.length] as (typeof tour)[number];
                if (i >= tour.length) actions.current.restart(id);
                if (i === 0 && !(await wait(1200))) return;
                actions.current.open(id, true);
                if (!(await wait(1400))) return;
                for (const title of taps) {
                    const found = findReply(latest.current[id], title);
                    if (!found) break;
                    const button = actions.current.findButton(found.button);
                    button?.classList.add('wa-tap');
                    const playing = await wait(420);
                    button?.classList.remove('wa-tap');
                    if (!playing) return;
                    await actions.current.send(title, found.quote, found.reply, id);
                    if (!(await wait(1500))) return;
                }
                if (!(await wait(1300))) return;
            }
        })();
        const takeOver = () => setTouring(false);
        app.addEventListener('pointerdown', takeOver, true);
        app.addEventListener('keydown', takeOver, true);
        // Tabbing in from outside: the keydown happens elsewhere, and the tour must not hide what has focus.
        app.addEventListener('focusin', takeOver);
        const motion = matchMedia('(prefers-reduced-motion: reduce)');
        motion.addEventListener('change', takeOver);
        return () => {
            live = false;
            seen.disconnect();
            app.removeEventListener('pointerdown', takeOver, true);
            app.removeEventListener('keydown', takeOver, true);
            app.removeEventListener('focusin', takeOver);
            motion.removeEventListener('change', takeOver);
        };
    }, [touring]);

    const size = (chat?.entries.length ?? 0) + (chat?.typing ? 1 : 0);
    // biome-ignore lint/correctness/useExhaustiveDependencies: scroll to the newest message whenever one arrives
    React.useEffect(() => {
        const log = logRef.current;
        log?.scrollTo({ top: log.scrollHeight });
    }, [openId, size, view]);

    if (!scenario || !chat) return null;

    const update = (id: string, change: (c: Chat) => Partial<Chat>) =>
        setChats((all) => {
            const current = all[id];
            return current ? { ...all, [id]: { ...current, ...change(current) } } : all;
        });

    const trace = (id: string, out: boolean, name: string, detail: string) =>
        update(id, (c) => ({ traffic: [...c.traffic, { id: nextId++, out, name, detail }].slice(-4) }));

    function findButton(title: string) {
        return [...(logRef.current?.querySelectorAll<HTMLElement>('button') ?? [])]
            .reverse()
            .find((b) => b.textContent?.trim() === title);
    }

    const activeLine = () => codeRef.current?.querySelector('[data-code]:not([hidden]) .line.active');

    function open(id: string, byTour = false) {
        setOpenId(id);
        setView('chat');
        update(id, () => ({ unread: 0 }));
        if (byTour) return;
        // The list is hidden on phones once a chat opens; keep the keyboard in what is now visible.
        requestAnimationFrame(() => {
            if (!listRef.current?.offsetParent) headRef.current?.focus({ preventScroll: true });
        });
    }

    async function send(text: string, quote?: string, reply?: Reply, id: string = openId) {
        const { answers = {}, first, opening } = scenarios.find((s) => s.id === id) ?? {};
        const run = (runs.current[id] ?? 0) + 1;
        runs.current[id] = run;
        const reduced = still();
        const wait = async (ms: number) => {
            await new Promise((done) => setTimeout(done, reduced ? Math.min(ms, 120) : ms));
            return runs.current[id] === run;
        };

        const mine = nextId++;
        const mark = (change: { status?: MessageStatus; reaction?: string }) =>
            update(id, (c) => ({
                entries: c.entries.map((e) => (e.id === mine && e.from === 'me' ? { ...e, ...change } : e)),
            }));
        const receive = (message: BotMessage) =>
            update(id, (c) => ({
                clock: c.clock + 1,
                unread: shown.current === id ? 0 : c.unread + 1,
                entries: [...c.entries, { id: nextId++, from: 'bot', time: clockTime(c.clock + 1), message }],
            }));

        update(id, (c) => ({
            typing: false,
            clock: c.clock + 1,
            entries: [
                ...c.entries,
                { id: mine, from: 'me', time: clockTime(c.clock + 1), text, quote, status: 'sent' },
            ],
        }));
        trace(id, false, 'webhook', reply?.event ?? 'text');
        // Chats that open with the customer's text have an onText handler, so any text runs it again.
        const next = reply ?? (opening && first ? { step: first.step } : undefined);
        if (!next) {
            if (!(await wait(500))) return;
            mark({ status: 'delivered' });
            receive({ kind: 'system', text: 'The code of this bot only handles button taps. Tap one to go on.' });
            return;
        }

        const tapped = (reply && findButton(reply.title)) ?? logRef.current?.lastElementChild;
        update(id, () => ({ step: 'hook' }));
        requestAnimationFrame(() => shown.current === id && spark(appRef.current, tapped, activeLine()));
        if (!(await wait(520))) return;
        mark({ status: 'delivered' });
        if (!(await wait(350))) return;
        mark({ status: 'read' });
        update(id, () => ({ step: next.step, typing: true }));
        if (!(await wait(700))) return;
        if (shown.current === id) spark(appRef.current, activeLine(), logRef.current?.lastElementChild);
        if (!(await wait(480))) return;
        update(id, () => ({ typing: false }));
        for (const message of (reply ? answers[reply.step] : first?.messages) ?? []) {
            trace(id, true, ...calls[message.kind]);
            if (message.kind === 'reaction') mark({ reaction: message.emoji });
            else receive('text' in message ? { ...message, text: message.text.replace('{reply}', text) } : message);
            if (!(await wait(550))) return;
        }
    }

    function note(text: string) {
        update(openId, (c) => ({
            entries: [
                ...c.entries,
                { id: nextId++, from: 'bot', time: clockTime(c.clock), message: { kind: 'system', text } },
            ],
        }));
    }

    function restart(id: string = openId) {
        const s = scenarios.find((x) => x.id === id);
        if (!s) return;
        runs.current[s.id] = (runs.current[s.id] ?? 0) + 1;
        setChats((all) => ({ ...all, [s.id]: { ...firstChat(s), unread: 0 } }));
    }

    return (
        <div className="wa-app" data-view={view} ref={appRef}>
            <nav className="wa-list" aria-label="Example chats">
                <p className="wa-list-title">Chats</p>
                <FilterChips
                    aria-label="Filter chats"
                    value={filter}
                    onValueChange={setFilter}
                    items={[
                        { value: 'all', label: 'All' },
                        {
                            value: 'unread',
                            label: 'Unread',
                            count: scenarios.filter((s) => chats[s.id]?.unread).length,
                        },
                    ]}
                />
                <ul ref={listRef}>
                    {scenarios
                        .filter((s) => filter === 'all' || chats[s.id]?.unread || s.id === openId)
                        .map((s) => {
                            const c = chats[s.id];
                            const last = c?.entries.at(-1);
                            return (
                                <li key={s.id}>
                                    <ChatListItem
                                        render={
                                            <button type="button" aria-current={s.id === openId ? 'true' : undefined} />
                                        }
                                        onClick={() => open(s.id)}
                                        name={s.name}
                                        avatar={s.photo}
                                        lastMessage={preview(last)}
                                        lastMessageStatus={last?.from === 'me' ? last.status : undefined}
                                        timestamp={last?.time}
                                        unreadCount={c?.unread}
                                        isTyping={c?.typing}
                                        isSelected={s.id === openId}
                                    />
                                </li>
                            );
                        })}
                </ul>
                <p className="wa-list-note">You are the customer in every chat. Nothing is really sent.</p>
                {touring && <p className="wa-list-note wa-touring">Playing by itself. Tap anything to take over.</p>}
            </nav>

            <section className="wa-chat" aria-label={`Chat with ${scenario.name}`}>
                <ChatHeader
                    ref={headRef}
                    tabIndex={-1}
                    name={scenario.name}
                    avatar={scenario.photo}
                    status={chat.typing ? 'typing...' : 'Business account'}
                    onBack={() => {
                        setView('list');
                        requestAnimationFrame(() =>
                            listRef.current
                                ?.querySelector<HTMLElement>('[aria-current]')
                                ?.focus({ preventScroll: true }),
                        );
                    }}
                    customActions={
                        chat.entries.some((e) => e.id > 0) && (
                            <button
                                type="button"
                                className="wa-restart"
                                onClick={() => {
                                    restart();
                                    headRef.current?.focus({ preventScroll: true });
                                }}
                            >
                                Start over
                            </button>
                        )
                    }
                />
                <div
                    ref={logRef}
                    className="wa-log wa-wallpaper"
                    role="log"
                    aria-live={touring ? 'off' : 'polite'}
                    aria-label="Messages"
                    // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard
                    tabIndex={0}
                    key={openId}
                >
                    <DateSeparator label="Today" />
                    {chat.entries.map((entry) => (
                        <div key={entry.id} className={entry.id > 0 ? 'wa-arrive' : undefined} data-from={entry.from}>
                            {entry.from === 'bot' ? (
                                <BotBubble
                                    entry={entry}
                                    onReply={(reply, quote) => send(reply.title, quote, reply)}
                                    onNote={note}
                                />
                            ) : entry.quote ? (
                                <InteractiveReplyBubble
                                    variant="outgoing"
                                    title={entry.text}
                                    quotedAuthor={scenario.name}
                                    quotedText={entry.quote}
                                    timestamp={entry.time}
                                    status={entry.status}
                                    showTail
                                />
                            ) : (
                                <ChatBubble variant="outgoing" timestamp={entry.time} status={entry.status} showTail>
                                    {entry.text}
                                </ChatBubble>
                            )}
                            {entry.from === 'me' && entry.reaction && (
                                <span className="wa-reaction">
                                    {entry.reaction}
                                    {[0, 1, 2, 3, 4, 5].map((i) => (
                                        <i key={i} aria-hidden="true">
                                            {entry.reaction}
                                        </i>
                                    ))}
                                </span>
                            )}
                        </div>
                    ))}
                    {chat.typing && <TypingIndicator />}
                </div>
                <MessageInput
                    key={`input-${openId}`}
                    placeholder="Type a message"
                    onSubmit={(text) => send(text)}
                    trailingActions={({ hasMessage, submit }) =>
                        hasMessage && (
                            <button type="button" className="wa-send" onClick={submit} aria-label="Send">
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                                    <path d="M3 20.5v-7l9-1.5-9-1.5v-7L21.500 12z" />
                                </svg>
                            </button>
                        )
                    }
                />
            </section>

            <section className="wa-code" aria-label="The code behind this chat" ref={codeRef}>
                {scenarios.map((s) => (
                    <div key={s.id} data-code={s.id} hidden={s.id !== openId}>
                        {slots[s.id] as React.ReactNode}
                    </div>
                ))}
                <ol className="wa-traffic" aria-label="API traffic">
                    {chat.traffic.map((t) => (
                        <li key={t.id} className={t.out ? undefined : 'in'}>
                            <span>{t.out ? 'sent' : 'received'}</span>
                            <b>{t.name}</b>
                            <em>{t.detail}</em>
                        </li>
                    ))}
                </ol>
            </section>
        </div>
    );
}
