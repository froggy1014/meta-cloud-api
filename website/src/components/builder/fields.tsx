import * as React from 'react';
import type { Problem } from '../../builder/template';

/** Problems of the draft being edited, so each field can show its own. */
export const Problems = React.createContext<Problem[]>([]);

const useProblem = (path: string) => React.useContext(Problems).find((p) => p.path === path)?.message;

export function Notice({ path }: { path: string }) {
    const problem = useProblem(path);
    return problem ? <p className="bd-problem">{problem}</p> : null;
}

interface TextProps {
    path: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    max?: number;
    rows?: number;
    /** Keeps the label for screen readers only, where the row already says what it is. */
    quiet?: boolean;
    placeholder?: string;
    inputRef?: React.Ref<HTMLTextAreaElement>;
}

export function Text({ path, label, value, onChange, max, rows, quiet, placeholder, inputRef }: TextProps) {
    const id = React.useId();
    const problem = useProblem(path);
    const shared = {
        id,
        value,
        placeholder,
        'aria-invalid': problem ? true : undefined,
        'aria-describedby': problem ? `${id}-problem` : undefined,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    };
    return (
        <div className="bd-field">
            <label htmlFor={id} className={quiet ? 'sr-only' : undefined}>
                <span>{label}</span>
                {max && value.length > max * 0.75 && (
                    <span className="bd-count">
                        {value.length}/{max}
                    </span>
                )}
            </label>
            {rows ? (
                <textarea {...shared} ref={inputRef} rows={rows} />
            ) : (
                <input {...shared} type="text" autoComplete="off" />
            )}
            {problem && (
                <p className="bd-problem" id={`${id}-problem`}>
                    {problem}
                </p>
            )}
        </div>
    );
}

export function Select<T extends string>({
    label,
    value,
    options,
    onChange,
    quiet,
}: {
    label: string;
    value: T;
    options: readonly (readonly [T, string])[];
    onChange: (value: T) => void;
    quiet?: boolean;
}) {
    const id = React.useId();
    return (
        <div className="bd-field">
            <label htmlFor={id} className={quiet ? 'sr-only' : undefined}>
                {label}
            </label>
            <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)}>
                {options.map(([key, text]) => (
                    <option key={key} value={key}>
                        {text}
                    </option>
                ))}
            </select>
        </div>
    );
}

/** A row of choices where every option fits on screen. */
export function Choice<T extends string>({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: T;
    options: readonly (readonly [T, string])[];
    onChange: (value: T) => void;
}) {
    const name = React.useId();
    return (
        <fieldset className="bd-choice">
            <legend>{label}</legend>
            {options.map(([key, text]) => (
                <label key={key}>
                    <input type="radio" name={name} checked={value === key} onChange={() => onChange(key)} />
                    <span>{text}</span>
                </label>
            ))}
        </fieldset>
    );
}

export function Check({
    label,
    checked,
    onChange,
}: {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) {
    return (
        <label className="bd-check">
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
            {label}
        </label>
    );
}

const PATHS = { up: 'm6 15 6-6 6 6', down: 'm6 9 6 6 6-6', remove: 'M6 6l12 12M18 6 6 18' };

export function IconButton({
    icon,
    label,
    ...props
}: { icon: keyof typeof PATHS; label: string } & React.ComponentProps<'button'>) {
    return (
        <button type="button" className="bd-icon" aria-label={label} title={label} {...props}>
            <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d={PATHS[icon]} />
            </svg>
        </button>
    );
}

export const replaceAt = <T,>(list: T[], index: number, item: T) => list.map((old, i) => (i === index ? item : old));
export const removeAt = <T,>(list: T[], index: number) => list.filter((_, i) => i !== index);
export function move<T>(list: T[], from: number, to: number): T[] {
    const next = removeAt(list, from);
    next.splice(to, 0, list[from]);
    return next;
}

/** Move and remove controls of one row in a list. */
export function RowTools<T>({
    list,
    index,
    what,
    onChange,
}: {
    list: T[];
    index: number;
    what: string;
    onChange: (list: T[]) => void;
}) {
    return (
        <span className="bd-tools">
            <IconButton
                icon="up"
                label={`Move ${what} up`}
                disabled={index === 0}
                onClick={() => onChange(move(list, index, index - 1))}
            />
            <IconButton
                icon="down"
                label={`Move ${what} down`}
                disabled={index === list.length - 1}
                onClick={() => onChange(move(list, index, index + 1))}
            />
            <IconButton icon="remove" label={`Remove ${what}`} onClick={() => onChange(removeAt(list, index))} />
        </span>
    );
}

/** A select that adds what is picked, then goes back to its label. */
export function Add<T extends string>({
    label,
    options,
    onAdd,
}: {
    label: string;
    options: readonly (readonly [T, string])[];
    onAdd: (key: T) => void;
}) {
    return (
        <select
            className="bd-add"
            aria-label={label}
            value=""
            onChange={(e) => {
                onAdd(e.target.value as T);
                e.target.value = '';
            }}
        >
            <option value="" disabled>
                {label}
            </option>
            {options.map(([key, text]) => (
                <option key={key} value={key}>
                    {text}
                </option>
            ))}
        </select>
    );
}
