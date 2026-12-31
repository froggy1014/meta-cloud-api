import { business } from '@/lib/business';
import { isDemo } from '@/lib/env';
import Inbox from './inbox';

// The mode comes from environment variables of the running server, not of the build.
export const dynamic = 'force-dynamic';

export default function Page() {
    return <Inbox demo={isDemo} business={business.name} />;
}
