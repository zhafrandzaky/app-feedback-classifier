import type { NextConfig } from "next";

const rawBackendUrl = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  ""
)
  .trim()
  .replace(/\/+$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    if (!rawBackendUrl) {
      return [];
    }
    return [
      {
        source: "/api/backend/:path*",
        destination: `${rawBackendUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
