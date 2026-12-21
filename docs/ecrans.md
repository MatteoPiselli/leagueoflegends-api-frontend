# Écrans et design

Maquettes : canevas « SummonerFinder — maquettes de refonte » (https://claude.ai/artifact/33XPUoA1iRc6WyNwNFHpkC). Direction retenue : A sur ordinateur, C sur mobile. B (vitrine) n'est pas retenue.

## Identité

- Logo : le « S » en ruban rouge (artboard « Logo · S ruban rouge » du canevas), emblème et texte « Summoner Finder.gg » sur deux lignes. En dessous de 32 px, l'emblème seul, sans l'ombre du pli et avec un trait plus épais.
- Fond sombre `#0E0E10`, cartes `#16161A`, bordures `#222226`.
- Victoire en bleu, défaite en rose, toujours accompagnées du mot « Victoire » / « Défaite » (la couleur seule ne porte pas l'information, et le rouge de la marque ne signifie pas « défaite »).
- Polices : Space Grotesk (titres, chiffres), Inter (texte).
- Cibles tactiles de 44 px minimum, contrastes AA.

## Écrans

| Écran | Route | Contenu |
|---|---|---|
| Connexion | `/connexion` | logo, « Accès sur invitation », « Continuer avec Discord », champ e-mail + « Recevoir un lien » |
| Accueil | `/` | recherche `Nom#TAG` (EUW), 5 recherches récentes, lien vers les notes du patch, bloc esport |
| Profil | `/summoner/[riotId]` | voir ci-dessous |
| Admin | `/admin` | liste d'accès (ajout, expiration, retrait), propriétaire seulement |

### Bloc esport de l'accueil

Sélecteur de ligue (LEC, LFL, LCK, LCS, LCP, International) qui filtre : bandeau « En direct » (seulement pendant un match), prochains matchs par jour, derniers résultats avec score de série, classement. Le bloc disparaît proprement si la source ne répond pas.

### Profil

L'en-tête montre l'icône du joueur, son Riot ID, son niveau, la date de mise à jour et le bouton « Mettre à jour ».

La colonne de gauche contient le classement Solo/Duo et Flex, les champions (20 derniers matchs de la file choisie), la performance par rôle, « Joué avec » et le top 3 des maîtrises.

La colonne de droite contient le résumé (winrate, KDA, CS/min, série en cours), le filtre de file, puis les matchs groupés par jour avec le bilan V/D de chaque jour.

Une ligne de match affiche le résultat, la file, la durée, la date, le champion, le KDA, les CS, le score de vision et les objets. Les LP gagnés ou perdus n'apparaissent que si la valeur est certaine ; sinon la ligne n'en montre pas.

Le détail d'un match tient en une seule vue : les deux équipes de 5 joueurs avec champion, Riot ID, KDA, barre de dégâts, objets, sorts et rune principale, plus un bouton « Copier le lien du match ».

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

## Questions ouvertes

_Aucune pour l'instant._
