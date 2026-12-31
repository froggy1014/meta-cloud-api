// Docs: https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/

// Endpoints:
// - POST /{PHONE_NUMBER_ID}/messages
// - POST /{PHONE_NUMBER_ID}/messages_encrypted

import { WHATSAPP_MESSAGING_PRODUCT } from '../../config/defaults';
import { BaseAPI } from '../../types/base';
import {
    type ComponentTypesEnum,
    HttpMethodsEnum,
    type InteractiveTypesEnum,
    MessageCategoryEnum,
    MessageTypesEnum,
    WabaConfigEnum,
} from '../../types/enums';
import { withLanguageObject } from '../../utils/templateLanguage';
import { assertPhoneNumber } from '../../utils/validate';
import type * as m from './types';

/**
 * Maps each message type to its appropriate payload type.
 *
 * This conditional type resolves the correct payload interface based on the {@link MessageTypesEnum} value,
 * ensuring type-safe message construction at compile time.
 */
export type MessagePayloadType<T extends MessageTypesEnum> = T extends MessageTypesEnum.Audio
    ? m.AudioMediaObject
    : T extends MessageTypesEnum.Contacts
      ? m.ContactObject[]
      : T extends MessageTypesEnum.Document
        ? m.DocumentMediaObject
        : T extends MessageTypesEnum.Image
          ? m.ImageMediaObject
          : T extends MessageTypesEnum.Interactive
            ? m.InteractiveObject
            : T extends MessageTypesEnum.Location
              ? m.LocationObject
              : T extends MessageTypesEnum.Template
                ? m.MessageTemplateObject<ComponentTypesEnum> | m.TemplateMessageInput
                : T extends MessageTypesEnum.Sticker
                  ? m.StickerMediaObject
                  : T extends MessageTypesEnum.Text
                    ? m.TextObject
                    : T extends MessageTypesEnum.Video
                      ? m.VideoMediaObject
                      : T extends MessageTypesEnum.Reaction
                        ? { message_id: string; emoji: string }
                        : never;

/** Builds the interactive payload behind `buttons`, `list`, `ctaUrl` and `flow`. */
function fromShorthand(
    { text, header, footer, ...params }: Omit<m.ButtonsMessageParams, 'buttons'>,
    type: 'button' | 'list' | 'cta_url' | 'flow',
    action: object,
): m.MessageRequestParams<m.InteractiveObject> {
    const body = {
        type,
        ...(header && { header: typeof header === 'string' ? { type: 'text', text: header } : header }),
        body: { text },
        ...(footer && { footer: { text: footer } }),
        action,
    } as m.InteractiveObject;
    return { ...params, body };
}

/**
 * WhatsApp Messages API client for sending various message types.
 *
 * Provides methods to send text, media, interactive, template, location, contact,
 * reaction, and status messages through the WhatsApp Cloud API.
 *
 * **Endpoint:** `POST /{PHONE_NUMBER_ID}/messages`
 *
 * **Covered operations:**
 * - {@link MessagesApi.text | text} - Send plain text messages
 * - {@link MessagesApi.audio | audio} - Send audio messages
 * - {@link MessagesApi.image | image} - Send image messages
 * - {@link MessagesApi.video | video} - Send video messages
 * - {@link MessagesApi.document | document} - Send document messages
 * - {@link MessagesApi.sticker | sticker} - Send sticker messages
 * - {@link MessagesApi.location | location} - Send location messages
 * - {@link MessagesApi.contacts | contacts} - Send contact card(s)
 * - {@link MessagesApi.template | template} - Send template messages
 * - {@link MessagesApi.interactive | interactive} - Send interactive messages (generic)
 * - {@link MessagesApi.interactiveList | interactiveList} - Send list interactive messages
 * - {@link MessagesApi.interactiveCtaUrl | interactiveCtaUrl} - Send CTA URL interactive messages
 * - {@link MessagesApi.interactiveVoiceCall | interactiveVoiceCall} - Send "Call on WhatsApp" voice call button messages
 * - {@link MessagesApi.interactiveOtp | interactiveOtp} - Send Direct Send authentication OTP button messages (copy code, one-tap autofill, zero-tap)
 * - {@link MessagesApi.interactiveLocationRequest | interactiveLocationRequest} - Send location request messages
 * - {@link MessagesApi.interactiveAddressMessage | interactiveAddressMessage} - Send address message interactive messages
 * - {@link MessagesApi.interactiveReplyButtons | interactiveReplyButtons} - Send reply button interactive messages
 * - {@link MessagesApi.interactiveFlow | interactiveFlow} - Send flow interactive messages
 * - {@link MessagesApi.interactiveCarousel | interactiveCarousel} - Send carousel interactive messages
 * - {@link MessagesApi.buttons | buttons}, {@link MessagesApi.list | list}, {@link MessagesApi.ctaUrl | ctaUrl}, {@link MessagesApi.flow | flow} - Short forms of the interactive messages above
 * - {@link MessagesApi.reaction | reaction} - Send reaction emoji to a message
 * - {@link MessagesApi.status | status} - Mark a message read, optionally with a typing indicator
 * - {@link MessagesApi.markAsRead | markAsRead} - Mark a message as read
 * - {@link MessagesApi.showTypingIndicator | showTypingIndicator} - Show typing indicator
 *
 * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages | WhatsApp Messages API Reference}
 * @see {@link https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/ | WhatsApp Messages Documentation}
 *
 * @example
 * ```ts
 * const client = new WhatsApp({ accessToken: '...', phoneNumberId: '...' });
 *
 * // Send a text message
 * await client.messages.text({ body: 'Hello!', to: '1234567890' });
 *
 * // Send an image
 * await client.messages.image({ body: { link: 'https://example.com/image.jpg' }, to: '1234567890' });
 * ```
 */
