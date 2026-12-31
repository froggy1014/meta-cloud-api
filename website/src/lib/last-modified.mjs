import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const git = (...args) => spawnSync('git', args, { encoding: 'utf-8' }).stdout?.trim() ?? '';

/**
 * A shallow clone gives every old file the date of the oldest commit it has, so dates are only used with the full
 * history. vercel.json fetches it before the build.
 */
export const hasGitHistory = git('rev-parse', '--is-shallow-repository') === 'false';

/** The docs page behind a URL, or undefined when it has none or its dates are not known. */
function source(url) {
    if (!hasGitHistory) return undefined;
    const slug = new URL(url).pathname.replace(/^\/|\/$/g, '');
    const file = `src/content/docs/${slug}.mdx`;
    return slug && existsSync(file) ? file : undefined;
}

/** The last commit date of the docs page behind a URL, as an ISO string, or undefined when it is not known. */
export function lastModified(url) {
    const file = source(url);
    return (file && git('log', '-1', '--format=%cI', '--', file)) || undefined;
}

/** The date the docs page behind a URL was added, in the same form. */
export function firstPublished(url) {
    const file = source(url);
    return (file && git('log', '--diff-filter=A', '--format=%cI', '--', file).split('\n').at(-1)) || undefined;
}
