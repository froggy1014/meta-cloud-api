/** A message template as the builder edits it, its checks, and the JSON Meta takes. */

export const CATEGORIES = ['UTILITY', 'MARKETING', 'AUTHENTICATION'] as const;
export const HEADERS = ['none', 'text', 'image', 'video', 'document'] as const;
export const BUTTONS = ['QUICK_REPLY', 'URL', 'PHONE_NUMBER', 'COPY_CODE', 'FLOW'] as const;

export const LANGUAGES = [
    ['en_US', 'English (US)'],
    ['af', 'Afrikaans'],
    ['sq', 'Albanian'],
    ['ar', 'Arabic'],
    ['az', 'Azerbaijani'],
    ['bn', 'Bengali'],
    ['bg', 'Bulgarian'],
    ['ca', 'Catalan'],
    ['zh_HK', 'Chinese (Hong Kong)'],
    ['zh_CN', 'Chinese (Simplified)'],
    ['zh_TW', 'Chinese (Taiwan)'],
    ['hr', 'Croatian'],
    ['cs', 'Czech'],
    ['da', 'Danish'],
    ['nl', 'Dutch'],
    ['en', 'English'],
    ['en_GB', 'English (UK)'],
    ['et', 'Estonian'],
    ['fil', 'Filipino'],
    ['fi', 'Finnish'],
    ['fr', 'French'],
    ['ka', 'Georgian'],
    ['de', 'German'],
    ['el', 'Greek'],
    ['gu', 'Gujarati'],
    ['ha', 'Hausa'],
    ['he', 'Hebrew'],
    ['hi', 'Hindi'],
    ['hu', 'Hungarian'],
    ['id', 'Indonesian'],
    ['ga', 'Irish'],
    ['it', 'Italian'],
    ['ja', 'Japanese'],
    ['kn', 'Kannada'],
    ['kk', 'Kazakh'],
    ['rw_RW', 'Kinyarwanda'],
    ['ko', 'Korean'],
    ['ky_KG', 'Kyrgyz'],
    ['lo', 'Lao'],
    ['lv', 'Latvian'],
    ['lt', 'Lithuanian'],
    ['mk', 'Macedonian'],
    ['ms', 'Malay'],
    ['ml', 'Malayalam'],
    ['mr', 'Marathi'],
    ['nb', 'Norwegian'],
    ['fa', 'Persian'],
    ['pl', 'Polish'],
    ['pt_BR', 'Portuguese (Brazil)'],
    ['pt_PT', 'Portuguese (Portugal)'],
    ['pa', 'Punjabi'],
    ['ro', 'Romanian'],
    ['ru', 'Russian'],
    ['sr', 'Serbian'],
    ['sk', 'Slovak'],
    ['sl', 'Slovenian'],
    ['es', 'Spanish'],
    ['es_AR', 'Spanish (Argentina)'],
    ['es_MX', 'Spanish (Mexico)'],
    ['es_ES', 'Spanish (Spain)'],
    ['sw', 'Swahili'],
    ['sv', 'Swedish'],
    ['ta', 'Tamil'],
    ['te', 'Telugu'],
    ['th', 'Thai'],
    ['tr', 'Turkish'],
    ['uk', 'Ukrainian'],
    ['ur', 'Urdu'],
    ['uz', 'Uzbek'],
    ['vi', 'Vietnamese'],
    ['zu', 'Zulu'],
] as const;

export type ButtonType = (typeof BUTTONS)[number];
export type HeaderType = (typeof HEADERS)[number];

export interface ButtonDraft {
    type: ButtonType;
    text: string;
    /** Link, phone number, coupon code or Flow id, depending on the type. */
    value: string;
    /** Example for the variable at the end of a link. */
    sample: string;
}

export interface TemplateDraft {
    name: string;
    category: (typeof CATEGORIES)[number];
    language: string;
    header: { type: HeaderType; text: string };
    body: string;
    footer: string;
    buttons: ButtonDraft[];
    /** Example value of each variable. */
    samples: Record<string, string>;
    /** Authentication templates have no text of their own, only these settings. */
    auth: { warning: boolean; minutes: number; button: string };
}

