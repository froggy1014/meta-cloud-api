/** Expands `language: 'en_US'` to the `{ code: 'en_US' }` object Meta expects. */
export function withLanguageObject<T extends { language: unknown }>(template: T): T {
    return typeof template.language === 'string' ? { ...template, language: { code: template.language } } : template;
}