export default class MessagesApi extends BaseAPI implements m.MessagesClass {
    private readonly commonMethod = HttpMethodsEnum.Post;
    private readonly commonEndpoint = 'messages';

    /**
     * Builds the request body for WhatsApp API messages.
     *
     * Constructs a properly formatted message payload including the messaging product,
     * recipient type, recipient phone number, message type, and optional reply context.
     *
     * @param type - The type of message to send (e.g., text, image, template)
     * @param payload - The message payload object matching the specified type
     * @param to - The recipient's phone number in international format (e.g., "1234567890"). Optional when `recipient` is set.
     * @param replyMessageId - Optional message ID to reply to, setting the message context
     * @param recipientType - Whether `to` addresses an individual or a group
     * @param directSend - Optional Direct Send options (`category` and `directSendConfig`)
     * @param recipient - Optional business-scoped user ID (BSUID) or parent BSUID. Use instead of, or with, `to`; `to` takes precedence when both are set.
     * @param messagingAccountId - Optional Messaging account to bill and attribute the message to
     * @returns The formatted request body ready to be serialized and sent
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages | Messages API Reference}
     * @see {@link https://developers.facebook.com/documentation/business-messaging/whatsapp/direct-send/ | Direct Send}
     *
     * @example
     * ```ts
     * const body = messagesApi.bodyBuilder(
     *   MessageTypesEnum.Text,
     *   { body: 'Hello!' },
     *   '1234567890',
     * );
     * ```
     */
    bodyBuilder<T extends MessageTypesEnum>(
        type: T,
        payload: MessagePayloadType<T>,
        to: string | undefined,
        replyMessageId?: string,
        recipientType: m.MessageRecipientType = 'individual',
        directSend?: m.DirectSendOptions,
        recipient?: string,
        messagingAccountId?: string,
    ) {
        if (!to && !recipient) throw new Error('Either `to` (phone number) or `recipient` (BSUID) is required.');
        if (to && recipientType === 'individual') assertPhoneNumber(to);
        const body: m.MessageRequestBody<T> = {
            messaging_product: WHATSAPP_MESSAGING_PRODUCT,
            recipient_type: recipientType,
            type,
            [type]:
                type === MessageTypesEnum.Template ? withLanguageObject(payload as m.TemplateMessageInput) : payload,
        };
        if (to) body.to = to;
        if (recipient) body.recipient = recipient;
        if (messagingAccountId) body.messaging_account_id = messagingAccountId;

        if (replyMessageId) body.context = { message_id: replyMessageId };
        if (directSend?.category) body.category = directSend.category;
        if (directSend?.directSendConfig) body.direct_send_config = directSend.directSendConfig;

        return body;
    }

    /**
     * Sends a request to the WhatsApp Cloud API messages endpoint.
     *
     * Internal method that dispatches the serialized JSON body to
     * `POST /{PHONE_NUMBER_ID}/messages`.
     *
     * @param body - The serialized JSON request body to send
     * @returns A promise resolving to the WhatsApp messages API response containing the message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages | Messages API Reference}
     */
    private send<T = m.MessagesResponse>(body: BodyInit | null): Promise<T> {
        return this.sendJson<T>(
            this.commonMethod,
            `${this.config[WabaConfigEnum.PhoneNumberId]}/${this.commonEndpoint}`,
            this.config[WabaConfigEnum.RequestTimeout],
            body,
        );
    }

    private sendEncrypted<T = m.EncryptedMessagesResponse>(body: BodyInit | null): Promise<T> {
        return this.sendJson<T>(
            this.commonMethod,
            `${this.config[WabaConfigEnum.PhoneNumberId]}/messages_encrypted`,
            this.config[WabaConfigEnum.RequestTimeout],
            body,
        );
    }

