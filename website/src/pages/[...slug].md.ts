import { getCollection } from 'astro:content';
import type { APIRoute, GetStaticPaths } from 'astro';
import { toMarkdown } from '../lib/to-markdown';

// Every docs page as plain Markdown, for tools that read text: /api/messages/ is also /api/messages.md.
export const prerender = true;

export const getStaticPaths = (async () => {
    const docs = await getCollection('docs', ({ slug, data }) => slug !== 'index' && !data.draft);
    return docs.map((doc) => ({ params: { slug: doc.slug }, props: { doc } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props, site }) => {
    const { slug, data, body } = props.doc;
    const text = `# ${data.title}\n\n> ${data.description}\n\nSource: ${new URL(`/${slug}/`, site)}\n\n${toMarkdown(body)}\n`;
    return new Response(text, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
