import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  env: {
    MAX_SEARCH_LENGTH_CHARS: process.env.MAX_SEARCH_LENGTH_CHARS ?? '1000',
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