    /**
     * Sends an audio message via the WhatsApp Cloud API.
     *
     * The audio can be specified by a media ID (previously uploaded) or a public URL link.
     * Supported formats: audio/aac, audio/mp4, audio/mpeg, audio/amr, audio/ogg (with opus codec).
     * Maximum file size: 16 MB.
     *
     * @param params - The audio message parameters
     * @param params.body - Audio media object containing either `id` (media ID) or `link` (URL)
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#audio-object | Audio Object Reference}
     *
     * @example
     * ```ts
     * // Send audio by URL
     * await client.messages.audio({
     *   body: { link: 'https://example.com/audio.mp3' },
     *   to: '1234567890',
     * });
     *
     * // Send audio by media ID
     * await client.messages.audio({
     *   body: { id: 'media_id_123' },
     *   to: '1234567890',
     * });
     * ```
     */
    async audio(params: m.MessageRequestParams<m.AudioMediaObject>): Promise<m.MessagesResponse> {
        const { body, to, recipient, replyMessageId, recipientType, category, directSendConfig, messagingAccountId } =
            params;
        return this.send(
            JSON.stringify(
                this.bodyBuilder(
                    MessageTypesEnum.Audio,
                    body,
                    to,
                    replyMessageId,
                    recipientType,
                    {
                        category,
                        directSendConfig,
                    },
                    recipient,
                    messagingAccountId,
                ),
            ),
        );
    }

    /**
     * Sends one or more contact cards via the WhatsApp Cloud API.
     *
     * Contact messages allow sharing structured contact information including names,
     * phone numbers, email addresses, and more.
     *
     * @param params - The contact message parameters
     * @param params.body - Array of {@link m.ContactObject} containing contact details (name, phones, emails, etc.)
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#contacts-object | Contacts Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.contacts({
     *   body: [{
     *     name: { formatted_name: 'John Doe', first_name: 'John', last_name: 'Doe' },
     *     phones: [{ phone: '+1234567890', type: 'MOBILE' }],
     *   }],
     *   to: '1234567890',
     * });
     * ```
     */
    async contacts(params: m.MessageRequestParams<m.ContactObject[]>): Promise<m.MessagesResponse> {
        const { body, to, recipient, replyMessageId, recipientType, category, directSendConfig, messagingAccountId } =
            params;
        return this.send(
            JSON.stringify(
                this.bodyBuilder(
                    MessageTypesEnum.Contacts,
                    body,
                    to,
                    replyMessageId,
                    recipientType,
                    {
                        category,
                        directSendConfig,
                    },
                    recipient,
                    messagingAccountId,
                ),
            ),
        );
    }

    /**
     * Sends a document message via the WhatsApp Cloud API.
     *
     * Documents can be specified by media ID or public URL. Supports various formats
     * including PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, and more.
     * Maximum file size: 100 MB.
     *
     * @param params - The document message parameters
     * @param params.body - Document media object containing `id` or `link`, and optional `caption` and `filename`
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#document-object | Document Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.document({
     *   body: {
     *     link: 'https://example.com/report.pdf',
     *     caption: 'Monthly Report',
     *     filename: 'report.pdf',
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async document(params: m.MessageRequestParams<m.DocumentMediaObject>): Promise<m.MessagesResponse> {
        const { body, to, recipient, replyMessageId, recipientType, category, directSendConfig, messagingAccountId } =
            params;
        return this.send(
            JSON.stringify(
                this.bodyBuilder(
                    MessageTypesEnum.Document,
                    body,
                    to,
                    replyMessageId,
                    recipientType,
                    {
                        category,
                        directSendConfig,
                    },
                    recipient,
                    messagingAccountId,
                ),
            ),
        );
    }

    /**
     * Sends an image message via the WhatsApp Cloud API.
     *
     * Images can be specified by media ID or public URL.
     * Supported formats: image/jpeg, image/png, and static image/webp (transcoded to
     * JPEG; animated WebP and images over 4,096 px on an edge are rejected). Maximum file size: 5 MB.
     *
     * @param params - The image message parameters
     * @param params.body - Image media object containing `id` or `link`, and optional `caption`
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#image-object | Image Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.image({
     *   body: { link: 'https://example.com/photo.jpg', caption: 'Check this out!' },
     *   to: '1234567890',
     * });
     * ```
     */
    async image(params: m.MessageRequestParams<m.ImageMediaObject>): Promise<m.MessagesResponse> {
        const { body, to, recipient, replyMessageId, recipientType, category, directSendConfig, messagingAccountId } =
            params;
        return this.send(
            JSON.stringify(
                this.bodyBuilder(
                    MessageTypesEnum.Image,
                    body,
                    to,
                    replyMessageId,
                    recipientType,
                    {
                        category,
                        directSendConfig,
                    },
                    recipient,
                    messagingAccountId,
                ),
            ),
        );
    }

