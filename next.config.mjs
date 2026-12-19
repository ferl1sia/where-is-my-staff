/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { unoptimized: true },
<<<<<<< HEAD
=======
  serverExternalPackages: ['better-sqlite3'],
>>>>>>> 00c98e5 (Initial commit - WhereIsMyStuff)
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ] }]
  },
}
export default nextConfig
