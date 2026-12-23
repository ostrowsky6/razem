import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@budmat/theme", "@budmat/core"],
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
