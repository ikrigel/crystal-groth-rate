import type { NextConfig } from 'next';

/**
 * Next.js configuration.
 *
 * `serverExternalPackages` keeps the Neon driver out of the bundle so it is
 * loaded directly by the Node runtime on Vercel.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['@neondatabase/serverless'],
};

export default nextConfig;
