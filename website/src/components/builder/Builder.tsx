import * as React from 'react';
import { flowCode, templateCode } from '../../builder/code';
import { checkFlow, type FlowDraft } from '../../builder/flow';
import { fromHash, toHash } from '../../builder/share';
import { flowStarters, templateStarters } from '../../builder/starters';
import { checkTemplate, type TemplateDraft } from '../../builder/template';
import CodePane from './CodePane';
import FlowForm from './FlowForm';
import { Problems } from './fields';
import { FlowPreview, TemplatePreview } from './Preview';
import TemplateForm from './TemplateForm';

const modes = [
    ['template', 'Template'],
    ['flow', 'Flow'],
] as const;
const panes = [
    ['edit', 'Edit'],
    ['preview', 'Preview'],
    ['code', 'Code'],
] as const;

export default function Builder() {
    const [mode, setMode] = React.useState<'template' | 'flow'>('template');
    const [template, setTemplate] = React.useState<TemplateDraft>(templateStarters[0].draft);
    const [flow, setFlow] = React.useState<FlowDraft>(flowStarters[0].draft);
    const [starter, setStarter] = React.useState({ template: templateStarters[0].id, flow: flowStarters[0].id });
    const [screen, setScreen] = React.useState(0);
    const [open, setOpen] = React.useState(true);
    const [event, setEvent] = React.useState<object | null>(null);
    const [pane, setPane] = React.useState<(typeof panes)[number][0]>('edit');
    const [link, setLink] = React.useState('Copy link');
    const [prompt, setPrompt] = React.useState('Copy prompt');
    /** Counts starters and links opened, so the preview starts over with each. */
    const [round, setRound] = React.useState(0);
    const [broken, setBroken] = React.useState(false);
    const edited = React.useRef(false);

    React.useEffect(() => {
        const read = () => {
            const shared = fromHash(location.hash);
            setBroken(shared === 'broken');
            if (!shared || shared === 'broken') return;
            setMode(shared.mode);
            if (shared.mode === 'flow') setFlow(shared.draft);
            else setTemplate(shared.draft);
            setStarter((all) => ({ ...all, [shared.mode]: '' }));
            setScreen(0);
            setEvent(null);
            setRound((n) => n + 1);
            edited.current = true;
        };
        read();
        window.addEventListener('hashchange', read);
        return () => window.removeEventListener('hashchange', read);
    }, []);

    const shared = mode === 'flow' ? ({ mode, draft: flow } as const) : ({ mode, draft: template } as const);
    // biome-ignore lint/correctness/useExhaustiveDependencies: `shared` is new on every render, its parts are not
    React.useEffect(() => {
        if (!edited.current) return;
        const timer = setTimeout(() => history.replaceState(null, '', toHash(shared)), 300);
        return () => clearTimeout(timer);
    }, [mode, flow, template]);

    const problems = React.useMemo(
        () => (mode === 'flow' ? checkFlow(flow) : checkTemplate(template)),
        [mode, flow, template],
    );
    const tabs = React.useMemo(
        () => (mode === 'flow' ? flowCode(flow) : templateCode(template)),
        [mode, flow, template],
    );

    const starters: { id: string; label: string; business: string }[] =
        mode === 'flow' ? flowStarters : templateStarters;
    const business = starters.find(({ id }) => id === starter[mode])?.business ?? 'Your business';

    function start(id: string) {
        if (mode === 'flow') setFlow(flowStarters.find((s) => s.id === id)?.draft ?? flow);
        else setTemplate(templateStarters.find((s) => s.id === id)?.draft ?? template);
        setStarter({ ...starter, [mode]: id });
        setScreen(0);
        setOpen(true);
        setEvent(null);
        setRound(round + 1);
        setBroken(false);
        edited.current = true;
    }

    async function copy(text: string, said: (label: string) => void, [done, blocked, label]: string[]) {
        try {
            await navigator.clipboard.writeText(text);
            said(done);
        } catch {
            said(blocked);
        }
        setTimeout(() => said(label), 2500);
    }

    function share() {
        history.replaceState(null, '', toHash(shared));
        return copy(location.href, setLink, ['Link copied', 'Copy it from the address bar', 'Copy link']);
    }

    function handOver() {
        const url = `${location.origin}${location.pathname}${toHash(shared)}`;
        const text = `Use the whatsapp MCP server to open this ${mode === 'flow' ? 'Flow' : 'template'} draft, fit it to this project, and show me the preview:\n${url}`;
        return copy(text, setPrompt, ['Prompt copied', 'Copying is blocked', 'Copy prompt']);
    }

    return (
        <Problems.Provider value={problems}>
            <div className="bd not-content" data-pane={pane}>
                <div className="bd-bar">
                    <fieldset className="bd-switch" aria-label="What to build">
                        {modes.map(([id, label]) => (
                            <button
                                key={id}
                                type="button"
                                aria-pressed={mode === id}
                                onClick={() => {
                                    setMode(id);
                                    setEvent(null);
                                    edited.current = true;
                                }}
                            >
                                {label}
                            </button>
                        ))}
                    </fieldset>
                    <fieldset className="bd-starters" aria-label="Start from an example">
                        {starters.map(({ id, label }) => (
                            <button
                                key={id}
                                type="button"
                                aria-pressed={starter[mode] === id}
                                onClick={() => start(id)}
                            >
                                {label}
                            </button>
                        ))}
                    </fieldset>
                    <button type="button" className="bd-share" popoverTarget="bd-agent">
                        Ask an agent
                    </button>
                    <button type="button" className="bd-share" onClick={share} aria-live="polite">
                        {link}
                    </button>
                    <div
                        id="bd-agent"
                        popover="auto"
                        className="bd-agent"
                        role="dialog"
                        aria-labelledby="bd-agent-title"
                    >
                        <h3 id="bd-agent-title">Let your agent build it</h3>
                        <p>
                            Claude, ChatGPT and others can write and fix the draft. Installed in Claude Code or Cursor,
                            they also submit it from your account and add the code to your project.{' '}
                            <a href="/getting-started/ai-agents/">Set it up</a> once, then paste this:
                        </p>
                        <button type="button" onClick={handOver} aria-live="polite">
                            {prompt}
                        </button>
                    </div>
                </div>
                {broken && (
                    <p className="bd-broken" role="alert">
                        This link is incomplete or from another version, so an example is shown instead.
                    </p>
                )}
                <fieldset className="bd-panes" aria-label="View">
                    {panes.map(([id, label]) => (
                        <button key={id} type="button" aria-pressed={pane === id} onClick={() => setPane(id)}>
                            {label}
                            {id === 'edit' && problems.length > 0 && (
                                <span className="bd-badge">{problems.length}</span>
                            )}
                        </button>
                    ))}
                </fieldset>
                <div className="bd-work">
                    <form className="bd-form" aria-label={`Edit the ${mode}`} onSubmit={(e) => e.preventDefault()}>
                        {mode === 'flow' ? (
                            <FlowForm
                                draft={flow}
                                screen={screen}
                                onScreen={(index) => {
                                    setScreen(index);
                                    setOpen(true);
                                }}
                                onChange={(next) => {
                                    // The preview shows the part being edited: the chat message or the screen.
                                    if (next.screens !== flow.screens) setOpen(true);
                                    else if (next.message !== flow.message || next.button !== flow.button)
                                        setOpen(false);
                                    setFlow(next);
                                    edited.current = true;
                                }}
                            />
                        ) : (
                            <TemplateForm
                                draft={template}
                                onChange={(next) => {
                                    setTemplate(next);
                                    edited.current = true;
                                }}
                            />
                        )}
                    </form>
                    <div className="bd-preview">
                        {mode === 'flow' ? (
                            <FlowPreview
                                key={`flow-${round}`}
                                draft={flow}
                                business={business}
                                onEvent={setEvent}
                                screen={screen}
                                onScreen={setScreen}
                                open={open}
                                onOpen={setOpen}
                            />
                        ) : (
                            <TemplatePreview
                                key={`template-${round}`}
                                draft={template}
                                business={business}
                                onEvent={setEvent}
                            />
                        )}
                    </div>
                    <CodePane tabs={tabs} event={event} problems={problems.length} />
                </div>
            </div>
        </Problems.Provider>
    );
}
