import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  basePath: process.env.BASEPATH ?? '',
  reactStrictMode: true,
  skipTrailingSlashRedirect: true,
  pageExtensions: ['js', 'jsx', 'ts', 'tsx'],
  transpilePackages: ['@app/system', '@app/example', '@app/ui'],
  experimental: {
    optimizePackageImports: ['@app/ui'],
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/dashboard/orders',
        permanent: false,
      },
      {
        source: '/apps/users',
        destination: '/apps/users/list',
        permanent: true,
      },
      {
        source: '/login',
        destination: '/pages/auth/login',
        permanent: false,
      },
      {
        source: '/register',
        destination: '/pages/auth/register',
        permanent: false,
      },
    ];
  },
  async rewrites() {
    const upstream = process.env.API_UPSTREAM ?? 'http://127.0.0.1:8000';
    return [
      { source: '/api/:path*/', destination: `${upstream}/api/:path*/` },
      { source: '/api/:path*', destination: `${upstream}/api/:path*` },
    ];
  },
};

export default nextConfig;
