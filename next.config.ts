import type { NextConfig } from "next";

const config: NextConfig = {
  // Keep the Node server available for local production builds.
  output: process.env.npm_lifecycle_event === "build:static" ? "export" : undefined,
  trailingSlash: true,
  devIndicators: false,
  turbopack: { root: process.cwd() },
};

export default config;
