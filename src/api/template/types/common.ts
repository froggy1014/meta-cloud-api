// Docs: https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/

import type { CategoryEnum, LanguagesEnum, TemplateStatusEnum } from '../../../types/enums';
import type { GeneralRequestBody, ResponsePagination, ResponseSuccess } from '../../../types/request';

export type TemplateFormat = 'TEXT' | 'IMAGE' | 'VIDEO' | 'GIF' | 'DOCUMENT' | 'LOCATION' | 'PRODUCT';

export type PhoneNumberButton = {
    type: 'PHONE_NUMBER';
    text: string; // max 40 chars
    phone_number: string; // max 20 chars
};

export type URLButton = {
    type: 'URL';
    text: string; // max 40 chars
    url: string; // max 2000 chars
    example?: string[]; // Required if url contains variable
};

export type QuickReplyButton = {
    type: 'QUICK_REPLY';
    text: string; // max 40 chars
};

export type CopyCodeButton = {
    type: 'COPY_CODE';
    example: string; // max 20 chars
};

export type FlowButton = {
    type: 'FLOW';
    text: string; // max 25 chars
    flow_id?: string;
    flow_name?: string;
    flow_json?: string;
    flow_action?: 'navigate' | 'data_exchange';
    navigate_screen?: string;
};

export type MPMButton = {
    type: 'MPM';
    action?: {
        thumbnail_product_retailer_id: string;
        sections: Array<{
            title?: string;
            product_items: Array<{
                product_retailer_id: string;
            }>;
        }>;
    };
};

export type OTPButton = {
    type: 'OTP';
};

/** Android app that can receive the code. */
export type AuthenticationSupportedApp = {
    package_name: string;
    signature_hash: string;
};

/** Button of an authentication template: copy code, one-tap autofill or zero-tap. */
export type AuthenticationTemplateButton = {
    type: 'OTP';
    /** Copy code button label. Meta translates its default to the template language. */
    text?: string;
} & (
    | { otp_type: 'COPY_CODE' }
    | { otp_type: 'ONE_TAP'; autofill_text?: string; supported_apps: AuthenticationSupportedApp[] }
    | {
          otp_type: 'ZERO_TAP';
          autofill_text?: string;
          supported_apps: AuthenticationSupportedApp[];
          /** Confirms that you accept Meta's zero-tap terms. */
          zero_tap_terms_accepted: true;
      }
);

/** Starts a WhatsApp call to the business. Needs calling enabled on the phone number. */
export type VoiceCallButton = {
    type: 'VOICE_CALL';
    text: string; // max 40 chars
};

export type SPMButton = {
    type: 'SPM';
    action?: {
        product_retailer_id: string;
    };
};

export type CatalogButton = {
    type: 'CATALOG';
    action?: {
        thumbnail_product_retailer_id: string;
    };
};

/**
 * Payment request CTA button setting at template creation (Brazil).
 * One-click payment (`offsite_card_pay`) has no sample value: set only `type`.
 * Docs: https://developers.facebook.com/documentation/business-messaging/whatsapp/payments/payments-br/payment-request-cta/
 */
export type PaymentRequestButtonSetting =
    | { type: 'pix_dynamic_code'; pix_dynamic_code: { code: string } }
    | { type: 'boleto'; boleto: { digitable_line: string } }
    | { type: 'payment_link'; payment_link: { uri: string } }
    | { type: 'offsite_card_pay' };

export type PaymentRequestButton = {
    type: 'PAYMENT_REQUEST';
    /** Must be `Copy Pix code`, `Copy Boleto code`, `Open payment link`, or `Review payment` (one-click). */
    text: string;
    payment_setting: PaymentRequestButtonSetting;
};

export type TemplateButton =
    | PaymentRequestButton
    | PhoneNumberButton
    | URLButton
    | QuickReplyButton
    | CopyCodeButton
    | FlowButton
    | MPMButton
    | OTPButton
    | VoiceCallButton
    | SPMButton
    | CatalogButton;

