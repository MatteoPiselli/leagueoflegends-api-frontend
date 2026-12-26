"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { SIGN_IN_PATH } from "@/features/auth/routes";
import { fr } from "@/lib/i18n/fr";

type SignOutButtonProps = {
  variant?: "secondary" | "ghost";
  className?: string;
};

export function SignOutButton({ variant = "secondary", className }: SignOutButtonProps) {
  return (
    <Button variant={variant} className={className} onClick={() => void signOut({ callbackUrl: SIGN_IN_PATH })}>
      {fr.auth.signOut}
    </Button>
  );
}
