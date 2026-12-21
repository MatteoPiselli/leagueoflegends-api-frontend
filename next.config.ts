import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Game images (champions, items, profile icons) come from Riot's Data Dragon CDN.
    remotePatterns: [{ protocol: "https", hostname: "ddragon.leagueoflegends.com", pathname: "/cdn/**" }],
  },
};

export default nextConfig;
