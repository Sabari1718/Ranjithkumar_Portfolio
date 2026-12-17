import type { NextConfig } from "next";

const now = new Date();

const nextConfig: NextConfig = {
  // The month of the build (year * 12 + month), for the first render of the copyright year
  // and the current job's duration. The browser then uses its own date: useCurrentMonth().
  env: { BUILD_MONTH: String(now.getFullYear() * 12 + now.getMonth()) },
  cacheComponents: true,
  partialPrefetching: true,
  // A second build directory lets tests run beside a normal build.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    // AVIF first, WebP fallback. 90 is used for logos and the fullscreen viewer,
    // where flat colour edges must stay clean.
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
  },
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
