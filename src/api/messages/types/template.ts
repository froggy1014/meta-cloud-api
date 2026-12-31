// Docs: https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/

import type {
    ButtonPositionEnum,
    ComponentTypesEnum,
    CurrencyCodesEnum,
    LanguagesEnum,
    MessageTypesEnum,
    ParametersTypesEnum,
    SubTypeEnum,
} from '../../../types/enums';
import type { MessageRequestBody } from './common';

// Template Message Types
type LanguageObject = {
    policy: 'deterministic';
    code: LanguagesEnum | (string & {});
};

type ParametersObject<T extends ParametersTypesEnum> = {
    type: T;
};

type TextParametersObject = ParametersObject<ParametersTypesEnum.Text> & {
    text: string;
    /** Name of the variable, for templates created with `parameter_format: 'NAMED'`. */
    parameter_name?: string;
};
type CouponCodeParametersObject = ParametersObject<ParametersTypesEnum.CouponCode> & {
    coupon_code: string;
};

type CurrencyObject = {
    fallback_value: string;
    code: CurrencyCodesEnum;
    amount_1000: number;
};

type CurrencyParametersObject = ParametersObject<ParametersTypesEnum.Currency> & {
    currency: CurrencyObject;
};

type DateTimeObject = {
    fallback_value: string;
};

type DateTimeParametersObject = ParametersObject<ParametersTypesEnum.DateTime> & {
    date_time: DateTimeObject;
};

// Import media types to avoid circular dependencies
type MediaSource = { id: string; link?: never } | { link: string; id?: never };

type DocumentMediaObject = MediaSource & {
    caption?: string;
    filename?: string;
};

type ImageMediaObject = MediaSource & {
    caption?: string;
};

type VideoMediaObject = MediaSource & {
    caption?: string;
};

type DocumentParametersObject = ParametersObject<ParametersTypesEnum.Document> & {
    document: DocumentMediaObject;
};

type ImageParametersObject = ParametersObject<ParametersTypesEnum.Image> & {
    image: ImageMediaObject;
};

type VideoParametersObject = ParametersObject<ParametersTypesEnum.Video> & {
    video: VideoMediaObject;
};

type LocationParametersObject = ParametersObject<ParametersTypesEnum.Location> & {
    location: {
        latitude: number | string;
        longitude: number | string;
        name?: string;
        address?: string;
    };
};

type ComponentObject<T extends ComponentTypesEnum> = {
    type: T;
    parameters: (
        | CurrencyParametersObject
        | DateTimeParametersObject
        | DocumentParametersObject
        | ImageParametersObject
        | TextParametersObject
        | VideoParametersObject
        | LocationParametersObject
        | CouponCodeParametersObject
    )[];
};

/**
 * Payment request CTA amount (Brazil). `value` is the amount multiplied by `offset`
 * (12.34 BRL is `{ value: 1234, offset: 100 }`); `offset` must be 100 for BRL.
 */
export type PaymentRequestAmount = {
    value: number;
    offset: number;
};

export type PaymentRequestSetting =
    | {
          type: 'pix_dynamic_code';
          pix_dynamic_code: {
              code: string;
              /**
               * Pix payment experience. `APPSWITCH` is "Pix with redirect" (Meta's name
               * since October 16, 2026; formerly App-Switch): the buyer picks their bank
               * inside WhatsApp and authorizes the payment in the bank app (requires
               * onboarding by Meta). `COPYPASTE` or omitted keeps the copy and paste
               * experience.
               */
              flow_type?: 'APPSWITCH' | 'COPYPASTE';
          };
      }
    | { type: 'boleto'; boleto: { digitable_line: string } }
    | { type: 'payment_link'; payment_link: { uri: string } }
    | {
          type: 'offsite_card_pay';
          offsite_card_pay: {
              /** Last four card digits shown to the user for confirmation. */
              last_four_digits: string;
              /** Echoed in the payment confirmation webhook when provided. */
              credential_id?: string;
          };
      };

