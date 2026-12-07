import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: ["@rotulo/tokens", "@rotulo/db"],
  experimental: {
    serverActions: {
      // Foto da receita: até 10 MB (limite do bucket) + folga do multipart.
      bodySizeLimit: "11mb",
    },
  },
};

export default nextConfig;
