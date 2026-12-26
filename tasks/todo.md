# Frontend — todo

Conception : [architecture.md](../docs/architecture.md) et [ecrans.md](../docs/ecrans.md). Accès et esport : `leagueoflegends-api-backend/docs/acces.md` et `esport.md`.

## Phase 0 : socle (terminée, PR #1 fusionnée)

- [x] Annuler la réorganisation non commitée (`git restore --staged .` puis `git restore .`), garder `docs/` et `tasks/`
- [x] Revenir sur `main` et supprimer la branche locale `dev`
- [x] Créer la branche `refonte` depuis `main` et la pousser
- [x] Branche `chore/phase-0-socle` depuis `refonte`, commiter `docs/` et `tasks/`
- [x] `/simplify` puis `/security-review`, commit, PR `chore/phase-0-socle` vers `refonte`, en français

## Phase 2 : réécriture frontend (sur `refonte`, une PR par tâche)

Plan validé par Matteo le 2026-12-21.

Protocole de chaque tâche : branche temporaire depuis `refonte`, tests écrits avec le code, `yarn lint`, `yarn typecheck`, `yarn test`, `yarn build`, app lancée et regardée, `/simplify` puis `/security-review`, PR en français vers `refonte`, CI et check Vercel verts, fusion, retour sur `refonte`, case cochée dans un commit de suivi.

