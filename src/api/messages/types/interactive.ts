// Docs: https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/

import { type InteractiveTypesEnum, MessageTypesEnum } from '../../../types/enums';
import type { MessageRequestBody, MessageRequestParams } from './common';

// Import media types to avoid circular dependencies
type DocumentMediaObject = {
    id?: string;
    link?: string;
    caption?: string;
    filename?: string;
};

type ImageMediaObject = {
    id?: string;
    link?: string;
    caption?: string;
};

type VideoMediaObject = {
    id?: string;
    link?: string;
    caption?: string;
};

// Interactive Message Types
type ProductObject = {
    product_retailer_id: string;
};

type SimpleTextObject = {
    text: string;
};

export type ListRow = {
    id: string;
    title: string;
    description?: string;
};

type MultiProductSectionObject = {
    product_items: ProductObject[];
    rows?: never;
    title?: string;
};

type ListSectionObject = {
    product_items?: never;
    rows: ListRow[];
    title?: string;
};

type SectionObject = MultiProductSectionObject | ListSectionObject;

type ButtonObject = {
    title: string;
    id: string;
};

type ReplyButtonObject = {
    type: 'reply';
    reply: ButtonObject;
};

/**
 * Android app that can receive the code for one-tap autofill and zero-tap OTP
 * experiences.
 */
export type OtpSupportedApp = {
    /** Android package name. Maximum 224 characters, at least two dot-separated segments. */
    package_name: string;
    /** App signing-key hash: exactly 11 characters of letters, numbers, `+`, `/`, or `=`. */
    signature_hash: string;
};

type OtpButtonBase = {
    /** The OTP: 4 to 10 ASCII alphanumeric characters. Must also appear standalone in `interactive.body.text`. */
    code: string;
    /** Copy code button label. Defaults to "Copy Code"; maximum 25 characters, no variables, line breaks, URLs, or emoji. */
    text?: string;
    /** Code expiration in minutes, 1 to 90. Defaults to 10. */
    code_expiration_minutes?: number;
};

/** Copy code: a button that copies the code to the clipboard. */
export type OtpCopyCodeParams = OtpButtonBase & {
    otp_type: 'copy_code';
};

/**
 * One-tap autofill: on eligible Android devices, tapping the button opens the app
 * and delivers the code. Falls back to a copy code button.
 */
export type OtpOneTapParams = OtpButtonBase & {
    otp_type: 'one_tap';
    /** Autofill button label. Defaults to "Autofill"; maximum 25 characters. */
    autofill_text?: string;
    /** One to five Android apps (unique `package_name`) that can receive the code. */
    supported_apps: OtpSupportedApp[];
};

/**
 * Zero-tap: on eligible Android devices, broadcasts the code to the app without a
 * button tap. Falls back to one-tap autofill, then copy code.
 */
export type OtpZeroTapParams = OtpButtonBase & {
    otp_type: 'zero_tap';
    /**
     * The business's affirmation that its zero-tap use is subject to the WhatsApp
     * Terms for WhatsApp Business Platform and that users expect automatic code
     * retrieval. Must be `true` on every zero-tap request; missing, `false`, or
     * `null` is rejected with error 131009.
     */
    zero_tap_terms_accepted: true;
    /** Autofill button label. Defaults to "Autofill"; maximum 25 characters. */
    autofill_text?: string;
    /** One to five Android apps (unique `package_name`) that can receive the code. */
    supported_apps: OtpSupportedApp[];
};

/**
 * One-time password (OTP) button for a Direct Send authentication message
 * (`category: 'authentication'`, `interactive.type: 'button'`). The message must
 * carry exactly one button, and `code` must also appear as a standalone value in
 * `interactive.body.text`. `otp_type` selects copy code, one-tap autofill, or
 * zero-tap; `zero_tap_terms_accepted` is only allowed (and required) for zero-tap.
 *
 * @see {@link https://developers.facebook.com/documentation/business-messaging/whatsapp/direct-send/supported-message-types#interactive-authentication-messages | Direct Send interactive authentication messages}
 */
export type OtpButtonObject = {
    type: 'otp';
    otp: OtpCopyCodeParams | OtpOneTapParams | OtpZeroTapParams;
};

type ActionObject = {
    button?: string;
    buttons?: (ReplyButtonObject | OtpButtonObject)[];
    catalog_id?: string;
    product_retailer_id?: string;
    sections?: SectionObject[];
};

type HeaderObject = {
    type: 'document' | 'image' | 'text' | 'video';
    document?: DocumentMediaObject;
    image?: ImageMediaObject;
    text?: string;
    sub_text?: string;
    video?: VideoMediaObject;
};

type ButtonInteractiveObject = {
    type: InteractiveTypesEnum.Button | 'button';
    body: SimpleTextObject;
    footer?: SimpleTextObject;
    header?: HeaderObject;
    action: ActionObject;
};