export interface Problem {
    /** Field the problem belongs to: `body`, `buttons.0.text`, `samples.name`. */
    path: string;
    message: string;
}

export const LIMITS = {
    name: 512,
    header: 60,
    body: 1024,
    footer: 60,
    buttonText: 40,
    flowText: 25,
    coupon: 20,
    link: 2000,
};

export const emptyButton = (type: ButtonType): ButtonDraft => ({
    type,
    text: { QUICK_REPLY: 'Yes', URL: 'Open', PHONE_NUMBER: 'Call us', COPY_CODE: '', FLOW: 'Start' }[type],
    value: { QUICK_REPLY: '', URL: 'https://example.com', PHONE_NUMBER: '+15551234567', COPY_CODE: 'SAVE20', FLOW: '' }[
        type
    ],
    sample: '',
});

/** Variable names in a text, in order of appearance. */
export function variables(text: string): string[] {
    return [...new Set([...text.matchAll(/\{\{([^{}]*)\}\}/g)].map((m) => m[1].trim()))];
}

/** Meta numbers variables (`{{1}}`) or names them (`{{first_name}}`), never both in one template. */
export function isNamed(draft: TemplateDraft): boolean {
    return [draft.body, draft.header.type === 'text' ? draft.header.text : '']
        .flatMap(variables)
        .some((name) => !/^\d+$/.test(name));
}

export const templateVariables = (draft: TemplateDraft): string[] => [
    ...new Set([...(draft.header.type === 'text' ? variables(draft.header.text) : []), ...variables(draft.body)]),
];

export const linkHasVariable = (button: ButtonDraft) => button.type === 'URL' && button.value.includes('{{');

/** The example for a variable, which may be called `constructor`. */
export const sampleOf = (samples: Record<string, string>, name: string) =>
    Object.hasOwn(samples, name) ? samples[name] : '';

/** Fills in the examples, so the preview reads like the message a customer gets. */
export const fill = (text: string, samples: Record<string, string>) =>
    text.replace(/\{\{([^{}]*)\}\}/g, (whole, name: string) => sampleOf(samples, name.trim()) || whole);

