import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The API (pages/api/[[...path]].ts) loads TypeORM, which requires database drivers
  // dynamically. Load it from node_modules at runtime instead of bundling it.
  serverExternalPackages: ["typeorm"],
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
