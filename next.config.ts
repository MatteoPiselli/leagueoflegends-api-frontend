import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Game images (champions, items, profile icons) come from Riot's Data Dragon CDN.
    // Avatars of the admin page come from Discord's CDN.
    // Team logos and league emblems of the esport block are not here: the browser asks Leaguepedia for them itself.
    // Rank emblems and mastery crests come from CommunityDragon, a mirror of the game client's files.
    remotePatterns: [
      { protocol: "https", hostname: "raw.communitydragon.org", pathname: "/latest/**" },
      { protocol: "https", hostname: "ddragon.leagueoflegends.com", pathname: "/cdn/**" },
      { protocol: "https", hostname: "cdn.discordapp.com", pathname: "/avatars/**" },
      { protocol: "https", hostname: "cdn.discordapp.com", pathname: "/embed/avatars/**" },
    ],
  },
};

export default nextConfig;
