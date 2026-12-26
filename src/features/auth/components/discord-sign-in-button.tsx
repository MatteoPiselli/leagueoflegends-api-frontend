"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { fr } from "@/lib/i18n/fr";
import { DiscordMark } from "./discord-mark";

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
      // A narrow phone: less padding keeps the words on one line.
      className="w-full whitespace-nowrap max-sm:px-4"
      disabled={pending}
      onClick={() => {
        setPending(true);
        // On success the browser leaves for Discord; on failure the button must work again.
        signIn("discord", { callbackUrl }).catch(() => setPending(false));
      }}
    >
      <DiscordMark className="size-5 shrink-0" />
      {fr.auth.continueWithDiscord}
    </Button>
  );
}
