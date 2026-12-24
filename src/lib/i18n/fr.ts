// Every text shown in the interface lives here.
export const fr = {
  app: {
    name: "SummonerFinder",
    description: "Profil, classement et historique de matchs d'un joueur League of Legends EUW.",
    disclaimer: "SummonerFinder n'est pas affilié à Riot Games.",
    home: "Accueil SummonerFinder",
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
      code: (code: string) => `Code\u00a0: ${code}`,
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
      full: "Trop de demandes en attente\u00a0: les nouvelles ne sont plus enregistrées. Réponds à celles-ci pour faire de la place.",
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
    patchNotes: (patch: string) => `Patch ${patch} · lire les notes du patch`,
  },
  esport: {
    title: "Esport",
    pickerLabel: "Ligue",
    leagues: { lec: "LEC", lcs: "LCS", lck: "LCK", lpl: "LPL", lcp: "LCP", international: "International" },
    bestOf: (games: number) => `BO${games}`,
    upcoming: "Prochains matchs",
    results: "Derniers résultats",
    score: (first: number | null, second: number | null) => (first === null || second === null ? "–" : `${first} – ${second}`),
    empty: "Aucun match annoncé pour cette ligue en ce moment.",
    unavailable: "Les matchs de cette ligue ne sont pas disponibles pour le moment.",
    loading: "Chargement des matchs",
    leaguepedia: "Données\u00a0: Leaguepedia, CC BY-SA 3.0",
    staleSince: (day: string, hour: string) => `La source ne répond plus\u00a0: données du ${day} à ${hour}.`,
  },
  search: {
    label: "Riot ID, serveur EUW",
    placeholder: "Nom#TAG",
    region: "EUW",
    submit: "Rechercher",
    pending: "Recherche…",
    recent: "Recherches récentes",
    recentPrefix: "Récents\u00a0:",
    problems: {
      empty: "Écris un Riot ID, par exemple Kazuya#EUW.",
      noTag: "Il manque le # et le tag. Écris le Riot ID en entier, par exemple Kazuya#EUW.",
      name: "Le nom, avant le #, fait 1 à 16 caractères\u00a0: lettres, chiffres, espaces, points et tirets bas.",
      tag: "Le tag, après le #, fait 2 à 5 lettres ou chiffres.",
    },
  },
  dates: {
    today: "Aujourd'hui",
    yesterday: "Hier",
    ago: {
      now: "à l'instant",
      minutes: (count: number) => `il y a ${count} min`,
      hours: (count: number) => `il y a ${count} h`,
      days: (count: number) => `il y a ${count} ${count === 1 ? "jour" : "jours"}`,
      on: (day: string) => `le ${day}`,
    },
  },
  profile: {
    title: (riotId: string) => `${riotId} · SummonerFinder`,
    /** Read before the number on the icon, for a screen reader. */
    level: "Niveau ",
    updated: (ago: string) => `Mis à jour ${ago}`,
    loading: "Chargement du profil",
    problems: {
      notFound: {
        title: (riotId: string) => `Aucun joueur EUW ne s'appelle ${riotId}`,
        message: "Vérifie le nom et le tag, puis relance la recherche.",
      },
      busy: {
        title: "Trop de demandes pour le moment",
        message: "Recharge la page dans une minute ou deux.",
      },
      unavailable: {
        title: "Ce profil n'a pas pu être chargé",
        message: "Le service ne répond pas pour le moment. Recharge la page dans quelques minutes.",
      },
    },
    queues: {
      label: "File",
      names: { all: "Toutes", solo: "Solo/Duo", flex: "Flex", normal: "Normal" },
      /** What a card is computed from, at the right of its title, where "Toutes" alone would not say of what. */
      scopes: { all: "Toutes files", solo: "Solo/Duo", flex: "Flex", normal: "Normal" },
    },
    /** The panels of a profile on a phone. */
    tabs: {
      label: "Sections du profil",
      names: { matchs: "Matchs", champions: "Champions", maitrises: "Maîtrises" },
    },
    stats: {
      games: (count: number) => `${count} ${count > 1 ? "parties" : "partie"}`,
      record: (wins: number, losses: number) => `${wins} V · ${losses} D`,
      recordSpoken: (wins: number, losses: number) => `${wins} ${wins > 1 ? "victoires" : "victoire"}, ${losses} ${losses > 1 ? "défaites" : "défaite"}`,
      kda: (kda: string) => `${kda} KDA`,
      perfectKda: "KDA parfait",
      cs: (cs: string) => `${cs} CS/min`,
      /** In place of a winrate when there is no game. */
      none: "–",
      loading: (section: string) => `Chargement\u00a0: ${section}`,
    },
    ranked: {
      title: "Classement",
      solo: "Classé Solo/Duo",
      flex: "Classé Flex",
      unranked: "Non classé",
      lp: (lp: number) => `${lp} LP`,
      tiers: {
        IRON: "Fer",
        BRONZE: "Bronze",
        SILVER: "Argent",
        GOLD: "Or",
        PLATINUM: "Platine",
        EMERALD: "Émeraude",
        DIAMOND: "Diamant",
        MASTER: "Maître",
        GRANDMASTER: "Grand Maître",
        CHALLENGER: "Challenger",
      },
    },
    champions: {
      title: "Champions",
      empty: "Aucun match récent.",
    },
    roles: {
      title: "Performance par rôle",
      empty: "Aucun rôle joué sur ces matchs.",
      names: { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "ADC", UTILITY: "Support" },
    },
    playedWith: {
      title: "Joué avec",
      empty: "Personne n'a joué deux fois avec ce joueur sur ces matchs.",
      together: (count: number) => `${count} parties ensemble`,
    },
    summary: {
      title: "Résumé",
      empty: "Aucun match récent.",
      winrate: "Winrate",
      kda: "KDA moyen",
      perfectKda: "Parfait",
      /** Average kills, deaths and assists per game. */
      average: (kills: string, deaths: string, assists: string) => `${kills} / ${deaths} / ${assists}`,
      cs: "CS / min",
      mainRole: (role: string) => `${role} surtout`,
      streak: "Série en cours",
      streakShort: { win: (count: number) => `${count} V`, loss: (count: number) => `${count} D` },
      streakSpoken: {
        win: (count: number) => `${count} ${count > 1 ? "victoires de suite" : "victoire"}`,
        loss: (count: number) => `${count} ${count > 1 ? "défaites de suite" : "défaite"}`,
      },
    },
    matches: {
      title: "Matchs",
      empty: "Aucun match récent dans cette file.",
      results: { win: "Victoire", loss: "Défaite", remake: "Partie annulée" },
      lp: (change: string) => `${change} LP`,
      /** Why some ranked matches show no LP. */
      lpNote: "Les LP d'un match ne s'affichent que s'ils sont certains\u00a0: un seul match classé entre deux mises à jour. Avec plusieurs matchs, seul le total du jour est connu.",
      /** "il y a 2 h · 28:14". */
      when: (ago: string, duration: string) => `${ago} · ${duration}`,
      score: (kills: number, deaths: number, assists: number) => `${kills} / ${deaths} / ${assists}`,
      cs: (cs: number) => `${cs} CS`,
      /** "7,2/min": CS per minute, next to or under the CS. */
      csRate: (rate: string) => `${rate}/min`,
      /** "62 % KP": share of the kills of the team the player took part in. */
      kp: (percent: string) => `${percent} KP`,
      /** What follows the ratio, which has its own colour: "8,0 KDA · 62 % KP". */
      afterRatio: (kp: string) => ` · ${kp}`,
      /** "3 000 or": the price of an item, in its tip. */
      itemGold: (amount: string) => `${amount} or`,
      /** Before the portrait of the player facing the one of the profile, at the same post. */
      versus: "vs",
      /** The same, for a screen reader: "contre Zed". */
      versusSpoken: (champion: string) => `contre ${champion}`,
      /** "3 Victoires" and "1 Défaite": the record of a day, each on its own colour. */
      dayWins: (wins: number) => `${wins} ${wins > 1 ? "Victoires" : "Victoire"}`,
      dayLosses: (losses: number) => `${losses} ${losses > 1 ? "Défaites" : "Défaite"}`,
      /** Riot's queue ids, see static.developer.riotgames.com/docs/lol/queues.json. */
      queues: {
        400: "Normal",
        420: "Solo/Duo",
        430: "Normal (aveugle)",
        440: "Flex",
        450: "ARAM",
        480: "Swiftplay",
        490: "Partie rapide",
        700: "Clash",
        900: "ARURF",
        1700: "Arena",
        1710: "Arena",
        1900: "URF",
      } as Record<number, string>,
      otherQueue: "Autre mode",
      detail: {
        /** Name of the button that unfolds a row: it says which match, its state says whether it is unfolded. */
        toggle: (champion: string, score: string) => `Détail du match\u00a0: ${champion}, ${score}`,
        /** A player without a Riot ID, a bot for instance. */
        unnamed: "Joueur sans nom",
        sides: { blue: "côté bleu", red: "côté rouge" },
        /** "Victoire · côté bleu". */
        team: (result: string, side: string) => `${result} · ${side}`,
        /** "28 / 14 / 41 · 62,4 k or": the score of a team, and its gold. */
        totals: (score: string, gold: string) => `${score} · ${gold} or`,
        /** Read after the figure next to a damage bar, for a screen reader. */
        damage: " de dégâts aux champions",
        /** Read by a screen reader while the ranks of the players are asked for. */
        ranksLoading: "Chargement des rangs",
      },
      more: "Charger plus de matchs",
      moreLoading: "Chargement des matchs…",
      /** Under the list, when a longer one could not be read: the matches already shown stay. */
      moreProblems: {
        notFound: "Riot ne trouve plus ce joueur\u00a0: les matchs plus anciens n'ont pas pu être chargés.",
        busy: "Trop de demandes pour le moment\u00a0: les matchs plus anciens ne sont pas chargés. Réessaie dans une minute ou deux.",
        unavailable: "Les matchs plus anciens n'ont pas pu être chargés. Réessaie dans quelques minutes.",
      },
    },
    masteries: {
      title: "Maîtrises",
      empty: "Aucune maîtrise pour le moment.",
      points: (points: string) => `${points} points`,
      /** Read before the number on the crest, for a screen reader. */
      level: "Maîtrise ",
      /** In place of the name of a champion Data Dragon does not know. */
      unknown: "Champion inconnu",
    },
    sectionProblems: {
      notFound: { title: "Riot ne trouve plus ce joueur", message: "Relance la recherche depuis la barre du haut." },
      busy: { title: "Trop de demandes pour le moment", message: "Recharge la page dans une minute ou deux." },
      unavailable: { title: "Cette section n'a pas pu être chargée", message: "Recharge la page dans quelques minutes." },
    },
    refresh: {
      submit: "Mettre à jour",
      pending: "Mise à jour…",
      failed: "La mise à jour n'a pas abouti. Réessaie.",
      tooSoon: (minutes: number) => `Ce profil est à jour. Prochaine mise à jour possible dans ${minutes} min.`,
      problems: {
        notFound: "Riot ne trouve plus ce joueur.",
        busy: "Trop de demandes pour le moment. Réessaie dans une minute ou deux.",
        unavailable: "Le service ne répond pas pour le moment. Réessaie dans quelques minutes.",
      },
    },
  },
} as const;
