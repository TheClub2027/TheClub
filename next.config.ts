import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  allowedDevOrigins: ["127.0.0.1"],
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_BUILD_COMMIT: process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
    NEXT_PUBLIC_BUILD_URL: process.env.VERCEL_URL ?? "",
    NEXT_PUBLIC_BUILD_ENV: process.env.VERCEL_ENV ?? "local",
  },
};

export default nextConfig;
