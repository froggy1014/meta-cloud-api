export type Status = 'sent' | 'delivered' | 'read' | 'failed';

export interface Message {
    id: string;
    from: 'customer' | 'business';
    at: number;
    /** `type` of the Cloud API message, and the object stored under that name. */
    type: string;
    /** Its shape depends on `type`. */
    body: any;
    /** The message this one answers. */
    contextId?: string;
    status?: Status;
    error?: string;
}

export interface Contact {
    /** WhatsApp ID, usually the phone number. */
    id: string;
    name: string;
    lastAt: number;
    /** Last message from the customer; opens the 24-hour window. */
    lastInboundAt: number;
    preview: string;
    unread: number;
    /** `false`: a person answers, the bot stays quiet. */
    bot: boolean;
}
