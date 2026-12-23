import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingExcludes: { "*": ["tools/**", ".agents/**", "content/**"] },
  async headers() {
    // 3D models and textures of the city game: large, rarely changed.
    return [{ source: "/game/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] }];
  },
  async rewrites() {
    return [{ source: "/luyen-part-:n(\\d)-toeic", destination: "/luyen-de-toeic/part/:n" }];
  },
};

export default nextConfig;
