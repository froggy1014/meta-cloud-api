import { describe, expectTypeOf, it } from 'vitest';
import type {
    ComponentTypesEnum,
    FlowMessageParams,
    LanguagesEnum,
    ListMessageParams,
    MessageTemplateObject,
    TemplateCreateInput,
    TemplateMessageInput,
    TemplateRequestBody,
} from '../types';

// Checked by `pnpm typecheck`: a line that stops failing makes its `@ts-expect-error` an error.
const base = { to: '1234567890', text: 'Hi', button: 'Open' };
const app = { package_name: 'com.example.app', signature_hash: 'K8a/AINcGX7' };

describe('send and create inputs', () => {
    it('accepts templates written with plain strings', () => {
        const _: TemplateMessageInput = {
            name: 'receipt',
            language: 'en_US',
            components: [
                { type: 'header', parameters: [{ type: 'image', image: { link: 'https://example.com/a.png' } }] },
                {
                    type: 'body',
                    parameters: [
                        { type: 'text', parameter_name: 'name', text: 'Ana' },
                        { type: 'currency', currency: { code: 'USD', amount_1000: 1000, fallback_value: '$1' } },
                        { type: 'date_time', date_time: { fallback_value: 'May 1' } },
                    ],
                },
                { type: 'button', sub_type: 'url', index: 0, parameters: [{ type: 'text', text: '4821' }] },
            ],
        };
    });

    it('rejects a button without its position and empty media', () => {
        const _: TemplateMessageInput['components'] = [
            // @ts-expect-error sub_type and index are required
            { type: 'button', parameters: [{ type: 'text', text: '4821' }] },
            // @ts-expect-error media needs an id or a link
            { type: 'header', parameters: [{ type: 'image', image: {} }] },
        ];
    });

    it('keeps the existing read types', () => {
        type Template = MessageTemplateObject<ComponentTypesEnum>;
        expectTypeOf<Template['language']['policy']>().toEqualTypeOf<'deterministic'>();
        expectTypeOf<TemplateRequestBody['language']>().toEqualTypeOf<LanguagesEnum>();
    });

    it('checks Flow and list short forms', () => {
        const _navigate: FlowMessageParams = { ...base, flowId: '1', screen: 'A', data: { seats: 2 } };
        // @ts-expect-error your endpoint supplies the screen in a data exchange
        const _exchange: FlowMessageParams = { ...base, flowId: '1', action: 'data_exchange', screen: 'A' };
        const _list: ListMessageParams = { ...base, sections: [{ rows: [{ id: 'a', title: 'A' }] }] };
    });

    it('checks authentication templates', () => {
        const _copy: TemplateCreateInput = {
            name: 'otp',
            language: 'en_US',
            category: 'AUTHENTICATION',
            components: [
                { type: 'BODY', add_security_recommendation: true },
                { type: 'FOOTER', code_expiration_minutes: 5 },
                { type: 'BUTTONS', buttons: [{ type: 'OTP', otp_type: 'COPY_CODE' }] },
            ],
        };
        const _zeroTap: TemplateCreateInput = {
            name: 'otp',
            language: 'en_US',
            category: 'AUTHENTICATION',
            components: [
                {
                    type: 'BUTTONS',
                    buttons: [
                        { type: 'OTP', otp_type: 'ZERO_TAP', supported_apps: [app], zero_tap_terms_accepted: true },
                    ],
                },
            ],
        };
        const _incomplete: TemplateCreateInput = {
            name: 'otp',
            language: 'en_US',
            category: 'AUTHENTICATION',
            // @ts-expect-error zero-tap needs supported_apps and accepted terms
            components: [{ type: 'BUTTONS', buttons: [{ type: 'OTP', otp_type: 'ZERO_TAP' }] }],
        };
        // @ts-expect-error misspelled category
        const _category: TemplateCreateInput = { name: 'a', language: 'en_US', category: 'MARKETNG' };
    });
});
