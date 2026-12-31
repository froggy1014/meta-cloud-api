import { createHash, randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { isDemo } from './env';

const COOKIE = 'demo-visitor';

/**
 * Demo mode: each browser is its own customer and sees only its own chat. The
 * number comes from a random cookie, so it cannot be guessed or chosen.
 */
export async function visitorNumber(): Promise<string> {
    const jar = await cookies();
    let id = jar.get(COOKIE)?.value;
    if (!id) {
        id = randomUUID();
        jar.set(COOKIE, id, { httpOnly: true, sameSite: 'lax', maxAge: 86_400, path: '/' });
    }
    return numberFor(id);
}

export function numberFor(id: string): string {
    const digits = BigInt(`0x${createHash('sha256').update(id).digest('hex')}`).toString();
    return `1555${digits.slice(0, 11)}`;
}

/** The chat a request may touch: in the demo always the visitor's own. */
export async function allowedContact(wanted: string | null | undefined): Promise<string | undefined> {
    if (isDemo) return visitorNumber();
    return wanted && /^[\w.-]{3,128}$/.test(wanted) ? wanted : undefined;
}
