// Docs: https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids/

/**
 * Contact Book API Types
 * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids/
 */

/**
 * Parameters for checking a contact book entry.
 */
export type CheckContactBookEntryParams = {
    /**
     * Business-scoped user ID to check, in standard BSUID format
     * (e.g. "US.13491208655302741918"). Parent BSUIDs are not supported.
     */
    bsuid: string;
};

/**
 * Response for a contact book check. The phone number is never returned.
 */
export type CheckContactBookEntryResponse = {
    messaging_product: 'whatsapp';
    /** One result per requested BSUID; Meta currently accepts one BSUID per request. */
    contacts: Array<{
        bsuid: string;
        /** `true` when a phone number is stored for the BSUID. */
        present: boolean;
    }>;
};

/**
 * Parameters for deleting a contact book entry.
 */
export type DeleteContactBookEntryParams = {
    /**
     * Business-scoped user ID whose entry should be removed, in standard BSUID
     * format (e.g. "US.13491208655302741918").
     */
    bsuid: string;
};

/**
 * Response for a contact book delete request.
 */
export type DeleteContactBookEntryResponse = {
    messaging_product: 'whatsapp';
    /** `true` when the request was processed successfully. */
    success?: boolean;
    /**
     * `true` when an entry existed for the BSUID and was removed.
     *
     * Since August 25, 2026 the endpoint reports `false` instead of returning an
     * error when the BSUID is unknown, malformed, or belongs to another business
     * portfolio, so a delete is effectively idempotent — always read this flag
     * rather than treating a resolved call as proof the entry existed.
     */
    deleted?: boolean;
};

export interface ContactBookClass {
    checkEntry(params: CheckContactBookEntryParams): Promise<CheckContactBookEntryResponse>;
    deleteEntry(params: DeleteContactBookEntryParams): Promise<DeleteContactBookEntryResponse>;
}
