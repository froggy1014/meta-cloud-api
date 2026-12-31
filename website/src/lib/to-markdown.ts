/** Removes the MDX parts of a docs page (imports, tabs, asides, steps) and leaves code blocks as they are. */
export function toMarkdown(mdx: string): string {
    let fence = '';
    // Content inside a tab may be indented; undo that so its code blocks stay code blocks.
    let indent: string | undefined;
    const lines: string[] = [];
    for (const raw of mdx.split('\n')) {
        if (indent === '' && raw.trim()) indent = raw.match(/^ */)?.[0] || undefined;
        const line = indent && raw.startsWith(indent) ? raw.slice(indent.length) : raw;
        const mark = line.match(/^\s*(`{3,})/)?.[1];
        if (mark && !fence) {
            fence = mark;
        } else if (mark && mark.length >= fence.length && line.trim() === mark) {
            fence = '';
        } else if (!fence) {
            if (/^import .+ from ['"].+['"];?$/.test(line)) continue;
            const tab = line.match(/^\s*<TabItem\b.*\blabel="([^"]+)"/);
            if (tab) {
                lines.push('', `**${tab[1]}**`, '');
                indent = '';
                continue;
            }
            const aside = line.match(/^\s*<Aside\b([^>]*)>(.*?)(?:<\/Aside>)?$/);
            const directive = line.match(/^\s*:::(note|tip|caution|danger)(?:\[(.*)\])?\s*$/);
            if (aside || directive) {
                const type = directive?.[1] ?? aside?.[1].match(/\btype="([^"]+)"/)?.[1] ?? 'note';
                const title = directive?.[2] ?? aside?.[1].match(/\btitle="([^"]+)"/)?.[1];
                const label = type[0].toUpperCase() + type.slice(1);
                lines.push(`**${title ? `${label}: ${title}` : label}**`, '');
                if (aside?.[2]) lines.push(aside[2]);
                continue;
            }
            if (/^\s*:::\s*$/.test(line)) continue;
            const button = line.match(/^\s*<LinkButton\b.*?\bhref="([^"]+)"[^>]*>(.*?)<\/LinkButton>/);
            if (button) {
                lines.push(`[${button[2].trim()}](${button[1]})`);
                continue;
            }
            if (/^\s*<\/TabItem>/.test(line)) indent = undefined;
            if (/^\s*<\/?(Tabs|TabItem|Aside|Steps)\b[^>]*>\s*$/.test(line)) continue;
        }
        lines.push(line);
    }
    return lines
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}
