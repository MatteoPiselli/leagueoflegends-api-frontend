import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Game images (champions, items, profile icons) come from Riot's Data Dragon CDN.
    // Avatars of the admin page come from Discord's CDN.
    // Team logos of the esport block come from lolesports.
    remotePatterns: [
      { protocol: "https", hostname: "ddragon.leagueoflegends.com", pathname: "/cdn/**" },
      { protocol: "https", hostname: "cdn.discordapp.com", pathname: "/avatars/**" },
      { protocol: "https", hostname: "cdn.discordapp.com", pathname: "/embed/avatars/**" },
      { protocol: "https", hostname: "static.lolesports.com", port: "", pathname: "/teams/**", search: "" },
    ],
  },
};

export default nextConfig;
