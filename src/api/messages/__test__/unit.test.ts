import { WhatsApp } from '@core/whatsapp';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    ButtonPositionEnum,
    ComponentTypesEnum,
    InteractiveTypesEnum,
    LanguagesEnum,
    MessageCategoryEnum,
    ParametersTypesEnum,
    SubTypeEnum,
} from '../../../types/enums';
import type { ContactObject, InteractiveObject, MessageRequestParams, MessageTemplateObject } from '../types';

describe('Messages API - Unit Tests', () => {
    let whatsApp: WhatsApp;
    let mockRequestSend: any;

    beforeEach(() => {
        whatsApp = new WhatsApp({
            accessToken: process.env.CLOUD_API_ACCESS_TOKEN || 'test_token',
            phoneNumberId: Number(process.env.WA_PHONE_NUMBER_ID) || 123456789,
            businessAcctId: process.env.WA_BUSINESS_ACCOUNT_ID || 'test_business_id',
        });

        mockRequestSend = vi.spyOn(whatsApp.requester, 'getJson');
        mockRequestSend.mockResolvedValue({
            messaging_product: 'whatsapp',
            contacts: [{ input: '1234567890', wa_id: '1234567890' }],
            messages: [{ id: 'msg_test_123' }],
        });
    });

    describe('Message Type Validation', () => {
        it('should send image message with correct schema', async () => {
            const imageParams = {
                to: '1234567890',
                body: {
                    id: 'image_media_123',
                    caption: 'Test image',
                },
            };

            await whatsApp.messages.image(imageParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                type: 'image',
                to: '1234567890',
                image: {
                    id: 'image_media_123',
                    caption: 'Test image',
                },
            });
        });

        it('should send text message to a BSUID without a phone number', async () => {
            await whatsApp.messages.text({ recipient: 'US.13491208655302741918', body: 'Hi' });

            const [, , , body] = mockRequestSend.mock.calls[0];
            const requestBody = JSON.parse(body);
            expect(requestBody.recipient).toBe('US.13491208655302741918');
            expect(requestBody).not.toHaveProperty('to');
        });

        it('should send both to and recipient when both are provided', async () => {
            await whatsApp.messages.text({ to: '1234567890', recipient: 'US.13491208655302741918', body: 'Hi' });

            const [, , , body] = mockRequestSend.mock.calls[0];
            expect(JSON.parse(body)).toMatchObject({ to: '1234567890', recipient: 'US.13491208655302741918' });
        });

        it('should send messaging_account_id from every sender when provided', async () => {
            const base = { to: '1234567890', messagingAccountId: '102290129340398' };
            const m = whatsApp.messages;
            await m.text({ ...base, body: 'Hi' });
            await m.audio({ ...base, body: { id: 'media' } });
            await m.document({ ...base, body: { id: 'media' } });
            await m.image({ ...base, body: { id: 'media' } });
            await m.video({ ...base, body: { id: 'media' } });
            await m.sticker({ ...base, body: { id: 'media' } });
            await m.contacts({ ...base, body: [] });
            await m.location({ ...base, body: { latitude: 1, longitude: 2 } as any });
            await m.template({ ...base, body: { name: 'promo', language: { code: 'en_US' } } as any });
            await m.interactive({ ...base, body: { type: 'button' } as any });
            await m.reaction({ ...base, messageId: 'wamid.1', emoji: '👍' });

            expect(mockRequestSend).toHaveBeenCalledTimes(11);
            for (const call of mockRequestSend.mock.calls) {
                expect(JSON.parse(call[3]).messaging_account_id).toBe('102290129340398');
            }
        });

        it('should omit messaging_account_id when not provided', async () => {
            await whatsApp.messages.text({ to: '1234567890', body: 'Hi' });

            expect(JSON.parse(mockRequestSend.mock.calls[0][3])).not.toHaveProperty('messaging_account_id');
        });

        it('should reject a message with neither to nor recipient', async () => {
            await expect(whatsApp.messages.text({ body: 'Hi' })).rejects.toThrow('recipient');
        });

        it('should send text message with correct schema', async () => {
            const textParams = {
                to: '1234567890',
                body: 'Hello, World!',
            };

            await whatsApp.messages.text(textParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                type: 'text',
                to: '1234567890',
                text: {
                    body: 'Hello, World!',
                },
            });
        });

        it('should send group message with group recipient type', async () => {
            await whatsApp.messages.text({
                to: '120363025000000000@g.us',
                recipientType: 'group',
                body: 'Hello, group!',
            });

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                recipient_type: 'group',
                to: '120363025000000000@g.us',
                type: 'text',
                text: {
                    body: 'Hello, group!',
                },
            });
        });

        it('should send video message with correct schema', async () => {
            const videoParams = {
                to: '1234567890',
                body: {
                    id: 'video_media_123',
                    caption: 'Test video',
                },
            };

            await whatsApp.messages.video(videoParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                type: 'video',
                to: '1234567890',
                video: {
                    id: 'video_media_123',
                    caption: 'Test video',
                },
            });
        });

        it('should send audio message with correct schema', async () => {
            const audioParams = {
                to: '1234567890',
                body: {
                    id: 'audio_media_123',
                },
            };

            await whatsApp.messages.audio(audioParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                type: 'audio',
                to: '1234567890',
                audio: {
                    id: 'audio_media_123',
                },
            });
        });

        it('should send document message with correct schema', async () => {
            const documentParams = {
                to: '1234567890',
                body: {
                    id: 'document_media_123',
                    filename: 'test.pdf',
                    caption: 'Test document',
                },
            };

            await whatsApp.messages.document(documentParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                type: 'document',
                to: '1234567890',
                document: {
                    id: 'document_media_123',
                    filename: 'test.pdf',
                    caption: 'Test document',
                },
            });
        });

        it('should send sticker message with correct schema', async () => {
            const stickerParams = {
                to: '1234567890',
                body: {
                    id: 'sticker_media_123',
                },
            };

            await whatsApp.messages.sticker(stickerParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                type: 'sticker',
                to: '1234567890',
                sticker: {
                    id: 'sticker_media_123',
                },
            });
        });

        it('should send location message with correct schema', async () => {
            const locationParams = {
                to: '1234567890',
                body: {
                    longitude: 126.978,
                    latitude: 37.5665,
                    name: 'Seoul',
                    address: 'Seoul, South Korea',
                },
            };

            await whatsApp.messages.location(locationParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                type: 'location',
                to: '1234567890',
                location: {
                    longitude: 126.978,
                    latitude: 37.5665,
                    name: 'Seoul',
                    address: 'Seoul, South Korea',
                },
            });
        });

        it('should send contacts message with correct schema', async () => {
            const contactsParams: MessageRequestParams<[ContactObject]> = {
                to: '1234567890',
                body: [
                    {
                        name: {
                            formatted_name: 'John Doe',
                            first_name: 'John',
                            last_name: 'Doe',
                        },
                        phones: [
                            {
                                phone: 'PHONE_NUMBER',
                                type: 'WORK',
                            },
                        ],
                    },
                ],
            };

            await whatsApp.messages.contacts(contactsParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                type: 'contacts',
                to: '1234567890',
                contacts: [
                    {
                        name: {
                            formatted_name: 'John Doe',
                            first_name: 'John',
                            last_name: 'Doe',
                        },
                        phones: [
                            {
                                phone: 'PHONE_NUMBER',
                                type: 'WORK',
                            },
                        ],
                    },
                ],
            });
        });

        it('should send interactive button message with correct schema', async () => {
            const interactiveParams: MessageRequestParams<InteractiveObject> = {
                to: '1234567890',
                body: {
                    type: InteractiveTypesEnum.Button,
                    header: {
                        type: 'text',
                        text: 'Header Text',
                    },
                    body: {
                        text: 'Choose an option:',
                    },
                    action: {
                        buttons: [
                            {
                                type: 'reply',
                                reply: {
                                    id: 'btn_1',
                                    title: 'Button 1',
                                },
                            },
                        ],
                    },
                },
            };

            await whatsApp.messages.interactive(interactiveParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                type: 'interactive',
                to: '1234567890',
                interactive: {
                    type: 'button',
                    header: {
                        type: 'text',
                        text: 'Header Text',
                    },
                    body: {
                        text: 'Choose an option:',
                    },
                    action: {
                        buttons: [
                            {
                                type: 'reply',
                                reply: {
                                    id: 'btn_1',
                                    title: 'Button 1',
                                },
                            },
                        ],
                    },
                },
            });
        });

        it('should send interactive carousel message with correct schema', async () => {
            await whatsApp.messages.interactiveCarousel({
                to: '1234567890',
                body: {
                    type: InteractiveTypesEnum.Carousel,
                    body: {
                        text: 'Check these out',
                    },
                    action: {
                        cards: [
                            {
                                card_index: 0,
                                type: 'cta_url' as const,
                                header: {
                                    type: 'image' as const,
                                    image: {
                                        link: 'https://example.com/image-1.png',
                                    },
                                },
                                body: {
                                    text: 'Card 1',
                                },
                                action: {
                                    name: 'cta_url' as const,
                                    parameters: {
                                        display_text: 'Open',
                                        url: 'https://example.com',
                                    },
                                },
                            },
                            {
                                card_index: 1,
                                type: 'cta_url' as const,
                                header: {
                                    type: 'image' as const,
                                    image: {
                                        link: 'https://example.com/image-2.png',
                                    },
                                },
                                action: {
                                    buttons: [
                                        {
                                            type: 'quick_reply',
                                            quick_reply: {
                                                id: 'card_2_reply',
                                                title: 'Select',
                                            },
                                        },
                                    ],
                                },
                            },
                        ],
                    },
                },
            });

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                type: 'interactive',
                to: '1234567890',
                interactive: {
                    type: 'carousel',
                    body: {
                        text: 'Check these out',
                    },
                    action: {
                        cards: [
                            {
                                card_index: 0,
                                type: 'cta_url',
                                header: {
                                    type: 'image',
                                    image: {
                                        link: 'https://example.com/image-1.png',
                                    },
                                },
                                body: {
                                    text: 'Card 1',
                                },
                                action: {
                                    name: 'cta_url',
                                    parameters: {
                                        display_text: 'Open',
                                        url: 'https://example.com',
                                    },
                                },
                            },
                            {
                                card_index: 1,
                                type: 'cta_url',
                                header: {
                                    type: 'image',
                                    image: {
                                        link: 'https://example.com/image-2.png',
                                    },
                                },
                                action: {
                                    buttons: [
                                        {
                                            type: 'quick_reply',
                                            quick_reply: {
                                                id: 'card_2_reply',
                                                title: 'Select',
                                            },
                                        },
                                    ],
                                },
                            },
                        ],
                    },
                },
            });
        });

        it('should send template message with correct schema', async () => {
            const templateParams: MessageRequestParams<MessageTemplateObject<ComponentTypesEnum>> = {
                to: '1234567890',
                body: {
                    name: 'hello_world',
                    language: {
                        policy: 'deterministic' as const,
                        code: LanguagesEnum.English,
                    },
                    components: [],
                },
            };

            await whatsApp.messages.template(templateParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                type: 'template',
                to: '1234567890',
                template: {
                    name: 'hello_world',
                    language: {
                        code: LanguagesEnum.English,
                    },
                },
            });
        });
    });

    describe('Payment request CTA templates (Brazil)', () => {
        it('should send a one-click payment request button with currency and total_amount beside payment_setting', async () => {
            const templateParams: MessageRequestParams<MessageTemplateObject<ComponentTypesEnum>> = {
                to: '5511999999999',
                body: {
                    name: 'payment_request_template',
                    language: { policy: 'deterministic', code: 'pt_BR' },
                    components: [
                        {
                            type: ComponentTypesEnum.Button,
                            sub_type: SubTypeEnum.PaymentRequest,
                            index: ButtonPositionEnum.First,
                            parameters: [
                                {
                                    type: ParametersTypesEnum.Action,
                                    action: {
                                        payment_request: {
                                            currency: 'BRL',
                                            total_amount: { value: 1000, offset: 100 },
                                            payment_setting: {
                                                type: 'offsite_card_pay',
                                                offsite_card_pay: {
                                                    last_four_digits: '4242',
                                                    credential_id: 'cred_abc123',
                                                },
                                            },
                                        },
                                    },
                                },
                            ],
                        },
                        {
                            type: ComponentTypesEnum.Button,
                            sub_type: SubTypeEnum.PaymentRequest,
                            index: ButtonPositionEnum.Second,
                            parameters: [
                                {
                                    type: ParametersTypesEnum.Action,
                                    action: {
                                        payment_request: {
                                            payment_setting: {
                                                type: 'boleto',
                                                boleto: {
                                                    digitable_line: '03399026944140000002628346101018898510000008848',
                                                },
                                            },
                                        },
                                    },
                                },
                            ],
                        },
                    ],
                },
            };

            await whatsApp.messages.template(templateParams);

            const [_, __, ___, body] = mockRequestSend.mock.calls[0];
            const requestBody = JSON.parse(body);

            expect(requestBody.template.components[0]).toEqual({
                type: 'BUTTON',
                sub_type: 'PAYMENT_REQUEST',
                index: ButtonPositionEnum.First,
                parameters: [
                    {
                        type: 'ACTION',
                        action: {
                            payment_request: {
                                currency: 'BRL',
                                total_amount: { value: 1000, offset: 100 },
                                payment_setting: {
                                    type: 'offsite_card_pay',
                                    offsite_card_pay: { last_four_digits: '4242', credential_id: 'cred_abc123' },
                                },
                            },
                        },
                    },
                ],
            });
            expect(requestBody.template.components[1].parameters[0].action.payment_request).toEqual({
                payment_setting: {
                    type: 'boleto',
                    boleto: { digitable_line: '03399026944140000002628346101018898510000008848' },
                },
            });
        });

        // Changelog entry #483
        it('should send a Pix App-Switch payment request with flow_type inside pix_dynamic_code', async () => {
            const templateParams: MessageRequestParams<MessageTemplateObject<ComponentTypesEnum>> = {
                to: '5511999999999',
                body: {
                    name: 'payment_request_template',
                    language: { policy: 'deterministic', code: 'pt_BR' },
                    components: [
                        {
                            type: ComponentTypesEnum.Button,
                            sub_type: SubTypeEnum.PaymentRequest,
                            index: ButtonPositionEnum.First,
                            parameters: [
                                {
                                    type: ParametersTypesEnum.Action,
                                    action: {
                                        payment_request: {
                                            payment_setting: {
                                                type: 'pix_dynamic_code',
                                                pix_dynamic_code: {
                                                    code: '00020101021226700014br.gov.bcb.pix',
                                                    flow_type: 'APPSWITCH',
                                                },
                                            },
                                        },
                                    },
                                },
                            ],
                        },
                    ],
                },
            };

            await whatsApp.messages.template(templateParams);

            const [_, __, ___, body] = mockRequestSend.mock.calls[0];
            const requestBody = JSON.parse(body);

            expect(requestBody.template.components[0].parameters[0].action.payment_request).toEqual({
                payment_setting: {
                    type: 'pix_dynamic_code',
                    pix_dynamic_code: { code: '00020101021226700014br.gov.bcb.pix', flow_type: 'APPSWITCH' },
                },
            });
        });
    });

    describe('Short forms', () => {
        const sent = () => JSON.parse(mockRequestSend.mock.calls[0][3]);

        it('should send reply buttons with a text header and footer', async () => {
            await whatsApp.messages.buttons({
                to: '1234567890',
                text: 'Keep your table?',
                header: 'Tonight, 19:30',
                footer: 'Corner Table',
                replyMessageId: 'wamid.1',
                buttons: [{ id: 'keep', title: 'Keep it' }],
            });

            expect(sent()).toEqual({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: '1234567890',
                context: { message_id: 'wamid.1' },
                type: 'interactive',
                interactive: {
                    type: 'button',
                    header: { type: 'text', text: 'Tonight, 19:30' },
                    body: { text: 'Keep your table?' },
                    footer: { text: 'Corner Table' },
                    action: { buttons: [{ type: 'reply', reply: { id: 'keep', title: 'Keep it' } }] },
                },
            });
        });

        it('should send a media header as given', async () => {
            const header = { type: 'image' as const, image: { link: 'https://example.com/a.jpg' } };
            await whatsApp.messages.buttons({
                to: '1234567890',
                text: 'Hi',
                header,
                buttons: [{ id: 'a', title: 'A' }],
            });

            expect(sent().interactive.header).toEqual(header);
            expect(sent().interactive).not.toHaveProperty('footer');
        });

        it('should send a list from rows or sections', async () => {
            const rows = [{ id: 'billing', title: 'Billing', description: 'Invoices' }];
            await whatsApp.messages.list({ to: '1234567890', text: 'Topic?', button: 'Choose', rows });
            expect(sent().interactive).toEqual({
                type: 'list',
                body: { text: 'Topic?' },
                action: { button: 'Choose', sections: [{ rows }] },
            });

            mockRequestSend.mockClear();
            const sections = [
                { title: 'Money', rows },
                { title: 'Other', rows: [{ id: 'other', title: 'Other' }] },
            ];
            await whatsApp.messages.list({ to: '1234567890', text: 'Topic?', button: 'Choose', sections });
            expect(sent().interactive.action).toEqual({ button: 'Choose', sections });
        });

        it('should send a link button', async () => {
            await whatsApp.messages.ctaUrl({
                to: '1234567890',
                text: 'On its way',
                button: 'Track',
                url: 'https://example.com',
            });

            expect(sent().interactive).toEqual({
                type: 'cta_url',
                body: { text: 'On its way' },
                action: { name: 'cta_url', parameters: { display_text: 'Track', url: 'https://example.com' } },
            });
        });

        it('should send a Flow, with a payload only when a screen or data is set', async () => {
            await whatsApp.messages.flow({
                to: '1234567890',
                text: 'Book',
                button: 'Pick a time',
                flowId: '42',
                data: {},
            });
            expect(sent().interactive.action).toEqual({
                name: 'flow',
                parameters: { flow_message_version: '3', flow_id: '42', flow_cta: 'Pick a time' },
            });

            mockRequestSend.mockClear();
            await whatsApp.messages.flow({
                to: '1234567890',
                text: 'Book',
                button: 'Pick a time',
                flowName: 'booking',
                token: 'order-7',
                screen: 'DETAILS',
                data: { name: 'Ana' },
                action: 'navigate',
                mode: 'draft',
            });
            expect(sent().interactive.action.parameters).toEqual({
                flow_message_version: '3',
                flow_name: 'booking',
                flow_cta: 'Pick a time',
                flow_token: 'order-7',
                flow_action: 'navigate',
                flow_action_payload: { screen: 'DETAILS', data: { name: 'Ana' } },
                mode: 'draft',
            });
        });

        it('should send a template from plain strings, with nested media and zero-based button positions', async () => {
            await whatsApp.messages.template({
                to: '1234567890',
                body: {
                    name: 'winter_offer',
                    language: 'en_US',
                    components: [
                        {
                            type: 'header',
                            parameters: [{ type: 'image', image: { link: 'https://example.com/a.jpg' } }],
                        },
                        { type: 'body', parameters: [{ type: 'text', parameter_name: 'first_name', text: 'Ana' }] },
                        {
                            type: 'button',
                            sub_type: 'copy_code',
                            index: 0,
                            parameters: [{ type: 'coupon_code', coupon_code: 'WINTER25' }],
                        },
                        {
                            type: 'button',
                            sub_type: 'flow',
                            index: 1,
                            parameters: [{ type: 'action', action: { flow_token: 'order-7' } }],
                        },
                    ],
                },
            });

            const { template } = sent();
            expect(template.language).toEqual({ code: 'en_US' });
            expect(template.components[0].parameters[0]).toEqual({
                type: 'image',
                image: { link: 'https://example.com/a.jpg' },
            });
            expect(template.components[2].index).toBe(0);
        });
    });

    describe('Message Status Operations', () => {
        it('should mark message as read with correct schema', async () => {
            const statusParams = {
                status: 'read' as const,
                messageId: 'msg_test_123',
            };

            await whatsApp.messages.status(statusParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            expect(requestBody).toMatchObject({
                messaging_product: 'whatsapp',
                status: 'read',
                message_id: 'msg_test_123',
            });
        });

        it('should show typing indicator with correct schema', async () => {
            const typingParams = {
                messageId: 'msg_test_123',
            };

            await whatsApp.messages.showTypingIndicator(typingParams);

            expect(mockRequestSend).toHaveBeenCalled();
            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            const requestBody = JSON.parse(body);

            // Meta rejects status 'typing' (enum ["read", null]); typing rides on a read receipt.
            expect(requestBody).toEqual({
                messaging_product: 'whatsapp',
                status: 'read',
                message_id: 'msg_test_123',
                typing_indicator: { type: 'text' },
            });
        });
    });

    describe('Direct Send', () => {
        it('should send a utility text message with the category field', async () => {
            await whatsApp.messages.text({
                to: '1234567890',
                body: 'Hi Jane, your order #12345 has been shipped.',
                category: MessageCategoryEnum.Utility,
            });

            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            expect(JSON.parse(body)).toMatchObject({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: '1234567890',
                type: 'text',
                text: { body: 'Hi Jane, your order #12345 has been shipped.' },
                category: 'utility',
            });
        });

        it('should send direct_send_config with a business-named template', async () => {
            await whatsApp.messages.text({
                to: '1234567890',
                body: 'Your order has shipped.',
                category: 'utility',
                directSendConfig: { template_name: 'order_shipment_update' },
            });

            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            expect(JSON.parse(body)).toMatchObject({
                category: 'utility',
                direct_send_config: { template_name: 'order_shipment_update' },
            });
        });

        it('should omit category and direct_send_config when not requested', async () => {
            await whatsApp.messages.text({
                to: '1234567890',
                body: 'Hello, World!',
            });

            const [_, __, ___, body] = mockRequestSend.mock.calls[0];
            const requestBody = JSON.parse(body);

            expect(requestBody).not.toHaveProperty('category');
            expect(requestBody).not.toHaveProperty('direct_send_config');
        });

        it('should send an OTP copy code button message with authentication category by default', async () => {
            await whatsApp.messages.interactiveOtp({
                to: '1234567890',
                body: {
                    type: InteractiveTypesEnum.Button,
                    body: { text: 'Your verification code is 123456.' },
                    action: {
                        buttons: [
                            {
                                type: 'otp',
                                otp: {
                                    code: '123456',
                                    otp_type: 'copy_code',
                                    text: 'Copy Code',
                                    code_expiration_minutes: 10,
                                },
                            },
                        ],
                    },
                },
            });

            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            expect(JSON.parse(body)).toMatchObject({
                to: '1234567890',
                type: 'interactive',
                category: 'authentication',
                interactive: {
                    type: 'button',
                    body: { text: 'Your verification code is 123456.' },
                    action: {
                        buttons: [
                            {
                                type: 'otp',
                                otp: {
                                    code: '123456',
                                    otp_type: 'copy_code',
                                    text: 'Copy Code',
                                    code_expiration_minutes: 10,
                                },
                            },
                        ],
                    },
                },
            });
        });

        it('should send one-tap and zero-tap OTP button messages', async () => {
            const supported_apps = [{ package_name: 'com.example.app', signature_hash: 'K8a/AINcGX7' }];
            await whatsApp.messages.interactiveOtp({
                to: '1234567890',
                body: {
                    type: InteractiveTypesEnum.Button,
                    body: { text: 'Your verification code is 123456.' },
                    action: {
                        buttons: [
                            {
                                type: 'otp',
                                otp: {
                                    code: '123456',
                                    otp_type: 'one_tap',
                                    autofill_text: 'Autofill',
                                    supported_apps,
                                },
                            },
                        ],
                    },
                },
            });
            await whatsApp.messages.interactiveOtp({
                to: '1234567890',
                body: {
                    type: InteractiveTypesEnum.Button,
                    body: { text: 'Your verification code is 123456.' },
                    action: {
                        buttons: [
                            {
                                type: 'otp',
                                otp: {
                                    code: '123456',
                                    otp_type: 'zero_tap',
                                    zero_tap_terms_accepted: true,
                                    supported_apps,
                                },
                            },
                        ],
                    },
                },
            });

            const [oneTap, zeroTap] = mockRequestSend.mock.calls.map((call: unknown[]) =>
                JSON.parse(call[3] as string),
            );

            expect(oneTap).toMatchObject({
                category: 'authentication',
                interactive: {
                    action: {
                        buttons: [
                            {
                                type: 'otp',
                                otp: { code: '123456', otp_type: 'one_tap', autofill_text: 'Autofill', supported_apps },
                            },
                        ],
                    },
                },
            });
            expect(oneTap.interactive.action.buttons[0].otp).not.toHaveProperty('zero_tap_terms_accepted');
            expect(zeroTap).toMatchObject({
                category: 'authentication',
                interactive: {
                    action: {
                        buttons: [
                            {
                                type: 'otp',
                                otp: {
                                    code: '123456',
                                    otp_type: 'zero_tap',
                                    zero_tap_terms_accepted: true,
                                    supported_apps,
                                },
                            },
                        ],
                    },
                },
            });
        });

        it('should send a voice call button message with utility category by default', async () => {
            await whatsApp.messages.interactiveVoiceCall({
                to: '1234567890',
                body: {
                    type: InteractiveTypesEnum.VoiceCall,
                    body: { text: 'Call our support team for help with your order.' },
                    action: {
                        name: 'voice_call',
                        parameters: { display_text: 'Call Support', ttl_minutes: 1440 },
                    },
                },
            });

            const [_, __, ___, body] = mockRequestSend.mock.calls[0];

            expect(JSON.parse(body)).toMatchObject({
                to: '1234567890',
                type: 'interactive',
                category: 'utility',
                interactive: {
                    type: 'voice_call',
                    body: { text: 'Call our support team for help with your order.' },
                    action: {
                        name: 'voice_call',
                        parameters: { display_text: 'Call Support', ttl_minutes: 1440 },
                    },
                },
            });
        });
    });

    describe('Encrypted Messages', () => {
        it('should send encrypted payload to messages_encrypted endpoint', async () => {
            await whatsApp.messages.encrypted({
                messaging_product: 'whatsapp',
                encrypted_contents: 'eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkExMjhDQkMtSFMyNTYifQ...',
            });

            const [method, endpoint, _, body] = mockRequestSend.mock.calls[0];
            expect(method).toBe('POST');
            expect(endpoint).toBe(`${whatsApp.requester.phoneNumberId}/messages_encrypted`);
            expect(JSON.parse(body)).toEqual({
                messaging_product: 'whatsapp',
                encrypted_contents: 'eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkExMjhDQkMtSFMyNTYifQ...',
            });
        });
    });
});