    /**
     * Sends an interactive message via the WhatsApp Cloud API.
     *
     * Interactive messages allow rich user interactions such as lists, buttons, CTAs,
     * flows, location requests, address messages, and carousels. For type-specific
     * convenience methods, see {@link MessagesApi.interactiveList}, {@link MessagesApi.interactiveReplyButtons}, etc.
     *
     * @param params - The interactive message parameters
     * @param params.body - Interactive object containing the `type` and type-specific action/body/header/footer
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#interactive-object | Interactive Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.interactive({
     *   body: {
     *     type: 'button',
     *     body: { text: 'Choose an option' },
     *     action: {
     *       buttons: [
     *         { type: 'reply', reply: { id: 'btn1', title: 'Option 1' } },
     *         { type: 'reply', reply: { id: 'btn2', title: 'Option 2' } },
     *       ],
     *     },
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async interactive(params: m.MessageRequestParams<m.InteractiveObject>): Promise<m.MessagesResponse> {
        const { body, to, recipient, replyMessageId, recipientType, category, directSendConfig, messagingAccountId } =
            params;
        return this.send(
            JSON.stringify(
                this.bodyBuilder(
                    MessageTypesEnum.Interactive,
                    body,
                    to,
                    replyMessageId,
                    recipientType,
                    {
                        category,
                        directSendConfig,
                    },
                    recipient,
                    messagingAccountId,
                ),
            ),
        );
    }

    /**
     * Sends a location message via the WhatsApp Cloud API.
     *
     * Shares a geographic location with the recipient, displayed as a map pin.
     *
     * @param params - The location message parameters
     * @param params.body - Location object containing `latitude`, `longitude`, and optional `name` and `address`
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#location-object | Location Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.location({
     *   body: {
     *     latitude: 37.4220936,
     *     longitude: -122.083922,
     *     name: 'Googleplex',
     *     address: '1600 Amphitheatre Parkway, Mountain View, CA',
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async location(params: m.MessageRequestParams<m.LocationObject>): Promise<m.MessagesResponse> {
        const { body, to, recipient, replyMessageId, recipientType, category, directSendConfig, messagingAccountId } =
            params;
        return this.send(
            JSON.stringify(
                this.bodyBuilder(
                    MessageTypesEnum.Location,
                    body,
                    to,
                    replyMessageId,
                    recipientType,
                    {
                        category,
                        directSendConfig,
                    },
                    recipient,
                    messagingAccountId,
                ),
            ),
        );
    }

    /**
     * Sends a sticker message via the WhatsApp Cloud API.
     *
     * Stickers can be specified by media ID or public URL.
     * Supported format: image/webp. Maximum file size: 100 KB (animated), 500 KB (static).
     *
     * @param params - The sticker message parameters
     * @param params.body - Sticker media object containing `id` or `link`
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#sticker-object | Sticker Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.sticker({
     *   body: { link: 'https://example.com/sticker.webp' },
     *   to: '1234567890',
     * });
     * ```
     */
    async sticker(params: m.MessageRequestParams<m.StickerMediaObject>): Promise<m.MessagesResponse> {
        const { body, to, recipient, replyMessageId, recipientType, category, directSendConfig, messagingAccountId } =
            params;
        return this.send(
            JSON.stringify(
                this.bodyBuilder(
                    MessageTypesEnum.Sticker,
                    body,
                    to,
                    replyMessageId,
                    recipientType,
                    {
                        category,
                        directSendConfig,
                    },
                    recipient,
                    messagingAccountId,
                ),
            ),
        );
    }

    /**
     * Sends a template message via the WhatsApp Cloud API.
     *
     * Template messages use pre-approved message templates and can include header,
     * body, and button components with dynamic parameters. Templates must be
     * approved before use.
     *
     * @param params - The template message parameters
     * @param params.body - Template object containing `name`, `language`, and optional `components`
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#template-object | Template Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.template({
     *   body: {
     *     name: 'hello_world',
     *     language: 'en_US',
     *     components: [
     *       { type: 'body', parameters: [{ type: 'text', text: 'John' }] },
     *     ],
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async template(
        params: m.MessageRequestParams<m.MessageTemplateObject<ComponentTypesEnum> | m.TemplateMessageInput>,
    ): Promise<m.MessagesResponse> {
        const { body, to, recipient, replyMessageId, recipientType, category, directSendConfig, messagingAccountId } =
            params;
        return this.send(
            JSON.stringify(
                this.bodyBuilder(
                    MessageTypesEnum.Template,
                    body,
                    to,
                    replyMessageId,
                    recipientType,
                    {
                        category,
                        directSendConfig,
                    },
                    recipient,
                    messagingAccountId,
                ),
            ),
        );
    }

    /**
     * Sends a text message via the WhatsApp Cloud API.
     *
     * Sends a plain text message. The `body` can be a string or a {@link m.TextObject}.
     * URL preview is enabled by default.
     *
     * @param params - The text message parameters
     * @param params.body - Message text as a string, or a {@link m.TextObject} with `body` and optional `preview_url`
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @param params.previewUrl - Whether to show a URL preview (defaults to `true`)
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#text-object | Text Object Reference}
     *
     * @example
     * ```ts
     * // Simple text
     * await client.messages.text({ body: 'Hello, World!', to: '1234567890' });
     *
     * // With URL preview disabled
     * await client.messages.text({
     *   body: { body: 'Visit https://example.com', preview_url: false },
     *   to: '1234567890',
     * });
     * ```
     */
    async text(params: m.TextMessageParams): Promise<m.MessagesResponse> {
        const {
            body,
            to,
            recipient,
            replyMessageId,
            previewUrl,
            recipientType,
            category,
            directSendConfig,
            messagingAccountId,
        } = params;

        // Handle both string and TextObject types
        const textPayload: m.TextObject =
            typeof body === 'string'
                ? { body, preview_url: previewUrl ?? true }
                : { ...body, preview_url: previewUrl ?? body.preview_url ?? true };

        return this.send(
            JSON.stringify(
                this.bodyBuilder(
                    MessageTypesEnum.Text,
                    textPayload,
                    to,
                    replyMessageId,
                    recipientType,
                    {
                        category,
                        directSendConfig,
                    },
                    recipient,
                    messagingAccountId,
                ),
            ),
        );
    }

