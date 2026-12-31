import * as React from 'react';
import { type CodeTab, highlight } from '../../builder/code';

export default function CodePane({
    tabs,
    event,
    problems,
}: {
    tabs: CodeTab[];
    event: object | null;
    problems: number;
}) {
    const [chosen, setChosen] = React.useState('send');
    const [copied, setCopied] = React.useState<'yes' | 'blocked' | null>(null);
    const tab = tabs.find(({ id }) => id === chosen) ?? tabs[0];

    /** Requests to the endpoint name an action; webhook messages do not. */
    const receiver = event && 'action' in event ? 'endpoint' : 'receive';
    React.useEffect(() => {
        if (event) setChosen(receiver);
    }, [event, receiver]);

    async function copy() {
        try {
            await navigator.clipboard.writeText(tab.code);
            setCopied('yes');
        } catch {
            setCopied('blocked');
        }
        setTimeout(() => setCopied(null), 2000);
    }

    return (
        <section className="bd-code" aria-label="Code">
            <div className="bd-code-bar">
                {tabs.map(({ id, label }) => (
                    <button key={id} type="button" aria-pressed={id === tab.id} onClick={() => setChosen(id)}>
                        {label}
                    </button>
                ))}
                <button type="button" className="bd-copy" onClick={copy} aria-live="polite">
                    {copied === 'yes' ? 'Copied' : copied === 'blocked' ? 'Copying is blocked' : 'Copy code'}
                </button>
            </div>
            <p className="bd-code-note">
                <b>{tab.file}</b> {tab.note}
            </p>
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area has to be reachable by keyboard */}
            <section className="bd-code-text" tabIndex={0} aria-label={tab.file}>
                <pre>
                    <code>
                        {(tab.lang === 'ts' || tab.code.length < 20000
                            ? highlight(tab.code)
                            : [['', tab.code] as const]
                        ).map(([kind, text], i) =>
                            kind ? (
                                // biome-ignore lint/suspicious/noArrayIndexKey: tokens are positions in the code
                                <span key={i} style={{ color: `var(--code-${kind})` }}>
                                    {text}
                                </span>
                            ) : (
                                text
                            ),
                        )}
                    </code>
                </pre>
            </section>
            {event && tab.id === receiver && (
                <div className="bd-event" role="status">
                    <h3>Your {receiver === 'endpoint' ? 'endpoint' : 'webhook'} just received</h3>
                    <pre>{JSON.stringify(event, null, 2)}</pre>
                </div>
            )}
            <p className="bd-code-foot">
                {problems > 0
                    ? `Meta would reject this draft. Fix ${problems === 1 ? 'the marked field' : `the ${problems} marked fields`} first.`
                    : 'Needs meta-cloud-api 3.17 or later.'}
            </p>
        </section>
    );
}
