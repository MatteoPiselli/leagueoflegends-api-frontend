// Every text shown in the interface lives here.
export const fr = {
  app: {
    name: "SummonerFinder",
    description: "Profil, classement et historique de matchs d'un joueur League of Legends EUW.",
  },
  auth: {
    invitationOnly: "Accès sur invitation",
    intro: "Connecte-toi avec Discord. Si tu n'es pas encore sur la liste, ta demande d'accès part à Matteo.",
    continueWithDiscord: "Continuer avec Discord",
    signOut: "Se déconnecter",
    backToSignIn: "Revenir à la connexion",
    errors: {
      unavailable: "Le service ne répond pas pour le moment. Réessaie dans quelques minutes.",
      generic: "La connexion avec Discord n'a pas abouti. Réessaie.",
      code: (code: string) => `Code : ${code}`,
    },
    access: {
      sent: {
        title: "Ta demande est envoyée à Matteo",
        message: "Tu pourras te connecter dès qu'il l'aura acceptée.",
      },
      full: {
        title: "Trop de demandes en attente",
        message: "La tienne n'a pas été enregistrée. Réessaie plus tard, ou préviens Matteo.",
      },
      granted: {
        title: "Ta demande vient d'être acceptée",
        message: "Reconnecte-toi pour entrer.",
      },
      ended: {
        title: "Tu n'as plus accès à SummonerFinder",
        message: "Ton invitation a pris fin. Déconnecte-toi, puis reconnecte-toi pour envoyer une nouvelle demande à Matteo.",
        retry: "Réessayer",
      },
    },
  },
  errors: {
    title: "Cette page n'a pas pu s'afficher",
    message: "Le service ne répond pas pour le moment.",
    retry: "Réessayer",
  },
  home: {
    title: "Retrouve le profil de n'importe quel joueur EUW",
    underConstruction: "La nouvelle version arrive, écran par écran.",
  },
} as const;
