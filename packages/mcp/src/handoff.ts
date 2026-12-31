/**
 * A template as the input of whatsapp_biz_create_template, a tool of Meta's own MCP server.
 * Docs: https://developers.facebook.com/documentation/mcp/whatsapp-business-tools-mcp
 */
import {
    type ButtonDraft,
    isNamed,
    linkHasVariable,
    sampleOf,
    type TemplateDraft,
    variables,
} from '../../../website/src/builder/template.ts';

function buttonInput(button: ButtonDraft) {
    const { type, text, value } = button;
    if (type === 'URL') {
        // Only what replaces {{1}}, unlike the Cloud API, which takes the whole address.
        return { type, text, url: value, ...(linkHasVariable(button) && { url_example: button.sample }) };
    }
    if (type === 'PHONE_NUMBER') return { type, text, phone_number: value };
    if (type === 'COPY_CODE') return { type, example: value };
    if (type === 'FLOW') return { type, text, flow_id: value };
    return { type, text };
}

/** Null for login codes, which that tool does not create. */
export function createTemplateInput(draft: TemplateDraft): Record<string, unknown> | null {
    if (draft.category === 'AUTHENTICATION') return null;
    const { header, body, footer, samples } = draft;
    const named = isNamed(draft);
    const map = (text: string) =>
        Object.fromEntries(variables(text).map((name) => [name, sampleOf(samples, name)] as const));
    const list = (text: string) =>
        variables(text)
            .sort((a, b) => Number(a) - Number(b))
            .map((name) => sampleOf(samples, name));

    const input: Record<string, unknown> = {
        template_name: draft.name,
        language: draft.language,
        category: draft.category,
    };
    if (named) input.parameter_format = 'NAMED';
    if (header.type === 'text') {
        input.header_text = header.text;
        if (variables(header.text).length) {
            if (named) input.header_named_example = map(header.text);
            else input.header_example = list(header.text)[0];
        }
    } else if (header.type !== 'none') {
        input.header_format = header.type.toUpperCase();
    }
    input.body_text = body;
    if (variables(body).length) {
        if (named) input.body_named_example = map(body);
        else input.body_example = list(body);
    }
    if (footer) input.footer_text = footer;
    if (draft.buttons.length) input.buttons = draft.buttons.map(buttonInput);
    return input;
}
