import { existsSync, readFileSync } from 'node:fs';

/** The languages of the site. English has no prefix in its URLs. */
export const locales = {
    root: { label: 'English', lang: 'en' },
    es: { label: 'Español', lang: 'es' },
    'pt-br': { label: 'Português (Brasil)', lang: 'pt-BR' },
    id: { label: 'Bahasa Indonesia', lang: 'id' },
    hi: { label: 'हिन्दी', lang: 'hi' },
};

/** Splits a URL path into its locale, undefined for English, and the slug of the page in it. */
export function splitPath(pathname) {
    const [first, ...rest] = pathname.replace(/^\/|\/$/g, '').split('/');
    return first !== 'root' && first in locales
        ? { locale: first, slug: rest.join('/') }
        : { locale: undefined, slug: [first, ...rest].join('/') };
}

/** Whether a page exists in a locale. Starlight fills the missing ones with the English text. */
export function isTranslated(locale, slug) {
    if (!locale) return true;
    const file = `src/content/docs/${locale}/${slug || 'index'}.mdx`;
    if (!existsSync(file)) return false;
    // Starlight leaves drafts out of the build.
    const [, frontmatter] = readFileSync(file, 'utf8').split(/^---$/m);
    return !/^draft:\s*true\s*$/m.test(frontmatter);
}

/** The languages a page can be read in, as `hreflang` values. */
export function translatedLangs(slug) {
    return Object.entries(locales)
        .filter(([locale]) => isTranslated(locale === 'root' ? undefined : locale, slug))
        .map(([, { lang }]) => lang);
}