Arrêts pour que Matteo regarde (preview Vercel, en local si elle n'est pas prête) : après les tâches 4, 7 et 11.

1. [x] Nouveau squelette Next App Router + TypeScript + Tailwind + ESLint + Jest (versions vérifiées sur Context7), `.env.example`, ancien code supprimé, CI lint + typage + tests + build — [#2](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/2)
2. [x] Thème Tailwind (couleurs, polices), logo « S ruban rouge » en SVG et `components/ui` (boutons, cartes, squelettes, états d'erreur) — [#3](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/3)
3. [x] `lib/backend.ts` (server-only, `X-Internal-Token`, `X-User-Id`) et `lib/ddragon.ts` ; deux projets Jest (node pour le code serveur, jsdom pour les composants) — [#4](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/4)
4. [x] Auth.js : Discord seul, `proxy.ts`, page `/connexion`, page « Accès non autorisé » qui envoie une demande d'accès, session de 30 jours, accès revérifié toutes les 2 minutes au plus. **Arrêt 1.** — [#5](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/5), correctifs [#6](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/6) et [#7](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/7) ; connexion Discord confirmée par Matteo sur la preview le 2026-12-22
   - Avant : PR backend des demandes d'accès (voir le todo backend), et application OAuth Discord créée par Matteo
5. [x] Page `/admin` : demandes en attente (accepter avec une durée, refuser) et liste d'accès (nom, expiration, retrait), propriétaire seulement — [#10](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/10)
6. [x] Accueil : recherche `Nom#TAG`, 5 recherches récentes (cookie), lien vers les notes du patch — [#12](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/12)
7. [x] Accueil : bloc esport (en direct, prochains matchs, résultats, classement, 6 ligues), masqué si la source ne répond pas, mention Leaguepedia quand elle est la source. — [#14](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/14) ; « International » regroupe aussi First Stand (backend [#20](https://github.com/MatteoPiselli/leagueoflegends-api-backend/pull/20)). Le 2026-12-22 : LFL retirée, LPL et EWC ajoutées, logos aussi avec Leaguepedia ; puis lolesports supprimé : plus de direct ni de classement, Leaguepedia seule source ([#18](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/18), backend [#24](https://github.com/MatteoPiselli/leagueoflegends-api-backend/pull/24)). **Arrêt 2.**
8. [x] Profil : en-tête et Server Action « Mettre à jour » — [#19](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/19). Essayé dans le navigateur avec un faux backend ; reste à voir avec l'API Riot réelle (backend de Matteo, preview)
   - [x] Barre du haut du profil : logo vers l'accueil, recherche `Nom#TAG` compacte, « Gérer les accès » (propriétaire) et déconnexion
   - [x] Lecture du joueur (`features/profile/queries.ts`, `GET /api/summoners/by-riot-id/…`), réponse vérifiée avant affichage
   - [x] En-tête : icône Data Dragon, Riot ID, niveau, « Mis à jour il y a … », sous `<Suspense>` avec son squelette
   - [x] États : joueur introuvable, Riot qui limite, service qui ne répond pas (la barre du haut reste)
   - [x] Server Action « Mettre à jour » (`POST /api/summoners/:puuid/refresh`) : bouton désactivé pendant l'envoi, message si le profil a moins de 2 minutes, redirection si le joueur a changé de Riot ID
   - [x] Tests, `docs/ecrans.md` et `docs/architecture.md`, essai dans le navigateur
9. [x] Profil : ranked, champions par file, maîtrises, performance par rôle, « Joué avec » — [#22](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/22). Essayé dans le navigateur avec un faux backend ; reste à voir avec l'API Riot réelle (backend de Matteo, preview)
   - [x] Retours de Matteo : emblèmes de rang et écussons de maîtrise du jeu, bannières, portraits agrandis, icône des coéquipiers, niveau sur l'icône, « Toutes » sur toutes les files (essayé dans le navigateur avec un faux backend)
   - [x] Choix de la file dans l'adresse (`?file=solo|flex|normal`, toutes par défaut) et sélecteur de file au-dessus des colonnes
   - [x] Lectures du backend par section (`/ranked`, `/masteries`, `/insights`, `/champion-stats`), réponses vérifiées, `/champion-stats` après `/insights` pour ne pas demander deux fois les mêmes matchs à Riot
   - [x] Cartes « Classé Solo/Duo » et « Classé Flex » (rang en français, LP, V/D, winrate, « Non classé »)
   - [x] Carte « Champions » (5 plus joués de la file ; Solo/Duo quand « Toutes » est choisi, le backend n'ayant pas de total toutes files)
   - [x] Cartes « Performance par rôle » et « Joué avec » (lien vers le profil du coéquipier)
   - [x] Carte « Maîtrises » (top 3, images Data Dragon)
   - [x] Un `<Suspense>` et un squelette par carte, état vide et état d'erreur par carte
   - [x] Tests, `docs/ecrans.md` et `docs/architecture.md`, essai dans le navigateur
   - [x] « Joué avec », choix de Matteo du 2026-12-23 ([#31](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/31), avec la PR backend [#29](https://github.com/MatteoPiselli/leagueoflegends-api-backend/pull/29)) : avec « Toutes » la carte porte sur 40 matchs et son en-tête dit « Toutes files » sans nombre de matchs (retour de Matteo : pas de « 40 matchs ») ; textes et `docs/ecrans.md` disent que « Toutes » réunit Solo/Duo, Flex et Normal, sans ARAM ni Arena, et que l'icône est celle du dernier match connu du coéquipier ; retours suivants de Matteo : plus de nombre de matchs dans aucun en-tête de carte, portrait de champion d'un match en 40 px
10. [x] Profil : résumé, matchs groupés par jour, LP par match quand il est certain — [#28](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/28). Essayé dans le navigateur avec un faux backend ; reste à voir avec l'API Riot réelle (backend de Matteo, preview)
   - [x] « Charger plus de matchs », demande de Matteo du 2026-12-23 — [#32](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull)
     - [x] Longueur de la liste dans l'adresse (`?matchs=`, 10 par clic, 100 au plus), passée au backend (`count`), `hasMore` lu
     - [x] Lien « Charger plus de matchs » : la page ne remonte pas, la liste reste pendant le chargement
     - [x] Lecture plus longue en échec : les matchs déjà affichés restent, avec la raison et un lien pour réessayer
     - [x] Tests, `docs/ecrans.md` et `docs/architecture.md`, essai dans le navigateur avec un faux backend
     - [x] PR vers `refonte`, liée à celle du backend : fusionnée le 2026-12-23
   - [x] Total de LP du jour par groupe de matchs, demande de Matteo du 2026-12-23 — [#35](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/35)
     - [x] `lpGroups` lu dans la réponse des matchs, total du jour calculé depuis les groupes
     - [x] Tests, `docs/ecrans.md` et `docs/architecture.md`
     - [x] Essai sur un serveur de test avec un faux backend : « Aujourd'hui » affiche le total avec un groupe de deux matchs
     - [x] PR vers `refonte`, liée à celle du backend : fusionnée le 2026-12-23
   - [x] Lecture du résumé (`/insights` : moyennes K/D/A et série en cours) et carte « Résumé » (winrate, KDA, CS/min, série)
   - [x] Lecture des matchs (`features/matches`, `GET /api/summoners/:puuid/matches`), réponse vérifiée, après `/insights` pour ne pas demander deux fois les mêmes matchs à Riot
   - [x] Liste des matchs groupés par jour (heure de Paris) avec le bilan V/D du jour ; une partie annulée est listée sans compter
   - [x] Ligne de match : résultat écrit, LP quand le backend les donne, file, durée, date, champion, KDA, CS, vision, objets
   - [x] Sélecteur de file déplacé dans la colonne de droite, entre le résumé et les matchs
   - [x] Squelettes, état vide et état d'erreur ; tests, `docs/ecrans.md` et `docs/architecture.md`, essai dans le navigateur
11. [x] Profil : détail d'un match en une seule vue. Le bouton « Copier le lien du match » et le lien `?match=<id>` sont retirés à la demande de Matteo (2026-12-23). **Arrêt 3.** — [PR #37](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/37), CI et preview Vercel verts
    - [x] Lecture des dix joueurs d'un match (`features/matches/types.ts`) : la liste les porte déjà, aucun appel de plus pour déplier
    - [x] Sorts d'invocateur et runes depuis Data Dragon (`lib/ddragon.ts`), noms en français
    - [x] Bouton qui déplie une ligne (composant client, `aria-expanded`) et vue du détail : deux équipes avec leur score et leur or, champion, sorts, runes, Riot ID en lien, KDA, barre de dégâts, objets
    - [x] Tests, `docs/ecrans.md`, `docs/architecture.md`, décisions, essai sur le banc d'essai
    - [x] Retours de Matteo sur l'arrêt 3 (2026-12-24) — [PR #39](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/39), CI et preview Vercel verts ; backend : PR #35
      - [x] Objets en deux rangées de trois, la relique à droite (ligne de match et détail)
      - [x] CS par minute et « % KP » (ligne de match et détail)
      - [x] Rang de chaque joueur sous son nom : action serveur au premier dépliage, lu sur `GET /api/matches/:matchId/ranks` (backend : PR liée)
      - [x] Tests, `docs/ecrans.md`, `docs/architecture.md`, décisions, essai sur le banc d'essai
    - [x] Retours de Matteo sur la ligne de match (2026-12-24) — [PR #41](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/41), CI et preview Vercel verts
      - [x] Score de vision retiré, CS par minute sous les CS
      - [x] LP du match sur une plaque sombre ; portrait du vis-à-vis direct entre les objets et le bouton
      - [x] Bilan du jour : victoires sur fond bleu, défaites sur fond rouge, LP sur fond bleu ou rouge selon leur signe
      - [x] Tests, `docs/ecrans.md`, décisions, essai sur le banc d'essai
    - [x] Bilan d'un jour en toutes lettres et portrait du vis-à-vis en 40 px, à la demande de Matteo (2026-12-24) — [PR #43](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/43), CI et preview Vercel verts
    - [x] Sorts d'invocateur sur la ligne, icône de la ténacité corrigée, couleurs des mots-clés de l'infobulle, à la demande de Matteo (2026-12-24) — [PR #49](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/49), CI et preview Vercel verts
    - [x] Runes sur la ligne de match et icônes de statistiques dans l'infobulle, à la demande de Matteo (2026-12-24) — [PR #47](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/47), CI et preview Vercel verts
    - [x] Code couleur du KDA et infobulle des objets, à la demande de Matteo (2026-12-24) — [PR #45](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/45), CI et preview Vercel verts
      - [x] KDA coloré en quatre paliers : ligne de match, Résumé, Champions
      - [x] Objets lus sur Data Dragon (`getItems`), description lue en segments de texte (`lib/item-text.ts`)
      - [x] Infobulle au survol et au toucher, sur la ligne de match et dans le détail
      - [x] Tests, `docs/ecrans.md`, `docs/architecture.md`, décisions, essai sur le banc d'essai
12. [x] Responsive (maquette C), accessibilité (44 px, contrastes), écrans passés au unslop, textes passés au humaniser — [PR #52](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/52)
    - Réponses de Matteo du 2026-12-24 : oui à Q1–Q7 ; seule exception, la barre de winrate sous le classement Solo/Duo est retirée
    - [x] Profil sous 1 024 px : une colonne ; en-tête, deux cartes de classement côte à côte et filtres de file toujours visibles ; onglets « Matchs » (défaut : Résumé + liste), « Champions » (Champions, rôles, Joué avec), « Maîtrises » ; onglet dans l'adresse (`?onglet=`)
    - [x] Ligne de match sur téléphone en trois rangées (adversaire en haut à droite), détail en deux rangées par joueur
    - [x] Barre du haut : emblème seul sur téléphone ; filtres de file et de ligue qui défilent ; admin et connexion sans coupure à 375 px
    - [x] Retouches unslop : 7 tailles de texte, graisse 600 au plus, 5 rayons, espacements sur la grille de 4 px, chiffres à largeur fixe ; logo, rubans de l'accueil et « Finder » rouge inchangés
    - [x] Accessibilité : cibles de 44 px, contrastes des éléments non textuels, focus du champ, titre de la page d'erreur, repères
    - [x] Sorts et runes dans l'infobulle (icône et nom), au survol et au doigt
    - [x] Textes passés au humaniser, liste avant/après dans le compte rendu
    - [x] Tests, docs, essai téléphone et ordinateur, revue
13. [x] Passe finale sur les tests, couverture avec seuils en CI, preview Vercel protégée par la connexion, bilan de phase 2 — [PR #54](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/54)
    - [x] Couverture mesurée sur `src/` (`yarn test:coverage`), seuils globaux dans `jest.config.mjs`, vérifiés par la CI (2026-12-24) — [PR #51](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/51)
    - [x] Passe finale sur les tests (2026-12-24) : 1 384 tests, squelettes et petites branches couverts, six tests qui ne prouvaient rien corrigés, deux tests qui dépendaient de l'ordre réparés, seuils relevés à 96 / 97 / 97 / 97
    - [x] Preview Vercel fermée : sans session, l'accueil, un profil, `/admin` et `/connexion` renvoient vers la connexion Vercel (vérifié le 2026-12-24 sur la preview de `refonte`) ; derrière, l'app renvoie elle-même vers `/connexion` (tests de `proxy` et essai local)
    - [x] Correctif trouvé par la passe : dans `/admin`, l'erreur d'un retrait raté revenait après « Annuler » puis « Retirer »
    - [x] Bilan de phase 2 écrit plus bas

Fin de la phase 2 : 13 cases cochées, CI de `refonte` verte, preview protégée par la connexion, bilan écrit ci-dessous. La phase 3 ne démarre que sur demande de Matteo.

## Phase 3 : bascule

Le frontend est fusionné juste après le backend, une fois celui-ci en ligne.

- [x] 1. Préparation (`chore/p3-preparation`) : suivi détaillé, README et adresse de production dans la doc — [PR #58](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/58)
- [x] 2. Matteo : variables Vercel de production (`BACKEND_URL`, `INTERNAL_API_TOKEN`, `OWNER_DISCORD_ID`, `AUTH_SECRET`, `NEXTAUTH_URL`, `AUTH_DISCORD_ID`, `AUTH_DISCORD_SECRET`) et adresse de retour de production ajoutée dans Discord ; `NEXT_PUBLIC_API_URL` laissée telle quelle
- [x] 3. PR finale `refonte` vers `main` ouverte, CI et check Vercel verts — [PR #60](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/60)
- [x] 4. Feu vert de Matteo, fusion (commit de fusion), déploiement de production
- [x] 5. Vérification en prod sans session : tout mène à `/connexion`, console sans erreur, à 375 px et sur ordinateur
- [x] 6. Matteo, vérification en prod avec Discord : accueil, profil, « Mettre à jour », détail d'un match, `/admin`
- [x] 7. Nettoyage : `refonte` retirée de la CI et supprimée, docs et bilan
- [ ] 8. Matteo : retirer de Vercel la `NEXTAUTH_URL` limitée à `refonte`, et de Discord l'adresse de retour de la preview ; après quelques jours sans incident, retirer aussi `NEXT_PUBLIC_API_URL`

Retour arrière : « Instant Rollback » dans Vercel vers le déploiement de `517bf1d`, en même temps que celui du backend.

## Bilan

### Phase 3 (2026-12-26)

- Nouvelle app en production depuis le 2026-12-26 ([PR #60](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/60)), juste après le backend ([PR backend #38](https://github.com/MatteoPiselli/leagueoflegends-api-backend/pull/38)). Matteo l'a essayée connecté et a confirmé que tout marche.
- Vérifié en prod sans session : l'accueil, un profil et `/admin` mènent à `/connexion`, qui s'affiche sans erreur sur ordinateur et à 375 px. `/connexion` a répondu 404 un court instant pendant le changement de déploiement.
- La revue de sécurité avant la bascule a trouvé un défaut : une tabulation dans `callbackUrl` faisait sortir du site un invité déjà connecté. Corrigé avant la mise en ligne ([PR #59](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/59)).
- `refonte` supprimée ; les PR partent désormais de `main` et y reviennent.
- Sans confirmation à ce jour : l'essai sur un vrai téléphone et la demande d'accès déposée par une autre personne.

### Phase 0 (2026-12-21)

- Réorganisation abandonnée annulée. `git restore` laissait les 118 fichiers de destination des renommages (`src/features/`, `src/components/ui/`) en non suivis : vérifiés identiques un à un aux originaux suivis, puis supprimés avec `src/ARCHITECTURE.md`.
- Branche locale `dev` supprimée (même commit que l'ancien `main`, jamais poussée).
- `main` local était en retard de 9 commits sur `origin/main` (README, petits correctifs) : avance rapide avant de créer `refonte`, poussée sur GitHub.
- `yarn build` de `main` passe (Next 12.1.6, Node 22.14), donc CI corrigée : install + build seulement, déclenchée sur `main` et `refonte`, droits en lecture seule. Retirés : les `test -f` sur d'anciens chemins, la recherche de `console.log`, le démarrage du serveur de dev.
- PR [MatteoPiselli/leagueoflegends-api-frontend#1](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/1) ouverte vers `refonte`, liée à [MatteoPiselli/leagueoflegends-api-backend#1](https://github.com/MatteoPiselli/leagueoflegends-api-backend/pull/1) (fusionnée). CI verte sur la PR. Job CI gardé sous le nom `test` pour la phase 2. Variables Vercel inchangées.

### Phase 2 (2026-12-21 au 2026-12-24)

- Les 13 tâches sont faites sur `refonte`, par petites PR : une par tâche, une de suivi pour cocher, et une par série de retours de Matteo.
- L'app est réécrite en Next 16 (App Router), React 19, TypeScript strict et Tailwind 4. Le navigateur n'appelle jamais le backend : tout passe par le serveur Next.
- Écrans livrés : connexion Discord sur invitation, `/admin` (demandes et invités), accueil (recherche, recherches récentes, notes du patch, bloc esport), profil (en-tête, classement, champions, rôles, « Joué avec », maîtrises, résumé, matchs par jour, détail d'un match), le tout utilisable à 375 px.
- Tests : 1 384, tous verts ; couverture de 98,8 % des instructions et 99 % des branches, avec des seuils vérifiés par la CI. La CI lance lint, typage, tests avec couverture et build.
- Écarts avec le plan du 2026-12-21, tous décidés par Matteo : pas de lien magique par e-mail (Discord seul) ; esport par Leaguepedia seule, sans direct ni classement ; pas de « Copier le lien du match » ; pas de relevé automatique des LP (LP d'un match seulement quand il est certain, total par groupe de matchs) ; « Charger plus de matchs » ajouté (10 par clic, 100 au plus).
- Ajouts venus des retours : emblèmes et icônes du jeu, vis-à-vis, runes et sorts sur la ligne de match, infobulle des objets, code couleur du KDA.
- Non vérifié : le toucher sur un vrai téléphone ; `/admin` à l'écran sur téléphone ; la connexion Discord de bout en bout par quelqu'un d'autre que Matteo.
- Réponses de Matteo du 2026-12-24 : un seul mot, « match », à la place de « partie » ; icônes de l'omnivampirisme et de la régénération de PV validées. L'arrêt 2 (accueil) est clos : ses retours sur l'accueil sont faits (PR #16 à #18 et #21).
- La phase 3 (bascule vers `main`) ne démarre que sur sa demande.
