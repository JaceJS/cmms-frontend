/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [new URL("https://api-gateway.akebono-astra.co.id/**")],
  },
};

export default nextConfig;
