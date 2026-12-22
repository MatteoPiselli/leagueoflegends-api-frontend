import "server-only";
import type { NextAuthOptions } from "next-auth";
import DiscordProvider from "next-auth/providers/discord";
import { getAuthSecret } from "@/auth-secret";
import { SIGN_IN_PATH } from "@/features/auth/routes";
import { decideSignIn } from "@/features/auth/sign-in";

/** As published in https://discord.com/.well-known/openid-configuration. */
const DISCORD_ISSUER = "https://discord.com";
const THIRTY_DAYS_S = 30 * 24 * 60 * 60;
export function getAuthOptions(): NextAuthOptions {
  const { AUTH_DISCORD_ID, AUTH_DISCORD_SECRET, NEXTAUTH_URL } = process.env;
  if (!AUTH_DISCORD_ID || !AUTH_DISCORD_SECRET) {
    throw new Error("AUTH_DISCORD_ID or AUTH_DISCORD_SECRET is missing");
  }
  // Auth.js and the proxy both derive the cookie name from it: a missing scheme makes them
  // disagree, and the visitor then loops between the home page and the sign-in page.
  if (!NEXTAUTH_URL || !/^https?:\/\//.test(NEXTAUTH_URL) || !URL.canParse(NEXTAUTH_URL)) {
    throw new Error("NEXTAUTH_URL is missing or does not start with http:// or https://");
  }

  return {
    secret: getAuthSecret(),
    providers: [
      DiscordProvider({
        clientId: AUTH_DISCORD_ID,
        clientSecret: AUTH_DISCORD_SECRET,
        // Discord adds `iss` to its answer (RFC 9207). Auth.js v4's provider declares no issuer,
        // and then refuses every sign-in with "issuer must be configured on the issuer".
        // With it declared, an answer that names another issuer is refused.
        issuer: DISCORD_ISSUER,
        // The default also asks for the e-mail, which the app has no use for.
        authorization: "https://discord.com/api/oauth2/authorize?scope=identify",
      }),
    ],
    // No database: the session is an encrypted cookie.
    session: { strategy: "jwt", maxAge: THIRTY_DAYS_S },
    pages: { signIn: SIGN_IN_PATH, error: SIGN_IN_PATH },
    callbacks: {
      // `user.name` is the Discord username and `user.image` the avatar: see the provider's `profile()`.
      async signIn({ account, user }) {
        if (account?.provider !== "discord" || !user.name) return false;
        return decideSignIn({ id: account.providerAccountId, username: user.name, avatarUrl: user.image ?? null });
      },
      session({ session, token }) {
        if (token.sub) session.user.id = token.sub;
        return session;
      },
    },
  };
}
