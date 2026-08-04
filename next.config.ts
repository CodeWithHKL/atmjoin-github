import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Document uploads travel as Server Action bodies; 5 MB files plus form overhead.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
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
};

export default nextConfig;