    /**
     * Sends a video message via the WhatsApp Cloud API.
     *
     * Videos can be specified by media ID or public URL.
     * Supported formats: video/mp4, video/3gp. Maximum file size: 16 MB.
     * Only H.264 video codec and AAC audio codec are supported.
     *
     * @param params - The video message parameters
     * @param params.body - Video media object containing `id` or `link`, and optional `caption`
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#video-object | Video Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.video({
     *   body: { link: 'https://example.com/video.mp4', caption: 'Watch this!' },
     *   to: '1234567890',
     * });
     * ```
     */
    async video(params: m.MessageRequestParams<m.VideoMediaObject>): Promise<m.MessagesResponse> {
        const { body, to, recipient, replyMessageId, recipientType, category, directSendConfig, messagingAccountId } =
            params;
        return this.send(
            JSON.stringify(
                this.bodyBuilder(
                    MessageTypesEnum.Video,
                    body,
                    to,
                    replyMessageId,
                    recipientType,
                    {
                        category,
                        directSendConfig,
                    },
                    recipient,
                    messagingAccountId,
                ),
            ),
        );
    }

    /**
     * Marks a message as read, optionally showing a typing indicator at the same time.
     *
     * The Cloud API only accepts `status: 'read'`; a typing indicator is a read receipt
     * with `typing_indicator` attached.
     *
     * This is the low-level status method. For convenience, use {@link MessagesApi.markAsRead}
     * or {@link MessagesApi.showTypingIndicator} instead.
     *
     * @param params - The status update parameters
     * @param params.status - Always `'read'`
     * @param params.messageId - The ID of the message to update
     * @param params.typingIndicator - Optional typing indicator configuration
     * @returns A promise resolving to the API response
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#status-object | Status Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.status({
     *   status: 'read',
     *   messageId: 'wamid.ABC123',
     * });
     * ```
     */
    async status(params: m.StatusParams): Promise<m.StatusResponse> {
        const body = {
            messaging_product: WHATSAPP_MESSAGING_PRODUCT,
            status: params.status,
            message_id: params.messageId,
            ...(params.typingIndicator && { typing_indicator: params.typingIndicator }),
        };

        return this.send<m.StatusResponse>(JSON.stringify(body));
    }

    /**
     * Marks a message as read, sending a read receipt to the sender.
     *
     * This is a convenience wrapper around {@link MessagesApi.status} that sets the status to `'read'`.
     * When a message is marked as read, all previous messages in the conversation are also marked as read.
     *
     * @param params - The parameters
     * @param params.messageId - The ID of the incoming message to mark as read (the `wamid` value)
     * @returns A promise resolving to the API response
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#status-object | Status Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.markAsRead({ messageId: 'wamid.ABC123' });
     * ```
     */
    async markAsRead(params: { messageId: string }): Promise<m.StatusResponse> {
        return this.status({
            status: 'read',
            messageId: params.messageId,
        });
    }

    /**
     * Shows a typing indicator to the user, indicating that a response is being composed.
     *
     * The typing indicator is displayed for approximately 25 seconds or until a message
     * is sent, whichever comes first. It also marks the message as read: the request is a
     * read receipt (`status: 'read'`) with `typing_indicator` attached.
     *
     * @param params - The parameters
     * @param params.messageId - The ID of the incoming message to associate the typing indicator with
     * @returns A promise resolving to the API response
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/typing-indicators | Typing indicators}
     *
     * @example
     * ```ts
     * await client.messages.showTypingIndicator({ messageId: 'wamid.ABC123' });
     * ```
     */
    async showTypingIndicator(params: { messageId: string }): Promise<m.StatusResponse> {
        const body = {
            messaging_product: WHATSAPP_MESSAGING_PRODUCT,
            status: 'read',
            message_id: params.messageId,
            typing_indicator: { type: 'text' },
        };

        return this.send<m.StatusResponse>(JSON.stringify(body));
    }

