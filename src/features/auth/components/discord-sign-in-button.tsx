"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { fr } from "@/lib/i18n/fr";

type DiscordSignInButtonProps = {
  /** Where to land once signed in. Auth.js refuses a URL from another site. */
  callbackUrl: string;
};

export function DiscordSignInButton({ callbackUrl }: DiscordSignInButtonProps) {
  const [pending, setPending] = useState(false);

  return (
    <Button
      variant="discord"
      size="lg"
      className="w-full"
      disabled={pending}
      onClick={() => {
        setPending(true);
        // On success the browser leaves for Discord; on failure the button must work again.
        signIn("discord", { callbackUrl }).catch(() => setPending(false));
      }}
    >
      {fr.auth.continueWithDiscord}
    </Button>
  );
}
