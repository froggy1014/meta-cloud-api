/** Without a token and a number nothing can be sent: the app plays both sides instead. */
export const isDemo = !process.env.CLOUD_API_ACCESS_TOKEN || !process.env.WA_PHONE_NUMBER_ID;

export const redisUrl = process.env.REDIS_URL || process.env.KV_URL || '';

const days = Number(process.env.RETENTION_DAYS || 30);
/** Seconds a chat is kept after its last message. */
export const retention = isDemo ? 86_400 : (days > 0 ? days : 30) * 86_400;

/** WhatsApp accepts free text only this long after the customer's last message. */
export const WINDOW_MS = 24 * 60 * 60 * 1000;
