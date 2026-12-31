import { hasClaude } from '@/lib/claude';
import { isDemo, redisUrl } from '@/lib/env';

export const dynamic = 'force-dynamic';

const NAMES = [
    'CLOUD_API_ACCESS_TOKEN',
    'WA_PHONE_NUMBER_ID',
    'APP_SECRET',
    'WEBHOOK_VERIFICATION_TOKEN',
    'DASHBOARD_PASSWORD',
];

/** What is set, never its value. */
export async function GET(): Promise<Response> {
    return Response.json({
        demo: isDemo,
        claude: hasClaude,
        storage: redisUrl ? 'redis' : 'memory',
        variables: NAMES.map((name) => ({ name, set: Boolean(process.env[name]) })),
    });
}
