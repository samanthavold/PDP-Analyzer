/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Increase API timeout for long analysis calls
  api: {
    responseLimit: false,
  },
}

module.exports = nextConfig
