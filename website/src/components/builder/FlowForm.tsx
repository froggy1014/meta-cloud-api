import {
    asksSomething,
    emptyField,
    FIELD_KINDS,
    type FieldDraft,
    type FieldKind,
    FLOW_CATEGORIES,
    type FlowDraft,
    hasOptions,
    INPUT_TYPES,
    MAX_FIELDS,
    MAX_SCREENS,
    maxOptions,
    type ScreenDraft,
} from '../../builder/flow';
import { Add, Check, IconButton, Notice, RowTools, removeAt, replaceAt, Select, Text } from './fields';

const kinds = Object.entries(FIELD_KINDS).map(([key, { label }]) => [key, label] as [FieldKind, string]);
const inputs = INPUT_TYPES.map(
    (type) => [type, { text: 'Text', number: 'Number', email: 'Email', phone: 'Phone' }[type]] as const,
);

interface Props {
    draft: FlowDraft;
    onChange: (draft: FlowDraft) => void;
    /** Screen being edited, which the preview shows too. */
    screen: number;
    onScreen: (index: number) => void;
}

interface FieldProps {
    field: FieldDraft;
    path: string;
    /** Whether a server can fill it: only on the last screen, after others. */
    canBeLive: boolean;
    onChange: (field: FieldDraft) => void;
}

function Field({ field, path, canBeLive, onChange }: FieldProps) {
    const set = (change: Partial<FieldDraft>) => onChange({ ...field, ...change });
    return (
        <>
            <Text
                path={`${path}.label`}
                label={asksSomething(field.kind) ? 'Question' : 'Text'}
                quiet
                value={field.label}
                max={FIELD_KINDS[field.kind].max}
                rows={field.kind === 'text' ? 2 : undefined}
                onChange={(label) => set({ label })}
            />
            {hasOptions(field.kind) && (
                <div className="bd-options">
                    {(canBeLive || field.live) && (
                        <Check
                            label="Get the choices from my server"
                            checked={field.live === true}
                            onChange={(live) => set({ live: live || undefined })}
                        />
                    )}
                    {field.live && (
                        <p className="bd-live">
                            Your server gets the answers so far and returns what is free. These are examples:
                        </p>
                    )}
                    {field.options.map((option, i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: options have no identity besides their position
                        <div key={i}>
                            <Text
                                path=""
                                label={`Choice ${i + 1}`}
                                quiet
                                value={option}
                                max={30}
                                onChange={(text) => set({ options: replaceAt(field.options, i, text) })}
                            />
                            <IconButton
                                icon="remove"
                                label={`Remove choice ${option}`}
                                onClick={() => set({ options: removeAt(field.options, i) })}
                            />
                        </div>
                    ))}
                    <Notice path={`${path}.options`} />
                    {field.options.length < maxOptions(field.kind) && (
                        <button
                            type="button"
                            className="bd-text-button"
                            onClick={() => set({ options: [...field.options, `Choice ${field.options.length + 1}`] })}
                        >
                            Add a choice
                        </button>
                    )}
                </div>
            )}
            {asksSomething(field.kind) && (
                <div className="bd-row-foot">
                    <Check label="Required" checked={field.required} onChange={(required) => set({ required })} />
                    {field.kind === 'input' && (
                        <Select
                            label="Answer type"
                            quiet
                            value={field.input}
                            options={inputs}
                            onChange={(input) => set({ input })}
                        />
                    )}
                </div>
            )}
        </>
    );
}

export default function FlowForm({ draft, onChange, screen: index, onScreen }: Props) {
    const set = (change: Partial<FlowDraft>) => onChange({ ...draft, ...change });
    const screen = draft.screens[index];
    const setScreen = (change: Partial<ScreenDraft>) =>
        set({ screens: replaceAt(draft.screens, index, { ...screen, ...change }) });
    const path = `screens.${index}`;

    return (
        <>
            <div className="bd-pair">
                <Text path="name" label="Name" value={draft.name} onChange={(name) => set({ name })} />
                <Select
                    label="Category"
                    value={draft.category}
                    options={FLOW_CATEGORIES.map(([id, label]) => [id, label] as const)}
                    onChange={(category) => set({ category })}
                />
            </div>
            <Text
                path="message"
                label="Message that opens it"
                value={draft.message}
                max={1024}
                rows={2}
                onChange={(message) => set({ message })}
            />
            <Text path="button" label="Button" value={draft.button} max={30} onChange={(button) => set({ button })} />

            <section className="bd-group" aria-label="Screens">
                <h3>Screens</h3>
                <Notice path="screens" />
                <div className="bd-screens">
                    {draft.screens.map((s, i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: screens have no identity besides their position
                        <button key={i} type="button" aria-pressed={i === index} onClick={() => onScreen(i)}>
                            {i + 1}. {s.title || 'Untitled'}
                        </button>
                    ))}
                    {draft.screens.length < MAX_SCREENS && (
                        <button
                            type="button"
                            className="bd-text-button"
                            onClick={() => {
                                const last = draft.screens.length - 1;
                                const before = replaceAt(draft.screens, last, {
                                    ...draft.screens[last],
                                    button: 'Continue',
                                });
                                set({
                                    screens: [
                                        ...before,
                                        {
                                            title: 'New screen',
                                            button: draft.screens[last].button,
                                            fields: [emptyField('input')],
                                        },
                                    ],
                                });
                                onScreen(last + 1);
                            }}
                        >
                            Add a screen
                        </button>
                    )}
                </div>
                <div className="bd-pair">
                    <Text
                        path={`${path}.title`}
                        label="Title"
                        value={screen.title}
                        max={30}
                        onChange={(title) => setScreen({ title })}
                    />
                    <Text
                        path={`${path}.button`}
                        label="Button at the bottom"
                        value={screen.button}
                        max={35}
                        onChange={(button) => setScreen({ button })}
                    />
                </div>
                <Notice path={path} />
                {screen.fields.map((field, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: rows have no identity besides their position
                    <div className="bd-row" key={i}>
                        <div className="bd-row-head">
                            <strong>{FIELD_KINDS[field.kind].label}</strong>
                            <RowTools
                                list={screen.fields}
                                index={i}
                                what={field.label || 'field'}
                                onChange={(fields) => setScreen({ fields })}
                            />
                        </div>
                        <Field
                            field={field}
                            path={`${path}.fields.${i}`}
                            canBeLive={index > 0 && index === draft.screens.length - 1}
                            onChange={(next) => setScreen({ fields: replaceAt(screen.fields, i, next) })}
                        />
                    </div>
                ))}
                <div className="bd-row-foot">
                    {screen.fields.length < MAX_FIELDS && (
                        <Add
                            label="Add to this screen"
                            options={kinds}
                            onAdd={(kind) => setScreen({ fields: [...screen.fields, emptyField(kind)] })}
                        />
                    )}
                    {draft.screens.length > 1 && (
                        <button
                            type="button"
                            className="bd-text-button"
                            onClick={() => {
                                set({ screens: removeAt(draft.screens, index) });
                                onScreen(Math.max(0, index - 1));
                            }}
                        >
                            Remove this screen
                        </button>
                    )}
                </div>
            </section>
        </>
    );
}