/**
 * `payment_request` object sent in a payment request CTA button component.
 * `currency` and `total_amount` are siblings of `payment_setting`: required for one-click
 * payment (`offsite_card_pay`), optional for Pix (amount shown to the user), and not used
 * for Boleto or Payment Link.
 * Docs: https://developers.facebook.com/documentation/business-messaging/whatsapp/payments/payments-br/payment-request-cta/
 */
export type PaymentRequestObject =
    | {
          payment_setting: Extract<PaymentRequestSetting, { type: 'offsite_card_pay' }>;
          currency: 'BRL';
          total_amount: PaymentRequestAmount;
      }
    | {
          payment_setting: Extract<PaymentRequestSetting, { type: 'pix_dynamic_code' }>;
          currency?: 'BRL';
          total_amount?: PaymentRequestAmount;
      }
    | {
          payment_setting: Extract<PaymentRequestSetting, { type: 'boleto' | 'payment_link' }>;
      };

export type PaymentRequestActionParametersObject = ParametersObject<ParametersTypesEnum.Action> & {
    action: {
        payment_request: PaymentRequestObject;
    };
};

/** Send-time parameter of a `FLOW` template button. */
export type FlowActionParametersObject = ParametersObject<ParametersTypesEnum.Action> & {
    action: {
        /** Returned with the customer's answers. Defaults to `'unused'`. */
        flow_token?: string;
        /** Data for the first screen of the Flow. */
        flow_action_data?: Record<string, unknown>;
    };
};

type ButtonComponentObject = Omit<ComponentObject<ComponentTypesEnum.Button>, 'parameters'> & {
    parameters?: (
        | TextParametersObject
        | PayloadParametersObject
        | CouponCodeParametersObject
        | FlowActionParametersObject
        | PaymentRequestActionParametersObject
    )[];
    sub_type: SubTypeEnum;
    /** Position of the button in the template. Meta counts from 0. */
    index: ButtonPositionEnum | number;
};

type PayloadParametersObject = ParametersObject<ParametersTypesEnum.Payload> & {
    payload: string;
};

export type MessageTemplateObject<T extends ComponentTypesEnum> = {
    name: string;
    language: LanguageObject;
    components?: (ComponentObject<T> | ButtonComponentObject)[];
};

export type MessageTemplateRequestBody<T extends ComponentTypesEnum> = MessageRequestBody<MessageTypesEnum.Template> &
    MessageTemplateObject<T>;

// Send-time input: the same template with plain strings instead of enum members.

/** An enum member, or its value as a plain string in either case (`'BODY'` or `'body'`). */
type EnumOrString<T extends string> = T | `${T}` | Lowercase<T>;

type ParameterInput<P extends { type: ParametersTypesEnum }> = P extends CurrencyParametersObject
    ? {
          type: EnumOrString<P['type']>;
          currency: Omit<CurrencyObject, 'code'> & { code: CurrencyCodesEnum | `${CurrencyCodesEnum}` };
      }
    : P extends unknown
      ? Omit<P, 'type'> & { type: EnumOrString<P['type']> }
      : never;

/** A header, body or other non-button component of {@link TemplateMessageInput}. */
export type TemplateComponentInput = {
    type: EnumOrString<Exclude<ComponentTypesEnum, ComponentTypesEnum.Button>>;
    parameters: ParameterInput<ComponentObject<ComponentTypesEnum>['parameters'][number]>[];
};

/** A button component of {@link TemplateMessageInput}. */
export type TemplateButtonInput = {
    type: EnumOrString<ComponentTypesEnum.Button>;
    sub_type: EnumOrString<SubTypeEnum>;
    /** Position of the button in the template. Meta counts from 0. */
    index: number | `${number}`;
    parameters?: ParameterInput<NonNullable<ButtonComponentObject['parameters']>[number]>[];
};

/** Template to send, with plain strings where {@link MessageTemplateObject} has enum members. */
export type TemplateMessageInput = {
    name: string;
    /** Language code (`'en_US'`), or the object Meta receives. */
    language: LanguagesEnum | (string & {}) | { code: LanguagesEnum | (string & {}); policy?: 'deterministic' };
    components?: (TemplateComponentInput | TemplateButtonInput)[];
};
