import { useCallback, useEffect, useRef, useState } from 'react';
import type { Contact, Message } from '@/lib/types';

const EVERY_MS = 2000;

export async function post(path: string, body: object, method = 'POST'): Promise<string | undefined> {
    try {
        const response = await fetch(path, {
            method,
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
        });
        if (response.ok) return undefined;
        const { error } = await response.json().catch(() => ({ error: undefined }));
        return error ?? `The server answered ${response.status}.`;
    } catch {
        return 'The server did not answer. Check your connection.';
    }
}

/** Asks for changes every two seconds: works on serverless, where a stream would keep a function running. */
export function useChats(open: string | undefined) {
    const [contacts, setContacts] = useState<Contact[]>();
    const [chat, setChat] = useState<{ id?: string; messages: Message[] }>({ messages: [] });
    const [offline, setOffline] = useState(false);
    const latest = useRef(0);
    const loading = useRef(false);

    const refresh = useCallback(async () => {
        const turn = ++latest.current;
        loading.current = true;
        try {
            const response = await fetch(`/api/chats${open ? `?contact=${encodeURIComponent(open)}` : ''}`);
            if (!response.ok) throw new Error(String(response.status));
            const data = await response.json();
            // A slower, older answer must not replace a newer one.
            if (turn !== latest.current) return;
            setContacts(data.contacts);
            setChat({ id: open, messages: data.messages });
            setOffline(false);
        } catch {
            if (turn === latest.current) setOffline(true);
        } finally {
            if (turn === latest.current) loading.current = false;
        }
    }, [open]);

    useEffect(() => {
        refresh();
        const timer = setInterval(() => {
            // On a slow connection, wait for the last answer instead of replacing it.
            if (document.visibilityState === 'visible' && !loading.current) refresh();
        }, EVERY_MS);
        document.addEventListener('visibilitychange', refresh);
        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', refresh);
        };
    }, [refresh]);

    return { contacts, messages: chat.id === open ? chat.messages : [], offline, refresh };
}
