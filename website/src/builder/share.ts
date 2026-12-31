/** Drafts travel in the link's hash, so refreshing keeps them and nothing is sent to a server. */
import {
    FIELD_KINDS,
    type FieldDraft,
    type FieldKind,
    FLOW_CATEGORIES,
    type FlowDraft,
    INPUT_TYPES,
    MAX_FIELDS,
    MAX_SCREENS,
    type ScreenDraft,
} from './flow.ts';
import { BUTTONS, type ButtonDraft, CATEGORIES, HEADERS, LANGUAGES, type TemplateDraft } from './template.ts';

export type Shared = { mode: 'template'; draft: TemplateDraft } | { mode: 'flow'; draft: FlowDraft };

// A link can hold anything, so every value is read through one of these.
type Read<T> = (value: unknown) => T;
type Shape<T> = { [K in keyof T]-?: Read<T[K]> };

const fail = (): never => {
    throw new Error('Not a draft');
};
/** Longer than any text Meta takes, so that a crafted draft cannot keep the checks busy. */
const MAX_TEXT = 5000;
const string: Read<string> = (v) => (typeof v === 'string' && v.length <= MAX_TEXT ? v : fail());
const boolean: Read<boolean> = (v) => (typeof v === 'boolean' ? v : fail());
const number: Read<number> = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : fail());
const optional =
    <T>(read: Read<T>): Read<T | undefined> =>
    (v) =>
        v === undefined ? undefined : read(v);
const oneOf =
    <T extends string>(options: readonly T[]): Read<T> =>
    (v) =>
        options.find((option) => option === v) ?? fail();
const list =
    <T>(item: Read<T>, max: number, min = 0): Read<T[]> =>
    (v) =>
        Array.isArray(v) && v.length >= min && v.length <= max ? v.map(item) : fail();
const object =
    <T extends object>(shape: Shape<T>): Read<T> =>
    (v) => {
        if (!v || typeof v !== 'object') return fail();
        const entries = Object.entries(shape) as [string, Read<unknown>][];
        return Object.fromEntries(entries.map(([key, read]) => [key, read((v as Record<string, unknown>)[key])])) as T;
    };
const strings: Read<Record<string, string>> = (v) =>
    v && typeof v === 'object' && Object.keys(v).length <= 100
        ? Object.fromEntries(Object.entries(v).map(([key, value]) => [key, string(value)]))
        : fail();

const template = object<TemplateDraft>({
    name: string,
    category: oneOf(CATEGORIES),
    language: oneOf(LANGUAGES.map(([code]) => code)),
    header: object({ type: oneOf(HEADERS), text: string }),
    body: string,
    footer: string,
    buttons: list(object<ButtonDraft>({ type: oneOf(BUTTONS), text: string, value: string, sample: string }), 10),
    samples: strings,
    auth: object({ warning: boolean, minutes: number, button: string }),
});

const field = object<FieldDraft>({
    kind: oneOf(Object.keys(FIELD_KINDS) as FieldKind[]),
    label: string,
    required: boolean,
    input: oneOf(INPUT_TYPES),
    options: list(string, 200),
    live: optional(boolean),
});

const flow = object<FlowDraft>({
    name: string,
    category: oneOf(FLOW_CATEGORIES.map(([id]) => id)),
    message: string,
    button: string,
    screens: list(
        object<ScreenDraft>({ title: string, button: string, fields: list(field, MAX_FIELDS) }),
        MAX_SCREENS,
        1,
    ),
});

export function toHash({ mode, draft }: Shared): string {
    const bytes = new TextEncoder().encode(JSON.stringify(draft));
    const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
    return `#${mode}=${btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

/** Whether a link can carry the draft and be read back. */
export const fitsLink = (shared: Shared) => fromHash(toHash(shared)) !== 'broken';

/** Null when the link carries no draft, 'broken' when it carries one that cannot be read. */
export function fromHash(hash: string): Shared | 'broken' | null {
    const match = hash.match(/^#(template|flow)=(.*)$/);
    if (!match) return null;
    try {
        const binary = atob(match[2].replace(/-/g, '+').replace(/_/g, '/'));
        const draft: unknown = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))));
        return match[1] === 'flow'
            ? { mode: 'flow', draft: flow(draft) }
            : { mode: 'template', draft: template(draft) };
    } catch {
        return 'broken';
    }
}
