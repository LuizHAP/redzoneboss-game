/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@endzone/shared'],
  output: 'standalone',
};

module.exports = nextConfig;
