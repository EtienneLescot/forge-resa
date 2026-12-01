import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  poweredByHeader: false,
  // Le script de migration tourne dans l'image : on y embarque son migrateur.
  outputFileTracingIncludes: {
    "/api/sante": [
      "./node_modules/drizzle-orm/**/*.js",
      "./node_modules/drizzle-orm/package.json",
    ],
  },
};

export default nextConfig;
