import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  async rewrites() {
    // Only use the rewrite in development
    if (process.env.NODE_ENV === 'development') {
      const backendDomain = process.env.BACKEND_DOMAIN;
      return [
        {
          source: '/api/search',
          destination: `${backendDomain}/search`,
        },
      ];
    }
    // In production, don't rewrite - let the API route handle it
    return [];
  },
};

export default nextConfig;