export type TemplateHeaderExample = {
    header_text?: string[];
    header_text_named_params?: Array<{
        param_name: string;
        example: string;
    }>;
    header_handle?: string[];
};

export type TemplateHeader = {
    type: 'HEADER';
    format: TemplateFormat;
    text?: string; // max 60 chars
    example?: TemplateHeaderExample;
};

export type TemplateBody = {
    type: 'BODY';
    text: string; // max 1024 chars
    example?: {
        body_text?: Array<Array<string>>; // For positional parameters
        body_text_named_params?: Array<{
            param_name: string; // lowercase letters and underscores only
            example: string;
        }>; // For named parameters
    };
};

export type TemplateFooter = {
    type: 'FOOTER';
    text: string; // max 60 chars
};

export type TemplateButtons = {
    type: 'BUTTONS';
    buttons: TemplateButton[];
};

export type TemplateLimitedTimeOffer = {
    type: 'LIMITED_TIME_OFFER';
    limited_time_offer: {
        expiration_time_ms: number;
    };
};

export type TemplateCarousel = {
    type: 'CAROUSEL';
    cards: Array<{
        card_index: number;
        components: ComponentTypes[];
    }>;
};

// Reusable carousel card types
export type CarouselCard = {
    card_index: number;
    components: ComponentTypes[];
};

export type MediaCarouselCard = {
    card_index: number;
    components: (TemplateHeader | TemplateBody | TemplateButtons)[];
};

export type ProductCarouselCard = {
    card_index: number;
    components: TemplateHeader[];
};

export type ComponentTypes =
    | TemplateHeader
    | TemplateBody
    | TemplateFooter
    | TemplateButtons
    | TemplateLimitedTimeOffer
    | TemplateCarousel;

/**
 * Max price ("bid") configuration for a marketing template.
 *
 * Max price is set per template, and templates carrying it must be sent through
 * the Marketing Messages API (`POST /{PHONE_NUMBER_ID}/marketing_messages`).
 * Sending one through the Cloud API `/messages` endpoint fails with error
 * `131061`; sending one to a BSUID recipient fails with error `131062`.
 * Omitting `optimization_spec` leaves the template on standard rate card pricing.
 *
 * As of August 31, 2026, eligible templates can be switched between rate card
 * pricing and max price without creating a new template — send
 * `optimization_spec` to `POST /{TEMPLATE_ID}` ({@link TemplateClass.updateTemplate}).
 *
 * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing
 */
export type TemplateOptimizationSpec = {
    /** Bid strategy. Only `LOWEST_COST_WITH_BID_CAP` is currently accepted. */
    bid_strategy: 'LOWEST_COST_WITH_BID_CAP';
    /**
     * Maximum price per 1,000 message deliveries, in the smallest unit of the
     * WABA's currency. Multiply the desired per-delivery price by 1,000 after
     * converting it to the smallest unit.
     */
    bid_amount: number;
    /**
     * Per-country bid multipliers keyed by ISO 3166-1 alpha-2 country code
     * (for example `{ IN: 1.2, MX: 0.8 }`). Meta multiplies `bid_amount` by the
     * recipient country's value; unlisted countries use `1.0`. Each multiplier
     * must be greater than 0 and at most 10. Up to 240 entries per template
     * (raised from 50 on October 19, 2026).
     */
    bid_country_multiplier_overrides?: Record<string, number>;
};

/**
 * @deprecated Meta deprecated `bid_spec` on template create/update on
 * July 31, 2026. Use {@link TemplateOptimizationSpec} with `optimization_spec`.
 */
export type TemplateBidSpec = {
    /** Maximum price per 1,000 message deliveries, in the WABA currency's smallest unit. */
    bid_amount: number;
};

/** Body of an authentication template. Meta writes the text, so there is none to set. */
export type AuthenticationTemplateBody = {
    type: 'BODY';
    /** Adds "For your security, do not share this code." */
    add_security_recommendation?: boolean;
};

