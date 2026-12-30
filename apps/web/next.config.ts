import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  logging: { incomingRequests: { ignore: [/^\/api\/patients/] } },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
