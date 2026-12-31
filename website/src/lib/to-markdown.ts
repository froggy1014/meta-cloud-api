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
            const aside = line.match(/^\s*<Aside\b(?:[^>]*\btitle="([^"]+)")?[^>]*>(.*?)(?:<\/Aside>)?$/);
            if (aside) {
                lines.push(`**${aside[1] ?? 'Note'}:** ${aside[2]}`.trimEnd());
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
