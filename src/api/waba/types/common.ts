// Docs: https://developers.facebook.com/documentation/business-messaging/whatsapp/whatsapp-business-accounts/

import type { Paging, ResponseSuccess } from '../../../types/request';

/**
 * WhatsApp Business Account subscription configuration
 */
export type WabaSubscription = {
    whatsapp_business_api_data: {
        id: string;
        link: string;
        name: string;
        category: string;
    };
    override_callback_uri?: string;
};

/**
 * Parameters for updating WABA subscription
 */
export interface UpdateWabaSubscription {
    override_callback_uri: string;
    verify_token: string;
}

/**
 * Response containing all WABA subscriptions
 */
export interface WabaSubscriptions {
    data: Array<WabaSubscription>;
}

/**
 * WABA account review status enumeration
 */
export enum WabaAccountReviewStatus {
    Approved = 'APPROVED',
    Active = 'ACTIVE',
    Inactive = 'INACTIVE',
    Disabled = 'DISABLED',
}

/**
 * WABA health status for message sending capability
 */
export enum WabaHealthStatusCanSendMessage {
    Blocked = 'BLOCKED',
    Limited = 'LIMITED',
    Available = 'AVAILABLE',
}

/**
 * WABA account status enumeration
 */
export enum WabaAccountStatus {
    Approved = 'APPROVED',
    Active = 'ACTIVE',
    Inactive = 'INACTIVE',
    Disabled = 'DISABLED',
}

/**
 * Business verification status enumeration
 */
export enum WabaBusinessVerificationStatus {
    Verified = 'verified',
    PendingSubmission = 'pending_submission',
    Unverified = 'unverified',
    Rejected = 'rejected',
}

/**
 * Service pricing policy coverage for a WABA (added October 30, 2026).
 * `PAID_EXEMPT` means the account is covered by the service pricing policy
 * for eligible governments and non-profits.
 */
export type WabaServicePricingPolicy = 'PAID_EXEMPT' | 'REGULAR' | 'UNKNOWN';

/**
 * Service pricing policy that applies to a WABA now, and when (added December 2, 2026).
 */
export interface WabaServicePricingPolicyInfo {
    policy: WabaServicePricingPolicy;
    /** Unix timestamp when `policy` started applying. Omitted when Meta has no start time. */
    start_time?: number;
    /** Unix timestamp when `policy` stops applying. Omitted when no end is scheduled. */
    end_time?: number;
}

/**
 * Whether the max price template experience is shown (`OPT_IN`) or hidden (`OPT_OUT`)
 * in WhatsApp Manager for a WABA. Visibility only: max price eligibility and settings
 * made through the API are unaffected.
 *
 * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing/whatsapp-manager-visibility
 */
export type WabaMaxPriceEnrollStatus = 'OPT_IN' | 'OPT_OUT';

/**
 * WABA health status error details
 */
export interface WabaHealthStatusError {
    error_code?: number;
    error_description?: string;
    possible_solution?: string;
}

/**
 * WABA health status entity information
 */
export interface WabaHealthStatusEntity {
    entity_type?: string;
    id?: string;
    can_send_message?: string;
    errors?: WabaHealthStatusError[];
}

/**
 * Overall WABA health status
 */
export interface WabaHealthStatus {
    can_send_message?: WabaHealthStatusCanSendMessage;
    entities?: WabaHealthStatusEntity[];
}

/**
 * WhatsApp Business Account information
 */
export interface WabaAccount {
    account_review_status?: WabaAccountReviewStatus;
    id?: string;
    health_status?: WabaHealthStatus;
    status?: WabaAccountStatus;
    business_verification_status?: WabaBusinessVerificationStatus;
    message_template_namespace?: string;
    name?: string;
    ownership_type?: string;
    timezone_id?: string;
    primary_business_location?: Record<string, unknown> | string;
    currency?: string;
    country?: string;
    analytics?: Record<string, unknown>;
    is_enabled_for_insights?: boolean;
    is_shared_with_partners?: boolean;
    marketing_messages_lite_api_status?: string;
    marketing_messages_onboarding_status?: string;
    on_behalf_of_business_info?: Record<string, unknown>;
    primary_funding_id?: string;
    purchase_order_number?: string;
    whatsapp_business_manager_messaging_limit?: string;
    /** @deprecated Since December 2, 2026. Use `service_pricing_policy_info`. */
    service_pricing_policy?: WabaServicePricingPolicy;
    service_pricing_policy_info?: WabaServicePricingPolicyInfo;
    /** Defaults to `OPT_IN` on non-shared WABAs and `OPT_OUT` on WABAs shared with a partner. */
    whatsapp_manager_marketing_messages_max_price_enroll_status?: WabaMaxPriceEnrollStatus;
}

/**
 * Available fields for WABA account queries
 */
export type WabaAccountFields =
    | 'id'
    | 'name'
    | 'timezone_id'
    | 'account_review_status'
    | 'auth_international_rate_eligibility'
    | 'business_verification_status'
    | 'country'
    | 'currency'
    | 'health_status'
    | 'status'
    | 'ownership_type'
    | 'message_template_namespace'
    | 'primary_business_location'
    | 'analytics'
    | 'is_enabled_for_insights'
    | 'is_shared_with_partners'
    | 'marketing_messages_lite_api_status'
    | 'marketing_messages_onboarding_status'
    | 'on_behalf_of_business_info'
    | 'primary_funding_id'
    | 'purchase_order_number'
    | 'whatsapp_business_manager_messaging_limit'
    | 'service_pricing_policy'
    | 'service_pricing_policy_info'
    | 'whatsapp_manager_marketing_messages_max_price_enroll_status';