type ListInteractiveObject = {
    type: InteractiveTypesEnum.List | 'list';
    body: SimpleTextObject;
    footer?: SimpleTextObject;
    header?: HeaderObject;
    action: ActionObject;
};

type ProductInteractiveObject = {
    type: InteractiveTypesEnum.Product | 'product';
    body?: SimpleTextObject;
    footer?: SimpleTextObject;
    header?: HeaderObject;
    action: ActionObject;
};

type ProductListInteractiveObject = {
    type: InteractiveTypesEnum.ProductList | 'product_list';
    body: SimpleTextObject;
    footer?: SimpleTextObject;
    header: HeaderObject;
    action: ActionObject;
};

type CatalogMessageParameters = {
    thumbnail_product_retailer_id: string;
};

type CatalogMessageActionObject = {
    name: 'catalog_message';
    parameters?: CatalogMessageParameters;
};

type CatalogMessageInteractiveObject = {
    type: InteractiveTypesEnum.CatalogMessage | 'catalog_message';
    body?: SimpleTextObject;
    footer?: SimpleTextObject;
    header?: HeaderObject;
    action: CatalogMessageActionObject;
};

type CallPermissionRequestActionObject = {
    name: 'call_permission_request';
};

type CallPermissionRequestInteractiveObject = {
    type: InteractiveTypesEnum.CallPermissionRequest | 'call_permission_request';
    body?: SimpleTextObject;
    footer?: SimpleTextObject;
    header?: HeaderObject;
    action: CallPermissionRequestActionObject;
};

type VoiceCallParameters = {
    /** Button label. Maximum 20 characters. Defaults to "Call on WhatsApp" when omitted. */
    display_text?: string;
    /** Active duration in minutes, 1 to 43200 (30 days). Defaults to 10080 (7 days). */
    ttl_minutes?: number;
};

type VoiceCallActionObject = {
    name: 'voice_call';
    parameters?: VoiceCallParameters;
};

/**
 * "Call on WhatsApp" voice call button, a Direct Send interactive type.
 *
 * Send it on its own with a top-level `category: 'utility'`; it cannot be combined
 * with CTA URL or reply buttons, and footers are not allowed. Calling must be
 * enabled on the business phone number first, otherwise the send fails with
 * error `138000`.
 *
 * @see {@link https://developers.facebook.com/documentation/business-messaging/whatsapp/direct-send/supported-message-types | Direct Send supported message types}
 */
type VoiceCallInteractiveObject = {
    type: InteractiveTypesEnum.VoiceCall | 'voice_call';
    body: SimpleTextObject;
    /** Text header only, maximum 60 characters. */
    header?: HeaderObject & { type: 'text' };
    action: VoiceCallActionObject;
};

type CtaUrlParameters = {
    display_text: string;
    url: string;
};

type CtaUrlActionObject = {
    name: 'cta_url';
    parameters: CtaUrlParameters;
};

type CtaUrlInteractiveObject = {
    type: InteractiveTypesEnum.CtaUrl | 'cta_url';
    body?: SimpleTextObject;
    footer?: SimpleTextObject;
    header?: HeaderObject;
    action: CtaUrlActionObject;
};

type LocationRequestActionObject = {
    name: 'send_location';
};

type LocationRequestInteractiveObject = {
    type: InteractiveTypesEnum.LocationRequest | 'location_request_message';
    body: SimpleTextObject;
    footer?: SimpleTextObject;
    header?: HeaderObject;
    action: LocationRequestActionObject;
};

type AddressValues = {
    name?: string;
    phone_number?: string;
    in_pin_code?: string;
    house_number?: string;
    floor_number?: string;
    tower_number?: string;
    building_name?: string;
    address?: string;
    landmark_area?: string;
    city?: string;
    state?: string;
};

type SavedAddress = {
    id: string;
    value: AddressValues;
};

type ValidationErrors = {
    [key in keyof AddressValues]?: string;
};

type AddressMessageParameters = {
    country: string; // ISO country code, e.g., "IN" for India
    values?: AddressValues;
    saved_addresses?: SavedAddress[];
    validation_errors?: ValidationErrors;
};

type AddressMessageActionObject = {
    name: 'address_message';
    parameters: AddressMessageParameters;
};

type AddressMessageInteractiveObject = {
    type: InteractiveTypesEnum.AddressMessage | 'address_message';
    body: SimpleTextObject;
    footer?: SimpleTextObject;
    header?: HeaderObject;
    action: AddressMessageActionObject;
};

