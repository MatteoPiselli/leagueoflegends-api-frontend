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
  admin: {
    title: "Accès à SummonerFinder",
    intro: "Les personnes que tu acceptes ici peuvent se connecter avec leur compte Discord.",
    link: "Gérer les accès",
    backHome: "Retour à l'accueil",
    durations: { "7": "7 jours", "30": "30 jours", "90": "90 jours", never: "Sans date de fin" },
    requests: {
      title: (count: number) => (count > 0 ? `Demandes en attente (${count})` : "Demandes en attente"),
      empty: "Aucune demande en attente.",
      full: "La file est pleine : les nouvelles demandes ne sont plus enregistrées. Réponds à celles-ci pour faire de la place.",
      askedOn: (day: string) => `Demande du ${day}`,
      duration: (name: string) => `Durée de l'accès de ${name}`,
      accept: "Accepter",
      refuse: "Refuser",
      acceptName: (name: string) => `Accepter ${name}`,
      refuseName: (name: string) => `Refuser ${name}`,
    },
    entries: {
      title: (count: number) => (count > 0 ? `Personnes invitées (${count})` : "Personnes invitées"),
      empty: "Personne n'est invité pour le moment.",
      noEnd: "Sans date de fin",
      until: (day: string) => `Jusqu'au ${day}`,
      endedOn: (day: string) => `Accès terminé le ${day}`,
      remove: "Retirer",
      removeName: (name: string) => `Retirer l'accès de ${name}`,
      confirm: "Confirmer le retrait",
      confirmName: (name: string) => `Confirmer le retrait de l'accès de ${name}`,
      cancel: "Annuler",
    },
    errors: {
      failed: "La modification n'a pas été enregistrée. Réessaie.",
      tooMany: "Trop de modifications à la suite. Réessaie dans une minute.",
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
