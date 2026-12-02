import type { NextConfig } from "next";

const apiOrigin = process.env.API_PROXY_TARGET ?? "http://127.0.0.1:4317";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The docs use http://127.0.0.1:4318. Next blocks that host unless it is listed.
  allowedDevOrigins: ["127.0.0.1"],
  transpilePackages: ["@parallel/shared"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/backend/:path*",
        destination: `${apiOrigin}/:path*`,
      },
    ];
  },
};

export default nextConfig;
