/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // API routes read the bundled India datasets from disk — make sure they ship with the deploy
  outputFileTracingIncludes: {
    "/api/**": ["./data/india/**"],
  },
}

export default nextConfig
