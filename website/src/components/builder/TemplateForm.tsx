import * as React from 'react';
import {
    type ButtonType,
    emptyButton,
    type HeaderType,
    isNamed,
    LANGUAGES,
    LIMITS,
    linkHasVariable,
    sampleOf,
    type TemplateDraft,
    templateVariables,
    variables,
} from '../../builder/template';
import { Add, Check, Choice, Notice, RowTools, replaceAt, Select, Text } from './fields';

const categories = [
    ['UTILITY', 'Utility'],
    ['MARKETING', 'Marketing'],
    ['AUTHENTICATION', 'Login code'],
] as const;

const about = {
    UTILITY: 'Updates about something the customer already did: orders, bookings, invoices.',
    MARKETING: 'Offers, news and anything else that promotes.',
    AUTHENTICATION: 'One-time codes. Meta writes the text, you pick the settings.',
};

const headers: [HeaderType, string][] = [
    ['none', 'None'],
    ['text', 'Text'],
    ['image', 'Image'],
    ['video', 'Video'],
    ['document', 'File'],
];

const buttons: [ButtonType, string][] = [
    ['QUICK_REPLY', 'Quick reply'],
    ['URL', 'Open a link'],
    ['PHONE_NUMBER', 'Call a number'],
    ['COPY_CODE', 'Copy a code'],
    ['FLOW', 'Open a Flow'],
];
const buttonNames = Object.fromEntries(buttons);
const valueLabels: Partial<Record<ButtonType, string>> = {
    URL: 'Link',
    PHONE_NUMBER: 'Phone number',
    COPY_CODE: 'Example code',
    FLOW: 'Flow id',
};

