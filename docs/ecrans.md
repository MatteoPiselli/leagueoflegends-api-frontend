# Écrans et design

Maquettes : canevas « SummonerFinder — maquettes de refonte » (https://claude.ai/artifact/33XPUoA1iRc6WyNwNFHpkC). Direction retenue : A sur ordinateur, C sur mobile. B (vitrine) n'est pas retenue.

## Identité

- Logo : le « S » en ruban rouge (artboard « Logo · S ruban rouge » du canevas), emblème et texte « Summoner Finder.gg » sur deux lignes. En dessous de 32 px, l'emblème seul, sans l'ombre du pli et avec un trait plus épais.
- Fond sombre `#0E0E10`, cartes `#16161A`, bordures `#222226`.
- Victoire en bleu, défaite en rose, toujours accompagnées du mot « Victoire » / « Défaite » (la couleur seule ne porte pas l'information, et le rouge de la marque ne signifie pas « défaite »).
- Polices : Space Grotesk (titres, chiffres), Inter (texte).
- Cibles tactiles de 44 px minimum, contrastes AA.

### Thème

Les couleurs sont des variables du thème Tailwind, dans `src/app/globals.css`. La palette par défaut de Tailwind est retirée : seuls ces noms existent (`bg-surface`, `text-ink-muted`, `border-line`…).

| Rôle | Noms | Valeurs |
|---|---|---|
| Fonds | `canvas`, `surface`, `raised`, `inset` | `#0E0E10`, `#16161A`, `#1B1B1F`, `#26262B` |
| Bordures | `line`, `line-strong` | `#222226`, `#2E2E34` |
| Texte | `ink`, `ink-secondary`, `ink-muted` | `#F2F2F3`, `#C9C9CF`, `#9A9AA3` |
| Marque | `brand`, `brand-hover`, `brand-soft`, `brand-on-soft`, `brand-text` | `#DD1029`, `#C50E24`, `#3A0F18`, `#FFD6DC`, `#FF8A99` |
| En-tête de l'accueil | `hero`, `hero-line` | `#140A0D`, `#2A1218` |
| Résultat | `win`, `win-surface`, `loss`, `loss-surface` | `#7DB0FF`, `#141B29`, `#FF8A8F`, `#24161A` |
| Discord | `discord`, `discord-hover` | `#5865F2`, `#4752C4` |
| Blanc | `white` | `#FFFFFF` |

Le rouge de la marque sert à l'action principale et à la sélection. Les polices sont chargées par `next/font` : `font-sans` (Inter) par défaut, `font-display` (Space Grotesk) pour les titres de page et les chiffres. Les titres de carte restent en Inter, comme sur les maquettes.

### Composants de base

Dans `src/components/ui/` : `Logo` (emblème avec ou sans le texte, à plat sous 32 px), `Button` (`primary`, `secondary`, `ghost`, `discord` ; 44 ou 52 px de haut) et `buttonClasses` pour un lien qui a l'allure d'un bouton, `Card`, `Skeleton`, `ErrorState`.

- Le `className` d'un composant sert au placement (largeur, marges). Une autre apparence passe par une variante : sans fusion de classes, deux classes de fond ou de padding se départagent par leur ordre dans le CSS, pas par l'ordre d'écriture.
- `ErrorState` n'a pas de cadre : il se place dans une `Card`, à la place du contenu qui n'a pas pu se charger. Il n'est annoncé aux lecteurs d'écran (`announce`) que s'il suit une action de l'utilisateur.
- À prévoir avec les écrans : un champ de saisie en 16 px sur mobile (Safari zoome en dessous), une bordure de champ plus contrastée que `line-strong`, et ne pas placer `brand-text` près d'un résultat, sa teinte est proche de `loss`. L'icône de l'onglet est `src/app/icon.svg`.

## Écrans

| Écran | Route | Contenu |
|---|---|---|
| Connexion | `/connexion` | logo, « Accès sur invitation », « Continuer avec Discord » précédé de l'icône Discord ; message si la connexion n'a pas abouti |
| Accès non autorisé | `/acces` | voir ci-dessous ; aucun écran de l'app n'est visible |
| Accueil | `/` | recherche `Nom#TAG` (EUW), 5 recherches récentes, lien vers les notes du patch, bloc esport |
| Profil | `/summoner/[riotId]` | voir ci-dessous |
| Admin | `/admin` | demandes en attente et liste d'accès, propriétaire seulement (voir ci-dessous) |

### Accès non autorisé

Même carte que la connexion, un seul message à la fois :

| Cas | Titre | Action |
|---|---|---|
| Demande déposée | « Ta demande est envoyée à Matteo » | Revenir à la connexion |
| File pleine (50 demandes) | « Trop de demandes en attente » | Revenir à la connexion |
| Acceptée entre-temps | « Ta demande vient d'être acceptée » | Revenir à la connexion |
| Session dont l'accès a pris fin | « Tu n'as plus accès à SummonerFinder » | Se déconnecter |

Dans les trois premiers cas la personne n'a pas de session, il n'y a donc rien à déconnecter. Se reconnecter après la fin d'un accès dépose une nouvelle demande.

### Admin

Les demandes en attente montrent l'avatar et le nom d'utilisateur Discord de la personne. Matteo choisit une durée (7, 30, 90 jours ou jamais) et accepte, ou refuse, ce qui supprime la demande. La liste d'accès montre les mêmes noms, la date d'expiration et un bouton de retrait. L'identifiant Discord, un nombre de 17 à 20 chiffres, reste la clé de l'accès mais n'est affiché nulle part.

La durée proposée d'abord est 30 jours. Refuser se fait en un clic, puisque la personne peut redemander ; retirer un accès en demande deux. Une entrée expirée reste affichée (« Accès terminé le … ») jusqu'à son retrait. Si la file des demandes est pleine, un bandeau le dit. Le propriétaire trouve un lien « Gérer les accès » sur l'accueil ; un invité ne le voit pas, et `/admin` lui répond « introuvable ».

Il n'y a pas de notification : Matteo voit les demandes en ouvrant `/admin`. Une personne refusée peut refaire une demande en se reconnectant. Le nom et l'avatar sont mis à jour à chaque connexion.

### Bloc esport de l'accueil

Sélecteur de ligue (LEC, LFL, LCK, LCS, LCP, International) qui filtre : bandeau « En direct » (seulement pendant un match), prochains matchs par jour, derniers résultats avec score de série, classement. Le bloc disparaît proprement si la source ne répond pas.

« International » regroupe les deux ligues `worlds` et `msi` du backend. Le lien « Regarder le stream » pointe vers lolesports.com. Quand les données viennent de Leaguepedia, le bloc affiche « Données : Leaguepedia, CC BY-SA 3.0 ».

### Profil

L'en-tête montre l'icône du joueur, son Riot ID, son niveau, la date de mise à jour et le bouton « Mettre à jour ».

La colonne de gauche contient le classement Solo/Duo et Flex, les champions (20 derniers matchs de la file choisie), la performance par rôle, « Joué avec » et le top 3 des maîtrises.

La colonne de droite contient le résumé (winrate, KDA, CS/min, série en cours), le filtre de file, puis les matchs groupés par jour avec le bilan V/D de chaque jour.

Une ligne de match affiche le résultat, la file, la durée, la date, le champion, le KDA, les CS, le score de vision et les objets. Les LP gagnés ou perdus n'apparaissent que si la valeur est certaine ; sinon la ligne n'en montre pas.

Le détail d'un match tient en une seule vue : les deux équipes de 5 joueurs avec champion, Riot ID, KDA, barre de dégâts, objets, sorts et rune principale, plus un bouton « Copier le lien du match ». Ce lien est celui du profil avec `?match=<id>` : il ouvre le profil avec le match déplié.

Il n'y a pas de courbe des LP.

Sur mobile (C) : une colonne, onglets Matchs / Champions / Maîtrises, filtres de file qui défilent horizontalement.

## Décisions

- 2026-12-21 : Direction A (ordinateur) + C (mobile), couleurs actuelles conservées, pas de maquette Figma préalable.
- 2026-12-21 : Nouveau logo « S ruban rouge » à la place de l'ancien logo proche de celui de T1.
- 2026-12-21 : Le décor de l'en-tête de l'accueil reprend le ruban du logo, en grand et très transparent, à la place des bandes en chevron.
- 2026-12-21 : Riot ID saisi en un seul champ `Nom#TAG`, message clair si le `#` manque.
- 2026-12-21 : Reprises de DPM.lol en V1 : matchs groupés par jour, résumé, performance par rôle, « Joué avec », recherche dans l'en-tête. Pas de score maison type « DPM Score ».
- 2026-12-21 : Détail de match en une seule vue, sans onglets.
- 2026-12-21 : Pas de bloc méta ; bloc esport à la place.
- 2026-12-21 : Pas de courbe des LP ; LP par match seulement quand il est certain.
- 2026-12-21 : Page de connexion avec Discord seul, sans champ e-mail.
- 2026-12-22 : Icône Discord à gauche du texte du bouton de connexion : logo officiel non modifié, en blanc, décoratif (le texte nomme déjà Discord).
- 2026-12-21 : Demandes d'accès acceptées ou refusées dans `/admin`, avec nom et avatar Discord ; l'identifiant n'est jamais affiché.
- 2026-12-21 : « Regarder le stream » pointe vers lolesports.com ; « International » regroupe Worlds et MSI.
- 2026-12-21 : Lien de match en `?match=<id>` sur le profil, sans page dédiée.
- 2026-12-21 : Logo dessiné en SVG d'après les maquettes, validé par Matteo au premier arrêt.
- 2026-12-22 : Palette par défaut de Tailwind retirée, seules les couleurs des maquettes sont disponibles. L'ancien `favicon.ico` (ancien logo) est remplacé par `icon.svg`.

## Questions ouvertes

_Aucune pour l'instant._