type FlowParameters = {
    flow_message_version: string;
    flow_id?: string;
    flow_name?: string;
    flow_cta: string;
    mode?: 'draft' | 'published';
    flow_token?: string;
    flow_action?: 'navigate' | 'data_exchange';
    flow_action_payload?: {
        screen?: string;
        data?: Record<string, string>;
    };
};

type FlowActionObject = {
    name: 'flow';
    parameters: FlowParameters;
};

type FlowInteractiveObject = {
    type: InteractiveTypesEnum.Flow | 'flow';
    body: SimpleTextObject;
    footer?: SimpleTextObject;
    header?: HeaderObject;
    action: FlowActionObject;
};

type CarouselHeaderObject = {
    type: 'image' | 'video';
    image?: ImageMediaObject;
    video?: VideoMediaObject;
};

type CarouselQuickReply = {
    id: string;
    title: string;
};

type CarouselQuickReplyButton = {
    type: 'quick_reply';
    quick_reply: CarouselQuickReply;
};

type CarouselCtaUrlAction = {
    name: 'cta_url';
    parameters: CtaUrlParameters;
};

type CarouselQuickReplyAction = {
    buttons: CarouselQuickReplyButton[];
};

type MediaCarouselCard = {
    card_index: number;
    type: 'cta_url';
    header: CarouselHeaderObject;
    body?: SimpleTextObject;
    action: CarouselCtaUrlAction | CarouselQuickReplyAction;
};

type ProductCarouselAction = {
    product_retailer_id: string;
    catalog_id: string;
};

type ProductCarouselCard = {
    card_index: number;
    type: 'product';
    action: ProductCarouselAction;
};

type CarouselActionObject = {
    cards: Array<MediaCarouselCard | ProductCarouselCard>;
};

type CarouselInteractiveObject = {
    type: InteractiveTypesEnum.Carousel | 'carousel';
    body: SimpleTextObject;
    action: CarouselActionObject;
};

export type InteractiveObject =
    | ButtonInteractiveObject
    | ListInteractiveObject
    | ProductInteractiveObject
    | ProductListInteractiveObject
    | CatalogMessageInteractiveObject
    | CallPermissionRequestInteractiveObject
    | CtaUrlInteractiveObject
    | VoiceCallInteractiveObject
    | CarouselInteractiveObject
    | LocationRequestInteractiveObject
    | AddressMessageInteractiveObject
    | FlowInteractiveObject;

export type InteractiveMessageRequestBody = MessageRequestBody<MessageTypesEnum.Interactive> & {
    [MessageTypesEnum.Interactive]: InteractiveObject;
};

type HeaderMedia = { id: string; link?: never } | { link: string; id?: never };

/** Header of `buttons`, `ctaUrl` and `flow`. */
export type InteractiveHeader =
    | { type: 'text'; text: string }
    | { type: 'image'; image: HeaderMedia }
    | { type: 'video'; video: HeaderMedia }
    | { type: 'document'; document: HeaderMedia & { filename?: string } };

/** Fields shared by the short interactive helpers: `buttons`, `list`, `ctaUrl` and `flow`. */
type InteractiveShorthand = Omit<MessageRequestParams<never>, 'body'> & {
    /** Message text. */
    text: string;
    /** A line of text, or a media header such as `{ type: 'image', image: { link } }`. */
    header?: string | InteractiveHeader;
    footer?: string;
};

export type ButtonsMessageParams = InteractiveShorthand & {
    /** Up to 3. The tapped `id` arrives in the webhook as `interactive.button_reply.id`. */
    buttons: ButtonObject[];
};

export type ListMessageParams = InteractiveShorthand & {
    /** Label of the button that opens the list. */
    button: string;
    /** WhatsApp shows text headers only on lists. */
    header?: string;
} & (
        | { /** Up to 10 rows, without section titles. */ rows: ListRow[]; sections?: never }
        | {
              /** Up to 10 rows in total. Several sections each need a title. */ sections: {
                  title?: string;
                  rows: ListRow[];
              }[];
              rows?: never;
          }
    );

export type CtaUrlMessageParams = InteractiveShorthand & {
    /** Button label. */
    button: string;
    url: string;
};

export type FlowMessageParams = InteractiveShorthand & {
    /** Button label. */
    button: string;
    /** Returned with the customer's answers. */
    token?: string;
    /** `'draft'` sends an unpublished Flow, for testing. */
    mode?: 'draft' | 'published';
} & (
        | {
              /** Opens a screen with the data given here. This is the default. */
              action?: 'navigate';
              /** Screen to open. Defaults to the entry screen. */
              screen?: string;
              /** Data for that screen. */
              data?: Record<string, unknown>;
          }
        | {
              /** Asks your endpoint for the first screen and its data. */
              action: 'data_exchange';
              screen?: never;
              data?: never;
          }
    ) &
    ({ flowId: string; flowName?: never } | { flowName: string; flowId?: never });
