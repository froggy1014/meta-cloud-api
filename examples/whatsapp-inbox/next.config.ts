import type { NextConfig } from 'next';

// Vercel ignores `standalone`; the Dockerfile copies it.
const nextConfig: NextConfig = { output: 'standalone' };

export default nextConfig;