    /**
     * Sends a list interactive message via the WhatsApp Cloud API.
     *
     * List messages present up to 10 selectable options in a menu-style list.
     * Each section can have a title and multiple rows with title, description, and ID.
     *
     * @param params - The list interactive message parameters
     * @param params.body - Interactive object with `type: 'list'` and action containing sections
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#list-messages | List Messages Reference}
     *
     * @example
     * ```ts
     * await client.messages.interactiveList({
     *   body: {
     *     type: 'list',
     *     body: { text: 'Choose an option' },
     *     action: {
     *       button: 'View Options',
     *       sections: [{ title: 'Section 1', rows: [{ id: '1', title: 'Option 1' }] }],
     *     },
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async interactiveList(
        params: m.MessageRequestParams<m.InteractiveObject & { type: InteractiveTypesEnum.List | 'list' }>,
    ): Promise<m.MessagesResponse> {
        return this.interactive(params);
    }

    /**
     * Sends a Call-to-Action (CTA) URL button interactive message via the WhatsApp Cloud API.
     *
     * CTA URL messages display a button that opens a URL when tapped.
     *
     * @param params - The CTA URL interactive message parameters
     * @param params.body - Interactive object with `type: 'cta_url'` and action containing the URL and display text
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#interactive-object | Interactive Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.interactiveCtaUrl({
     *   body: {
     *     type: 'cta_url',
     *     body: { text: 'Visit our website' },
     *     action: { name: 'cta_url', parameters: { display_text: 'Open', url: 'https://example.com' } },
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async interactiveCtaUrl(
        params: m.MessageRequestParams<m.InteractiveObject & { type: InteractiveTypesEnum.CtaUrl | 'cta_url' }>,
    ): Promise<m.MessagesResponse> {
        return this.interactive(params);
    }

    /**
     * Sends a "Call on WhatsApp" voice call button message via Direct Send.
     *
     * The button lets the recipient tap to start a WhatsApp voice call to your business
     * phone number. It is a Direct Send interactive type, so the request is always sent
     * with `category: 'utility'`; the button must be sent on its own and cannot be
     * combined with CTA URL or reply buttons, and footers are not supported.
     *
     * Calling must be enabled on the business phone number first
     * (`POST /{PHONE_NUMBER_ID}/settings` with `{ calling: { status: 'ENABLED' } }`) and the
     * app must be subscribed to the `calls` webhook field, otherwise the send fails with
     * error `138000`.
     *
     * @param params - The voice call interactive message parameters
     * @param params.body - Interactive object with `type: 'voice_call'` and a `voice_call` action
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @param params.directSendConfig - Optional Direct Send template attribution config
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/documentation/business-messaging/whatsapp/direct-send/supported-message-types | Direct Send supported message types}
     *
     * @example
     * ```ts
     * await client.messages.interactiveVoiceCall({
     *   body: {
     *     type: 'voice_call',
     *     body: { text: 'Call our support team for help with your order.' },
     *     action: { name: 'voice_call', parameters: { display_text: 'Call Support', ttl_minutes: 1440 } },
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async interactiveVoiceCall(
        params: m.MessageRequestParams<m.InteractiveObject & { type: InteractiveTypesEnum.VoiceCall | 'voice_call' }>,
    ): Promise<m.MessagesResponse> {
        return this.interactive({ ...params, category: params.category ?? MessageCategoryEnum.Utility });
    }

    /**
     * Sends a Direct Send authentication message with a one-time password (OTP)
     * button (copy code, one-tap autofill, or zero-tap), without pre-creating an
     * authentication template.
     *
     * `otp_type: 'one_tap'` and `'zero_tap'` require `supported_apps` (1 to 5 Android
     * apps); `'zero_tap'` also requires `zero_tap_terms_accepted: true`, which must be
     * omitted for the other types (error 131009 otherwise).
     *
     * The request is always sent with `category: 'authentication'`. The interactive
     * object must be `type: 'button'` with exactly one `{ type: 'otp' }` button, and
     * the code must also appear as a standalone value in `body.text`. Authentication
     * messages cannot be sent to a business-scoped user ID. Direct Send for
     * authentication is in beta by request.
     *
     * @param params - The OTP interactive message parameters
     * @param params.body - Interactive object with `type: 'button'` and a single `otp` button
     * @param params.to - Recipient phone number in international format
     * @param params.directSendConfig - Optional Direct Send template attribution config
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/documentation/business-messaging/whatsapp/direct-send/supported-message-types#interactive-authentication-messages | Direct Send interactive authentication messages}
     *
     * @example
     * ```ts
     * await client.messages.interactiveOtp({
     *   body: {
     *     type: 'button',
     *     body: { text: 'Your verification code is 123456.' },
     *     action: {
     *       buttons: [
     *         { type: 'otp', otp: { code: '123456', otp_type: 'copy_code', code_expiration_minutes: 10 } },
     *       ],
     *     },
     *   },
     *   to: '1234567890',
     * });
     *
     * // Zero-tap with one-tap and copy code fallback
     * await client.messages.interactiveOtp({
     *   body: {
     *     type: 'button',
     *     body: { text: 'Your verification code is 123456.' },
     *     action: {
     *       buttons: [
     *         {
     *           type: 'otp',
     *           otp: {
     *             code: '123456',
     *             otp_type: 'zero_tap',
     *             zero_tap_terms_accepted: true,
     *             supported_apps: [{ package_name: 'com.example.app', signature_hash: 'K8a/AINcGX7' }],
     *           },
     *         },
     *       ],
     *     },
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async interactiveOtp(
        params: m.MessageRequestParams<m.InteractiveObject & { type: InteractiveTypesEnum.Button | 'button' }>,
    ): Promise<m.MessagesResponse> {
        return this.interactive({ ...params, category: params.category ?? MessageCategoryEnum.Authentication });
    }

    /**
     * Sends a location request interactive message via the WhatsApp Cloud API.
     *
     * Prompts the recipient to share their current location.
     *
     * @param params - The location request interactive message parameters
     * @param params.body - Interactive object with `type: 'location_request_message'`
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#interactive-object | Interactive Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.interactiveLocationRequest({
     *   body: {
     *     type: 'location_request_message',
     *     body: { text: 'Please share your location' },
     *     action: { name: 'send_location' },
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async interactiveLocationRequest(
        params: m.MessageRequestParams<m.InteractiveObject & { type: InteractiveTypesEnum.LocationRequest }>,
    ): Promise<m.MessagesResponse> {
        return this.interactive(params);
    }

    /**
     * Sends an address message interactive message via the WhatsApp Cloud API.
     *
     * Prompts the recipient to provide or confirm a shipping/delivery address.
     *
     * @param params - The address message interactive message parameters
     * @param params.body - Interactive object with `type: 'address_message'`
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#interactive-object | Interactive Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.interactiveAddressMessage({
     *   body: {
     *     type: 'address_message',
     *     body: { text: 'Please confirm your delivery address' },
     *     action: { name: 'address_message', parameters: { country: 'US' } },
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async interactiveAddressMessage(
        params: m.MessageRequestParams<m.InteractiveObject & { type: InteractiveTypesEnum.AddressMessage }>,
    ): Promise<m.MessagesResponse> {
        return this.interactive(params);
    }

    /**
     * Sends a reply buttons interactive message via the WhatsApp Cloud API.
     *
     * Reply button messages display up to 3 quick-reply buttons. Each button has
     * a unique ID and title (up to 20 characters).
     *
     * @param params - The reply buttons interactive message parameters
     * @param params.body - Interactive object with `type: 'button'` and action containing up to 3 reply buttons
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#reply-button | Reply Button Reference}
     *
     * @example
     * ```ts
     * await client.messages.interactiveReplyButtons({
     *   body: {
     *     type: 'button',
     *     body: { text: 'Do you agree?' },
     *     action: {
     *       buttons: [
     *         { type: 'reply', reply: { id: 'yes', title: 'Yes' } },
     *         { type: 'reply', reply: { id: 'no', title: 'No' } },
     *       ],
     *     },
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async interactiveReplyButtons(
        params: m.MessageRequestParams<m.InteractiveObject & { type: InteractiveTypesEnum.Button | 'button' }>,
    ): Promise<m.MessagesResponse> {
        return this.interactive(params);
    }

    /**
     * Sends a flow interactive message via the WhatsApp Cloud API.
     *
     * Flow messages launch a WhatsApp Flow, which provides structured multi-step interactions
     * (forms, surveys, appointment booking, etc.) within the chat.
     *
     * @param params - The flow interactive message parameters
     * @param params.body - Interactive object with `type: 'flow'` and action containing the flow token and configuration
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#interactive-object | Interactive Object Reference}
     * @see {@link https://developers.facebook.com/docs/whatsapp/flows | WhatsApp Flows Documentation}
     *
     * @example
     * ```ts
     * await client.messages.interactiveFlow({
     *   body: {
     *     type: 'flow',
     *     body: { text: 'Book an appointment' },
     *     action: {
     *       name: 'flow',
     *       parameters: { flow_message_version: '3', flow_id: '123456', flow_cta: 'Book Now' },
     *     },
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async interactiveFlow(
        params: m.MessageRequestParams<m.InteractiveObject & { type: InteractiveTypesEnum.Flow | 'flow' }>,
    ): Promise<m.MessagesResponse> {
        return this.interactive(params);
    }

    /**
     * Sends a carousel interactive message via the WhatsApp Cloud API.
     *
     * Carousel messages display a horizontally scrollable set of cards, each with
     * an image, body text, and up to 2 quick-reply buttons.
     *
     * @param params - The carousel interactive message parameters
     * @param params.body - Interactive object with `type: 'carousel'` and action containing carousel cards
     * @param params.to - Recipient phone number in international format
     * @param params.replyMessageId - Optional message ID to reply to
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#interactive-object | Interactive Object Reference}
     *
     * @example
     * ```ts
     * await client.messages.interactiveCarousel({
     *   body: {
     *     type: 'carousel',
     *     body: { text: 'Browse our products' },
     *     action: {
     *       cards: [
     *         {
     *           header: { type: 'image', image: { link: 'https://example.com/product1.jpg' } },
     *           body: { text: 'Product 1 - $10' },
     *           buttons: [{ type: 'reply', reply: { id: 'buy_1', title: 'Buy' } }],
     *         },
     *       ],
     *     },
     *   },
     *   to: '1234567890',
     * });
     * ```
     */
    async interactiveCarousel(
        params: m.MessageRequestParams<m.InteractiveObject & { type: InteractiveTypesEnum.Carousel }>,
    ): Promise<m.MessagesResponse> {
        return this.interactive(params);
    }

