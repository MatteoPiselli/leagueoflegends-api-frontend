# SummonerFinder, frontend

SummonerFinder est un site de statistiques League of Legends pour les joueurs du serveur EUW. On cherche un joueur par son Riot ID (`Nom#TAG`) et on voit son classement, ses champions et ses derniers matchs.

L'app est privée. Elle utilise une clé Riot personnelle, que Riot n'autorise pas pour un site public, donc on y entre sur invitation, avec un compte Discord. Elle est en ligne sur https://leagueoflegends-api-frontend.vercel.app.

Le projet est réparti dans deux dépôts :

| Dépôt | Rôle |
|---|---|
| `leagueoflegends-api-frontend` (celui-ci) | les écrans, la connexion Discord et le serveur Next |
| [`leagueoflegends-api-backend`](https://github.com/MatteoPiselli/leagueoflegends-api-backend) | l'API Express, qui interroge Riot et Leaguepedia et garde les réponses dans MongoDB |

## Ce que fait l'app

| Écran | Adresse | Contenu |
|---|---|---|
| Connexion | `/connexion` | bouton Discord ; une personne qui n'est pas invitée dépose une demande d'accès |
| Suite de la demande | `/acces` | dit si la demande est envoyée, déjà acceptée, ou si l'accès a pris fin |
| Accueil | `/` | recherche, 5 recherches récentes, lien vers les notes du patch, matchs esport à venir et résultats par ligue |
| Profil | `/summoner/Nom-TAG` | tout ce qui concerne un joueur, décrit plus bas |
| Administration | `/admin` | demandes à accepter ou refuser et liste des invités, pour le propriétaire seulement |

Le profil d'un joueur contient :

- son rang en Solo/Duo et en Flex, et ses 3 meilleures maîtrises ;
- un résumé de ses 20 derniers matchs (winrate, KDA, CS par minute, série en cours) ;
- ses champions les plus joués, ses résultats par rôle et les joueurs avec qui il joue souvent ;
- ses matchs regroupés par jour, de 20 à 100, avec les LP gagnés ou perdus quand ils sont certains ;
- le détail d'un match, déplié dans la liste : les dix joueurs, leur rang, leurs objets, leurs runes et leurs dégâts.

Un filtre limite les matchs à Solo/Duo, Flex ou Normal. L'ARAM et les modes temporaires ne sont pas comptés. Le bouton « Mettre à jour » relit le joueur chez Riot, au plus une fois toutes les 2 minutes.

L'interface est en français et s'utilise sur ordinateur comme sur téléphone.

## Comment ça marche

```mermaid
flowchart LR
  N[Navigateur] --> S[Serveur Next]
  S <-->|connexion| D[Discord]
  S -->|jeton interne| B[Backend Express]
  B --> DB[(MongoDB)]
  B --> R[API Riot EUW]
  B --> L[Leaguepedia]
  S --> DD[Data Dragon]
```

Le navigateur n'appelle jamais le backend. Les pages sont construites par le serveur Next (Server Components), qui ajoute un jeton secret à chaque appel. Chaque section du profil se charge séparément, avec son squelette.

La session est un cookie chiffré de 30 jours. Le serveur Next redemande au backend si la personne a toujours accès, au plus une fois toutes les 2 minutes.

## Ce que l'app utilise

| Service | Usage |
|---|---|
| Backend SummonerFinder | données des joueurs, calendrier esport, liste d'accès |
| Discord (OAuth) | connexion ; seuls l'identifiant, le nom d'utilisateur et l'avatar sont lus |
| [Data Dragon](https://ddragon.leagueoflegends.com) | noms français et images des champions, objets, sorts et runes, numéro du patch |
| [CommunityDragon](https://raw.communitydragon.org) | emblèmes de rang, écussons de maîtrise, icônes de rôle et de statistiques |
| [Leaguepedia](https://lol.fandom.com) | logos des équipes et des ligues ; les matchs viennent du backend |
| Vercel | hébergement, fonctions à Paris |

Pile : Next 16 (App Router), React 19, TypeScript 6, Tailwind CSS 4, Auth.js v4 (`next-auth`). Tests avec Jest 30 et Testing Library.

## Démarrer en local

Il faut Node 22, yarn et le backend lancé à côté sur le port 3000.

```bash
yarn install
cp .env.example .env.local   # puis remplir les valeurs
yarn dev                     # http://localhost:3001
```

| Variable | Rôle |
|---|---|
| `BACKEND_URL` | adresse du backend, `http://localhost:3000` en local |
| `INTERNAL_API_TOKEN` | secret partagé avec le backend, 32 caractères minimum, la même valeur des deux côtés |
| `OWNER_DISCORD_ID` | identifiant Discord du propriétaire |
| `AUTH_SECRET` | secret qui chiffre le cookie de session, 32 caractères minimum |
| `NEXTAUTH_URL` | adresse publique de l'app, `http://localhost:3001` en local |
| `AUTH_DISCORD_ID`, `AUTH_DISCORD_SECRET` | application OAuth Discord |

L'application Discord doit autoriser l'adresse de retour `<NEXTAUTH_URL>/api/auth/callback/discord`. Aucune variable n'est envoyée au navigateur.

## Scripts

| Commande | Effet |
|---|---|
| `yarn dev` | serveur de développement, port 3001 |
| `yarn build` puis `yarn start` | build de production, servi sur le port 3001 |
| `yarn lint` | ESLint |
| `yarn typecheck` | types de routes Next, puis TypeScript |
| `yarn test` | tests Jest : code serveur dans Node, composants dans jsdom |
| `yarn test:coverage` | les mêmes tests avec les seuils de couverture, comme la CI |

## Organisation du code

```
src/
  app/            pages, layouts et route d'Auth.js
  features/       un dossier par sujet (search, profile, matches, esport, admin…)
  components/ui/  composants communs
  lib/            appels au backend, session, images du jeu, textes (i18n/fr.ts)
  proxy.ts        renvoie vers /connexion sans session
  auth.ts         configuration d'Auth.js
tests/            même arborescence que src/
docs/             conception
tasks/            suivi du projet : tâches, décisions, leçons
```

Une feature n'en importe pas une autre. Dans chacune, `queries.ts` lit le backend, `actions.ts` contient les Server Actions et `types.ts` vérifie la forme des réponses.

## Mise en ligne

Une PR vers `main` lance la CI (lint, typage, tests avec couverture, build). Vercel met en production chaque fusion dans `main`. La connexion Discord ne fonctionne pas sur les previews de PR : un parcours connecté s'essaie en local.

## Pour aller plus loin

- [docs/architecture.md](docs/architecture.md) : règles du code, connexion, chargement du profil, appels au backend
- [docs/ecrans.md](docs/ecrans.md) : design et comportement de chaque écran
- [Accès](https://github.com/MatteoPiselli/leagueoflegends-api-backend/blob/main/docs/acces.md) et [données esport](https://github.com/MatteoPiselli/leagueoflegends-api-backend/blob/main/docs/esport.md), dans le dépôt backend

SummonerFinder n'est pas affilié à Riot Games. Les données esport viennent de Leaguepedia, sous licence CC BY-SA 3.0.