/** Footer of an authentication template: "This code expires in <N> minutes." */
export type AuthenticationTemplateFooter = {
    type: 'FOOTER';
    code_expiration_minutes: number; // 1 to 90
};

type TemplateFields = {
    name: string;
    /** `NAMED` for variables such as `{{first_name}}`. Meta defaults to `POSITIONAL` (`{{1}}`). */
    parameter_format?: 'NAMED' | 'POSITIONAL';
    components?: ComponentTypes[];
    /** Max price configuration. Marketing templates only, MM API sends only. */
    optimization_spec?: TemplateOptimizationSpec;
    /**
     * @deprecated Deprecated by Meta on July 31, 2026. Use `optimization_spec`.
     */
    bid_spec?: TemplateBidSpec;
};

export type TemplateRequestBody = GeneralRequestBody &
    TemplateFields & {
        language: LanguagesEnum;
        category?: CategoryEnum;
    };

/** An authentication template. Meta writes the text, so its components only carry settings. */
export type AuthenticationTemplateRequest = {
    name: string;
    language: LanguagesEnum | (string & {});
    category: CategoryEnum.Authentication | `${CategoryEnum.Authentication}`;
    components: (
        | AuthenticationTemplateBody
        | AuthenticationTemplateFooter
        | { type: 'BUTTONS'; buttons: AuthenticationTemplateButton[] }
    )[];
};

/** Template to create, with plain strings where {@link TemplateRequestBody} has enum members. */
export type TemplateCreateInput =
    | TemplateRequestBody
    | AuthenticationTemplateRequest
    | (TemplateFields & {
          language: LanguagesEnum | (string & {});
          category?: Exclude<`${CategoryEnum}`, `${CategoryEnum.Authentication}`>;
      });

/**
 * Request for duplicating an approved marketing template at a different max price.
 * Components, category, and language are cloned from the source and cannot be overridden.
 *
 * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing/duplicate-templates
 */
export type TemplateDuplicateRequest = {
    /** ID of the source template. Must be an `APPROVED` marketing template on the same WABA. */
    source_template_id: string;
    /** Name of the duplicate. Must be unique within the WABA. */
    name: string;
    /** Max price for the duplicate. */
    optimization_spec: TemplateOptimizationSpec;
};

export type TemplateDuplicateResponse = {
    id: string;
    /** `APPROVED` right away: the duplicate is not reviewed again. */
    status: string;
    category: CategoryEnum;
    /** Template the duplicate was cloned from. */
    source_template_id?: string;
};

export type TemplateResponse = {
    id: string;
    status: string;
    language: LanguagesEnum;
    category: CategoryEnum;
    name: string;
    components: ComponentTypes[];
    /** Max price configuration, returned for templates created with one. */
    optimization_spec?: TemplateOptimizationSpec;
    /** Source template ID, present on templates created via duplication. */
    source_template_id?: string;
};

export type TemplateGetParams = {
    limit?: number;
    name?: string;
    language?: LanguagesEnum;
    category?: CategoryEnum;
    status?: TemplateStatusEnum;
    /** Cursor from `paging.cursors.after`: returns the next page. */
    after?: string;
    /** Cursor from `paging.cursors.before`: returns the previous page. */
    before?: string;
};

export type TemplateDeleteParams = {
    hsm_id?: string;
    name: string;
};

export declare class TemplateClass {
    getTemplate(templateId: string): Promise<TemplateResponse>;
    updateTemplate(templateId: string, template: Partial<TemplateRequestBody>): Promise<ResponseSuccess>;
    getTemplates(params?: TemplateGetParams): Promise<ResponsePagination<TemplateResponse>>;
    createTemplate(template: TemplateCreateInput): Promise<TemplateResponse>;
    duplicateTemplate(params: TemplateDuplicateRequest): Promise<TemplateDuplicateResponse>;
    deleteTemplate(params: TemplateDeleteParams): Promise<ResponseSuccess>;
}
