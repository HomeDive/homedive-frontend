import type { NextConfig } from 'next';
import { requireEnv } from './src/lib/requiredEnv';

const maxSearchLengthChars = requireEnv(
  'MAX_SEARCH_LENGTH_CHARS',
  process.env.MAX_SEARCH_LENGTH_CHARS,
);

const nextConfig: NextConfig = {
  devIndicators: false,
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  env: {
    MAX_SEARCH_LENGTH_CHARS: maxSearchLengthChars,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