export function checkTemplate(draft: TemplateDraft): Problem[] {
    const problems: Problem[] = [];
    const add = (path: string, message: string) => problems.push({ path, message });
    const tooLong = (path: string, text: string, max: number) => {
        if (text.length > max) add(path, `Shorten it to ${max} characters`);
    };

    if (!/^[a-z0-9_]+$/.test(draft.name)) add('name', 'Use lowercase letters, numbers and underscores');
    tooLong('name', draft.name, LIMITS.name);

    if (draft.category === 'AUTHENTICATION') {
        const { minutes } = draft.auth;
        if (minutes && (minutes < 1 || minutes > 90)) add('auth.minutes', 'Pick 1 to 90 minutes');
        tooLong('auth.button', draft.auth.button, LIMITS.flowText);
        return problems;
    }

    const text = draft.body.trim();
    if (!text) add('body', 'Write the message');
    tooLong('body', draft.body, LIMITS.body);
    if (/^\{\{[^{}]*\}\}/.test(text) || /\{\{[^{}]*\}\}$/.test(text))
        add('body', 'Start and end with words, not a variable');

    if (draft.header.type === 'text') {
        if (!draft.header.text.trim()) add('header', 'Write a header, or choose None');
        if (variables(draft.header.text).length > 1) add('header', 'A header takes one variable');
        tooLong('header', draft.header.text, LIMITS.header);
    }
    if (variables(draft.footer).length) add('footer', 'A footer takes no variables');
    tooLong('footer', draft.footer, LIMITS.footer);

    const names = templateVariables(draft);
    if (isNamed(draft)) {
        const wrong = names.find((name) => !/^[a-z_]+$/.test(name));
        if (wrong !== undefined) {
            const where = variables(draft.body).includes(wrong) ? 'body' : 'header';
            add(
                where,
                /^\d+$/.test(wrong)
                    ? 'Number every variable or name every one'
                    : `Rename {{${wrong}}}: lowercase letters and _`,
            );
        }
    } else {
        const inBody = variables(draft.body);
        if (inBody.some((_, i) => !inBody.includes(String(i + 1))))
            add('body', 'Number variables from {{1}} without gaps');
        if (draft.header.type === 'text' && variables(draft.header.text).some((name) => name !== '1'))
            add('header', 'Use {{1}} in the header');
    }
    for (const name of names)
        if (!sampleOf(draft.samples, name).trim()) add(`samples.${name}`, 'Meta reviews templates with an example');

    const count = (type: ButtonType) => draft.buttons.filter((b) => b.type === type).length;
    if (draft.buttons.length > 10) add('buttons', 'A template takes 10 buttons');
    if (count('URL') > 2) add('buttons', 'A template takes 2 link buttons');
    if (count('PHONE_NUMBER') > 1) add('buttons', 'A template takes 1 call button');
    if (count('COPY_CODE') > 1) add('buttons', 'A template takes 1 copy code button');
    const quick = draft.buttons.map((b) => b.type === 'QUICK_REPLY');
    if (quick.filter((value, i) => i > 0 && value !== quick[i - 1]).length > 1) {
        add('buttons', 'Keep the quick replies next to each other');
    }
    draft.buttons.forEach((button, i) => {
        if (button.type !== 'COPY_CODE') {
            if (!button.text.trim()) add(`buttons.${i}.text`, 'Write a label');
            tooLong(`buttons.${i}.text`, button.text, button.type === 'FLOW' ? LIMITS.flowText : LIMITS.buttonText);
        }
        if (button.type === 'URL') {
            if (!/^https?:\/\/[^\s{}]+(\{\{1\}\})?$/.test(button.value))
                add(`buttons.${i}.value`, 'Use a full link. {{1}} can only be at the end');
            tooLong(`buttons.${i}.value`, button.value, LIMITS.link);
            if (linkHasVariable(button) && !button.sample.trim())
                add(`buttons.${i}.sample`, 'Meta reviews links with an example');
            else if (linkHasVariable(button) && !/^(?:[\w.~!$&'()*+,;=:@/?-]|%[\dA-Fa-f]{2})+$/.test(button.sample))
                add(`buttons.${i}.sample`, `Encode it for a link: ${encodeURIComponent(button.sample)}`);
        }
        if (button.type === 'PHONE_NUMBER' && !/^\+?\d{7,20}$/.test(button.value))
            add(`buttons.${i}.value`, 'Use digits with the country code');
        if (button.type === 'COPY_CODE') {
            if (!button.value.trim()) add(`buttons.${i}.value`, 'Write an example code');
            tooLong(`buttons.${i}.value`, button.value, LIMITS.coupon);
        }
        if (button.type === 'FLOW' && !/^\d+$/.test(button.value))
            add(`buttons.${i}.value`, 'Paste the id of a published Flow');
    });
    return problems;
}

/** Stands for the sample file's handle, which Meta returns when it is uploaded. */
const HANDLE = '<HEADER_HANDLE>';

/** Body of `POST /{WABA_ID}/message_templates`. */
export function templateJson(draft: TemplateDraft, handle: unknown = HANDLE) {
    const base = { name: draft.name, language: draft.language, category: draft.category };
    if (draft.category === 'AUTHENTICATION') {
        const { warning, minutes, button } = draft.auth;
        return {
            ...base,
            components: [
                { type: 'BODY', add_security_recommendation: warning },
                ...(minutes ? [{ type: 'FOOTER', code_expiration_minutes: minutes }] : []),
                { type: 'BUTTONS', buttons: [{ type: 'OTP', otp_type: 'COPY_CODE', ...(button && { text: button }) }] },
            ],
        };
    }

    const named = isNamed(draft);
    const examples = (text: string) =>
        variables(text).map((name) => ({ param_name: name, example: sampleOf(draft.samples, name) }));
    // The numbered form lists examples by number, whatever order the text uses them in.
    const numbered = (text: string) =>
        variables(text)
            .sort((a, b) => Number(a) - Number(b))
            .map((name) => sampleOf(draft.samples, name));
    const { header, body, footer } = draft;
    const components: object[] = [];

    if (header.type === 'text') {
        components.push({
            type: 'HEADER',
            format: 'TEXT',
            text: header.text,
            ...(variables(header.text).length && {
                example: named
                    ? { header_text_named_params: examples(header.text) }
                    : { header_text: numbered(header.text) },
            }),
        });
    } else if (header.type !== 'none') {
        components.push({ type: 'HEADER', format: header.type.toUpperCase(), example: { header_handle: [handle] } });
    }
    components.push({
        type: 'BODY',
        text: body,
        ...(variables(body).length && {
            example: named ? { body_text_named_params: examples(body) } : { body_text: [numbered(body)] },
        }),
    });
    if (footer) components.push({ type: 'FOOTER', text: footer });
    if (draft.buttons.length) {
        components.push({
            type: 'BUTTONS',
            buttons: draft.buttons.map((button) => {
                const { type, text, value } = button;
                if (type === 'URL') {
                    return {
                        type,
                        text,
                        url: value,
                        ...(linkHasVariable(button) && { example: [value.replace('{{1}}', button.sample)] }),
                    };
                }
                if (type === 'PHONE_NUMBER') return { type, text, phone_number: value };
                if (type === 'COPY_CODE') return { type, example: value };
                if (type === 'FLOW') return { type, text, flow_id: value };
                return { type, text };
            }),
        });
    }
    return { ...base, ...(named && { parameter_format: 'NAMED' }), components };
}

/** `components` of the message that sends the template, filled with the examples. */
export function sendComponents(draft: TemplateDraft): object[] {
    if (draft.category === 'AUTHENTICATION') {
        return [
            { type: 'body', parameters: [{ type: 'text', text: '482913' }] },
            { type: 'button', sub_type: 'url', index: 0, parameters: [{ type: 'text', text: '482913' }] },
        ];
    }
    const named = isNamed(draft);
    const parameters = (text: string) =>
        (named ? variables(text) : variables(text).sort((a, b) => Number(a) - Number(b))).map((name) => ({
            type: 'text',
            ...(named && { parameter_name: name }),
            text: sampleOf(draft.samples, name),
        }));
    const components: object[] = [];
    const { header, body } = draft;
    if (header.type === 'text') {
        if (variables(header.text).length) components.push({ type: 'header', parameters: parameters(header.text) });
    } else if (header.type !== 'none') {
        const file = { image: 'photo.jpg', video: 'clip.mp4', document: 'invoice.pdf' }[header.type];
        const media = { link: `https://example.com/${file}`, ...(header.type === 'document' && { filename: file }) };
        components.push({ type: 'header', parameters: [{ type: header.type, [header.type]: media }] });
    }
    if (variables(body).length) components.push({ type: 'body', parameters: parameters(body) });
    draft.buttons.forEach((button, index) => {
        if (linkHasVariable(button)) {
            components.push({
                type: 'button',
                sub_type: 'url',
                index,
                parameters: [{ type: 'text', text: button.sample }],
            });
        } else if (button.type === 'COPY_CODE') {
            components.push({
                type: 'button',
                sub_type: 'copy_code',
                index,
                parameters: [{ type: 'coupon_code', coupon_code: button.value }],
            });
        } else if (button.type === 'FLOW') {
            // Meta asks for this component on every Flow button, even with nothing to pass.
            components.push({
                type: 'button',
                sub_type: 'flow',
                index,
                parameters: [{ type: 'action', action: { flow_token: 'unused' } }],
            });
        }
    });
    return components;
}
