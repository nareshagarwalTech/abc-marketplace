import type { NextConfig } from "next";

// People try a story's change inside the Citizen Development console, so a preview deployment lets that one site show it
// in a frame. Production and local builds can't be framed by anyone. Same default as CONSOLE_URL in src/lib/env.ts.
const consoleOrigin = new URL(process.env.CONSOLE_URL || "https://citizen-dev-agent.vercel.app").origin;
const framing =
  process.env.VERCEL_ENV === "preview"
    ? { key: "Content-Security-Policy", value: `frame-ancestors 'self' ${consoleOrigin}` }
    : { key: "X-Frame-Options", value: "DENY" };

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Embedded Postgres (WASM) must be loaded from node_modules at runtime, not bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          framing,
        ],
      },
    ];
  },
};

export default nextConfig;
