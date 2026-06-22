/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['*.trycloudflare.com'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' https://*.myikas.com https://*.ikas.com https://*.ikas.shop http://localhost:*;",
          },
          {
            key: 'X-Frame-Options',
            value: 'ALLOWALL', // Some browsers might ignore this but it helps override SAMEORIGIN
          },
        ],
      },
    ];
  },
  // Webpack configuration
  webpack: (config) => {
    // Disable fs module on client side (required for Vercel)
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
    };

  
    return config;
  },
};

module.exports = nextConfig;