    /**
     * Sends up to 3 reply buttons. Short form of {@link MessagesApi.interactiveReplyButtons}.
     *
     * @example
     * ```ts
     * await client.messages.buttons({
     *   to: '1234567890',
     *   text: 'Keep your table for tonight?',
     *   buttons: [
     *     { id: 'keep', title: 'Keep it' },
     *     { id: 'cancel', title: 'Cancel' },
     *   ],
     * });
     * ```
     */
    async buttons({ buttons, ...params }: m.ButtonsMessageParams): Promise<m.MessagesResponse> {
        return this.interactive(
            fromShorthand(params, 'button', {
                buttons: buttons.map(({ id, title }) => ({ type: 'reply', reply: { id, title } })),
            }),
        );
    }

    /**
     * Sends a list of up to 10 options. Short form of {@link MessagesApi.interactiveList}.
     *
     * @example
     * ```ts
     * await client.messages.list({
     *   to: '1234567890',
     *   text: 'What do you need help with?',
     *   button: 'Choose a topic',
     *   rows: [
     *     { id: 'billing', title: 'Billing' },
     *     { id: 'delivery', title: 'Delivery', description: 'Track or change an order' },
     *   ],
     * });
     * ```
     */
    async list({ button, rows, sections, ...params }: m.ListMessageParams): Promise<m.MessagesResponse> {
        return this.interactive(fromShorthand(params, 'list', { button, sections: sections ?? [{ rows }] }));
    }