/**
 * Parameter type for specifying which WABA account fields to retrieve
 */
export type WabaAccountFieldsParam = WabaAccountFields[];

export type WabaGraphObject = Record<string, unknown>;

export type WabaFieldsParam = string[] | string;

export type WabaListParams = {
    fields?: WabaFieldsParam;
    filtering?: WabaGraphObject[] | string;
    sort?: string;
    limit?: number;
    after?: string;
    before?: string;
};

export type WabaListResponse<T = WabaGraphObject> = {
    data: T[];
    paging?: Paging;
    summary?: WabaGraphObject;
};

export type UpdateWabaAccountRequest = {
    name?: string;
    timezone_id?: string;
    /** Show or hide the max price experience in WhatsApp Manager. Send it alone to get the typed `{ id }` response. */
    whatsapp_manager_marketing_messages_max_price_enroll_status?: WabaMaxPriceEnrollStatus;
    [key: string]: unknown;
};

/** WABA account update excluding max price visibility, which resolves with `{ success }`. */
export type UpdateWabaAccountFieldsRequest = {
    name?: string;
    timezone_id?: string;
    whatsapp_manager_marketing_messages_max_price_enroll_status?: never;
    [key: string]: unknown;
};

/** Update that sets only the WhatsApp Manager max price visibility. */
export type UpdateWabaMaxPriceVisibilityRequest = {
    whatsapp_manager_marketing_messages_max_price_enroll_status: WabaMaxPriceEnrollStatus;
    name?: never;
    timezone_id?: never;
};

/** Meta answers a max price visibility update with the WABA ID instead of `success`. */
export type UpdateWabaMaxPriceVisibilityResponse = {
    id: string;
};

export type AssignedUsersListParams = WabaListParams & {
    business: string;
};

export type AssignedUserRequest = {
    user: string;
    tasks: string[];
};

export type RemoveAssignedUserRequest = {
    user: string;
    [key: string]: unknown;
};

export type CreateOBOMobilityIntentRequest = {
    intent?: string;
    [key: string]: unknown;
};

export type SetOBOMobilityIntentRequest = {
    [key: string]: unknown;
};

export type CreateScheduleRequest = {
    name?: string;
    schedule_type?: string;
    [key: string]: unknown;
};

export type UpdateWhatsAppBusinessProfileRequest = {
    [key: string]: unknown;
};

/**
 * Interface defining all WABA API methods
 */
export interface WABAClass {
    getWabaAccount(fields?: WabaAccountFieldsParam): Promise<WabaAccount>;
    updateWabaAccount(params: UpdateWabaMaxPriceVisibilityRequest): Promise<UpdateWabaMaxPriceVisibilityResponse>;
    updateWabaAccount(params: UpdateWabaAccountFieldsRequest): Promise<ResponseSuccess>;
    updateWabaAccount(
        params: UpdateWabaAccountRequest,
    ): Promise<ResponseSuccess | UpdateWabaMaxPriceVisibilityResponse>;
    getWabaActivities(params?: WabaListParams): Promise<WabaListResponse>;
    getAllWabaSubscriptions(): Promise<WabaSubscriptions>;
    updateWabaSubscription(params: UpdateWabaSubscription): Promise<ResponseSuccess>;
    unsubscribeFromWaba(): Promise<ResponseSuccess>;
    getAssignedUsers(params: AssignedUsersListParams, wabaId?: string): Promise<WabaListResponse>;
    addAssignedUser(params: AssignedUserRequest, wabaId?: string): Promise<ResponseSuccess>;
    removeAssignedUser(params: RemoveAssignedUserRequest, wabaId?: string): Promise<ResponseSuccess>;
    getInProgressOnBehalfRequests(params?: WabaListParams, wabaId?: string): Promise<WabaListResponse>;
    getOBOMobilityIntent(oboMobilityIntentId: string, fields?: WabaFieldsParam): Promise<WabaGraphObject>;
    createOBOMobilityIntent(params: CreateOBOMobilityIntentRequest, wabaId?: string): Promise<WabaGraphObject>;
    setOBOMobilityIntent(params: SetOBOMobilityIntentRequest, wabaId?: string): Promise<WabaGraphObject>;
    getWabaSchedules(params?: WabaListParams, wabaId?: string): Promise<WabaListResponse>;
    createWabaSchedule(params: CreateScheduleRequest, wabaId?: string): Promise<WabaGraphObject>;
    getWhatsAppBusinessBotDetails(botId: string, fields?: WabaFieldsParam): Promise<WabaGraphObject>;
    getWhatsAppBusinessProfileDetails(profileId: string, fields?: WabaFieldsParam): Promise<WabaGraphObject>;
    updateWhatsAppBusinessProfile(
        profileId: string,
        params: UpdateWhatsAppBusinessProfileRequest,
    ): Promise<ResponseSuccess>;
}