export default function TemplateForm({
    draft,
    onChange,
}: {
    draft: TemplateDraft;
    onChange: (draft: TemplateDraft) => void;
}) {
    const body = React.useRef<HTMLTextAreaElement>(null);
    const set = (change: Partial<TemplateDraft>) => onChange({ ...draft, ...change });
    const { auth } = draft;

    function addVariable() {
        const box = body.current;
        const taken = templateVariables(draft);
        const numbered = taken.length > 0 && !isNamed(draft);
        let name = numbered ? String(variables(draft.body).length + 1) : 'name';
        for (const extra of ['order', 'date', 'time', 'amount', 'place', 'item', 'link', 'note']) {
            if (taken.includes(name) && !numbered) name = extra;
        }
        const at = box?.selectionStart ?? draft.body.length;
        const tag = `{{${name}}}`;
        set({ body: draft.body.slice(0, at) + tag + draft.body.slice(box?.selectionEnd ?? at) });
        requestAnimationFrame(() => {
            box?.focus();
            // Selects the name, so typing renames the variable.
            box?.setSelectionRange(at + 2, at + 2 + name.length);
        });
    }

    return (
        <>
            <Choice
                label="Category"
                value={draft.category}
                options={categories}
                onChange={(category) => set({ category })}
            />
            <p className="bd-hint">{about[draft.category]}</p>
            <div className="bd-pair">
                <Text
                    path="name"
                    label="Name"
                    value={draft.name}
                    max={LIMITS.name}
                    onChange={(name) => set({ name: name.toLowerCase().replace(/[\s-]+/g, '_') })}
                />
                <Select
                    label="Language"
                    value={draft.language}
                    options={LANGUAGES}
                    onChange={(language) => set({ language })}
                />
            </div>

            {draft.category === 'AUTHENTICATION' ? (
                <>
                    <Check
                        label="Warn people not to share the code"
                        checked={auth.warning}
                        onChange={(warning) => set({ auth: { ...auth, warning } })}
                    />
                    <Check
                        label="Say when the code expires"
                        checked={auth.minutes > 0}
                        onChange={(on) => set({ auth: { ...auth, minutes: on ? 10 : 0 } })}
                    />
                    {auth.minutes > 0 && (
                        <div className="bd-field">
                            <label htmlFor="bd-minutes">Minutes until it expires</label>
                            <input
                                id="bd-minutes"
                                type="number"
                                min={1}
                                max={90}
                                value={auth.minutes}
                                onChange={(e) =>
                                    set({ auth: { ...auth, minutes: Math.max(1, Math.trunc(Number(e.target.value))) } })
                                }
                            />
                            <Notice path="auth.minutes" />
                        </div>
                    )}
                    <Text
                        path="auth.button"
                        label="Button"
                        value={auth.button}
                        max={LIMITS.flowText}
                        placeholder="Copy code"
                        onChange={(button) => set({ auth: { ...auth, button } })}
                    />
                </>
            ) : (
                <>
                    <Choice
                        label="Header"
                        value={draft.header.type}
                        options={headers}
                        onChange={(type) => set({ header: { ...draft.header, type } })}
                    />
                    {draft.header.type === 'text' && (
                        <Text
                            path="header"
                            label="Header text"
                            quiet
                            value={draft.header.text}
                            max={LIMITS.header}
                            onChange={(text) => set({ header: { type: 'text', text } })}
                        />
                    )}
                    <div className="bd-body">
                        <Text
                            path="body"
                            label="Message"
                            value={draft.body}
                            max={LIMITS.body}
                            rows={6}
                            inputRef={body}
                            onChange={(text) => set({ body: text })}
                        />
                        <button type="button" className="bd-text-button" onClick={addVariable}>
                            Insert variable
                        </button>
                    </div>
                    {templateVariables(draft).length > 0 && (
                        <fieldset className="bd-samples">
                            <legend>Example values</legend>
                            {templateVariables(draft).map((name) => (
                                <div key={name}>
                                    <code>{name}</code>
                                    <Text
                                        path={`samples.${name}`}
                                        label={`Example for ${name}`}
                                        quiet
                                        value={sampleOf(draft.samples, name)}
                                        onChange={(value) => set({ samples: { ...draft.samples, [name]: value } })}
                                    />
                                </div>
                            ))}
                        </fieldset>
                    )}
                    <Text
                        path="footer"
                        label="Footer"
                        value={draft.footer}
                        max={LIMITS.footer}
                        placeholder="Optional"
                        onChange={(footer) => set({ footer })}
                    />

                    <section className="bd-group" aria-label="Buttons">
                        <h3>Buttons</h3>
                        <Notice path="buttons" />
                        {draft.buttons.map((button, i) => {
                            const change = (next: Partial<typeof button>) =>
                                set({ buttons: replaceAt(draft.buttons, i, { ...button, ...next }) });
                            const label = valueLabels[button.type];
                            return (
                                // biome-ignore lint/suspicious/noArrayIndexKey: rows have no identity besides their position
                                <div className="bd-row" key={i}>
                                    <div className="bd-row-head">
                                        <strong>{buttonNames[button.type]}</strong>
                                        <RowTools
                                            list={draft.buttons}
                                            index={i}
                                            what={button.text || 'button'}
                                            onChange={(next) => set({ buttons: next })}
                                        />
                                    </div>
                                    {button.type !== 'COPY_CODE' && (
                                        <Text
                                            path={`buttons.${i}.text`}
                                            label="Label"
                                            value={button.text}
                                            max={button.type === 'FLOW' ? LIMITS.flowText : LIMITS.buttonText}
                                            onChange={(text) => change({ text })}
                                        />
                                    )}
                                    {label && (
                                        <Text
                                            path={`buttons.${i}.value`}
                                            label={label}
                                            value={button.value}
                                            onChange={(value) => change({ value })}
                                        />
                                    )}
                                    {linkHasVariable(button) && (
                                        <Text
                                            path={`buttons.${i}.sample`}
                                            label="Example for the end of the link"
                                            value={button.sample}
                                            onChange={(sample) => change({ sample })}
                                        />
                                    )}
                                </div>
                            );
                        })}
                        {draft.buttons.length < 10 && (
                            <Add
                                label="Add a button"
                                options={buttons}
                                onAdd={(type) => set({ buttons: [...draft.buttons, emptyButton(type)] })}
                            />
                        )}
                    </section>
                </>
            )}
        </>
    );
}