    /**
     * Sends a button that opens a web page. Short form of {@link MessagesApi.interactiveCtaUrl}.
     *
     * @example
     * ```ts
     * await client.messages.ctaUrl({
     *   to: '1234567890',
     *   text: 'Your parcel is on its way.',
     *   button: 'Track parcel',
     *   url: 'https://example.com/track/4821',
     * });
     * ```
     */
    async ctaUrl({ button, url, ...params }: m.CtaUrlMessageParams): Promise<m.MessagesResponse> {
        return this.interactive(
            fromShorthand(params, 'cta_url', {
                name: 'cta_url',
                parameters: { display_text: button, url },
            }),
        );
    }

    /**
     * Sends a button that opens a WhatsApp Flow. Short form of {@link MessagesApi.interactiveFlow}.
     *
     * @example
     * ```ts
     * await client.messages.flow({
     *   to: '1234567890',
     *   text: 'Pick a time that suits you.',
     *   button: 'Book a visit',
     *   flowId: '123456',
     *   screen: 'DETAILS',
     * });
     * ```
     */
    async flow({
        button,
        flowId,
        flowName,
        token,
        screen,
        data,
        action,
        mode,
        ...params
    }: m.FlowMessageParams): Promise<m.MessagesResponse> {
        const hasData = data && Object.keys(data).length > 0;
        return this.interactive(
            fromShorthand(params, 'flow', {
                name: 'flow',
                parameters: {
                    flow_message_version: '3',
                    flow_id: flowId,
                    flow_name: flowName,
                    flow_cta: button,
                    flow_token: token,
                    mode,
                    flow_action: action,
                    // Meta rejects an empty `data` object.
                    ...((screen || hasData) && { flow_action_payload: { screen, data: hasData ? data : undefined } }),
                },
            }),
        );
    }

    /**
     * Sends a reaction emoji to an existing message via the WhatsApp Cloud API.
     *
     * Reactions allow users to respond to messages with a single emoji.
     * To remove a reaction, send an empty string as the emoji.
     *
     * @param params - The reaction parameters
     * @param params.messageId - The ID of the message to react to
     * @param params.emoji - The emoji character to react with (e.g., "\uD83D\uDC4D"), or empty string to remove reaction
     * @param params.to - Recipient phone number in international format
     * @returns A promise resolving to the message response with the sent message ID
     *
     * @see {@link https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages#reaction-object | Reaction Object Reference}
     *
     * @example
     * ```ts
     * // Add a reaction
     * await client.messages.reaction({
     *   messageId: 'wamid.ABC123',
     *   emoji: '\uD83D\uDC4D',
     *   to: '1234567890',
     * });
     *
     * // Remove a reaction
     * await client.messages.reaction({
     *   messageId: 'wamid.ABC123',
     *   emoji: '',
     *   to: '1234567890',
     * });
     * ```
     */
    async reaction(params: m.ReactionParams): Promise<m.MessagesResponse> {
        const reactionPayload = {
            message_id: params.messageId,
            emoji: params.emoji,
        };

        return this.send(
            JSON.stringify(
                this.bodyBuilder(
                    MessageTypesEnum.Reaction,
                    reactionPayload,
                    params.to,
                    undefined,
                    params.recipientType,
                    undefined,
                    params.recipient,
                    params.messagingAccountId,
                ),
            ),
        );
    }

    /**
     * Send a message through the encrypted messages endpoint.
     *
     * The encrypted endpoint payload varies by encryption setup, so this method accepts
     * the Graph API payload shape directly while preserving the endpoint and response type.
     */
    async encrypted(params: m.EncryptedMessageRequest): Promise<m.EncryptedMessagesResponse> {
        return this.sendEncrypted(JSON.stringify(params));
    }
}
