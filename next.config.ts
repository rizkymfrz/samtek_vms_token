import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.SAMTEK_STANDALONE === "1" ? { output: "standalone" } : {}),
  experimental: {
    agentFeedback: true,
  },
  allowedDevOrigins: ["192.168.1.80"],
  serverExternalPackages: ["exceljs", "pdfmake"],
  outputFileTracingIncludes: {
    "/api/alerts/export": [
      "./node_modules/@fontsource/inter/files/inter-latin-400-normal.woff",
      "./node_modules/@fontsource/inter/files/inter-latin-600-normal.woff",
      "./public/logo.svg",
    ],
  },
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
