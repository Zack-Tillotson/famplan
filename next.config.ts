import type { NextConfig } from "next";

// Static export: the app is a static SPA hosted on Firebase Hosting (ARCHITECTURE 5.1).
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
