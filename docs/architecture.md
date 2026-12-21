# Architecture frontend

Voir aussi : [ecrans.md](ecrans.md) (écrans et design). Accès et esport sont décrits côté backend : `leagueoflegends-api-backend/docs/acces.md` et `docs/esport.md`.

## État avant la refonte (audit du 2026-12-21)

Ce code a été supprimé de `refonte` à la tâche 1 de la phase 2 ; il tourne encore sur `main` jusqu'à la bascule.

Next 12.1.6 (Pages Router), React 18.1, JavaScript/JSX, Tailwind 3.4, tout le fetch côté client.

```mermaid
flowchart TD
  P[pages/index.jsx] --> UPD1[usePlayerData #1]
  CH[features/champions] --> UPD2[usePlayerData #2]
  PR[features/core/Profile] --> UPD3[usePlayerData #3]
  UPD1 --> H[hooks/data/* : fetch + URL recopiée]
  UPD2 --> H
  UPD3 --> H
  H --> API[Backend Express]
  APP[_app.jsx] --> CC[ChampionContext → Data Dragon]
```

Problèmes majeurs : trois instances indépendantes de `usePlayerData` (« Update » sans effet), pas de client API central, `alert()` pour les erreurs, doublons de même nom, 47 barrels, aucun breakpoint, pas de TypeScript ni de tests, CI toujours en échec. La réorganisation non commitée sur `dev` est abandonnée.

## Cible

Réécriture complète sur la branche `refonte` : nouveau squelette Next (App Router), TypeScript, Tailwind. Versions : Next 16.5, React 19.3, Tailwind 4.3 (thème écrit en CSS avec `@theme`, sans `tailwind.config.js`), TypeScript 6.0, Jest 30 avec Testing Library, ESLint 9. Le navigateur n'appelle jamais le backend : tout passe par le serveur Next.

```
src/
  app/
    layout.tsx                          # police, fond, providers
    (auth)/connexion/page.tsx           # seule page visible sans session
    (auth)/acces/page.tsx               # « Accès non autorisé », envoie la demande d'accès
    (app)/layout.tsx                    # exige une session valide
    (app)/page.tsx                      # accueil : recherche + esport
    (app)/summoner/[riotId]/page.tsx    # profil, ex. /summoner/Kazuya-EUW
    (app)/admin/page.tsx                # liste d'accès, propriétaire seulement
    api/auth/[...nextauth]/route.ts     # Auth.js
  auth.ts                               # config Auth.js (Discord)
  proxy.ts                              # redirige vers /connexion sans session (ex-middleware.ts, renommé par Next 16)
  components/ui/                        # composants génériques (états, boutons, squelettes)
  features/
    search/ profile/ ranked/ matches/ masteries/ champion-stats/ insights/ esport/ admin/
      components/ · actions.ts · queries.ts · types.ts      # 2 niveaux maximum
  lib/
    backend.ts                          # appels serveur au backend (X-Internal-Token), server-only
    ddragon.ts                          # version du patch + URL d'images
    i18n/fr.ts                          # textes de l'interface
tests/                                  # même arborescence que src/
```

```mermaid
flowchart LR
  B[Navigateur] --> MW[proxy.ts : session ?]
  MW -- non --> LOGIN[/connexion]
  MW -- oui --> RSC[Server Components]
  RSC --> LB[lib/backend.ts]
  LB -->|X-Internal-Token| API[Backend Express]
  B -- « Mettre à jour » --> SA[Server Action]
  SA --> LB
  SA --> RV[revalidatePath]
  RSC --> DD[lib/ddragon.ts → Data Dragon]
```

### Règles

- Les données du profil sont chargées par des Server Components, **un `<Suspense>` par section** (ranked, matchs, maîtrises, stats, résumé) : chaque bloc a son squelette de chargement et ne bloque pas les autres.
- « Mettre à jour » est une Server Action : elle force le rafraîchissement côté backend puis revalide la page.
- `lib/backend.ts` est marqué `server-only` ; l'URL et le secret du backend ne sont jamais envoyés au navigateur.
- Une feature n'importe pas une autre feature ; ce qui est partagé va dans `components/ui` ou `lib/`.
- Erreurs affichées par un composant (`error.tsx` par segment et états d'erreur par section), jamais par `alert()`.
- Textes en français dans `lib/i18n/fr.ts`, sans bibliothèque i18n.
- Mobile d'abord : une colonne, deux à partir de `lg`. Couleurs et espacements dans le thème Tailwind.
- Historique des 5 dernières recherches dans un cookie, propre à chaque navigateur.
- Adresse du profil : `/summoner/Nom-TAG`. Le Riot ID est coupé au dernier tiret, parce qu'un tag ne contient jamais de tiret alors qu'un nom peut en contenir.
- Lien d'un match : `/summoner/Nom-TAG?match=<id>`. Le profil s'ouvre avec ce match déplié ; il n'y a pas de page de match.
- Session Auth.js de 30 jours, sans base de données côté Next. L'accès est revérifié auprès du backend (`POST /internal/access/check`) à la connexion, puis au plus une fois toutes les 2 minutes : un accès retiré ou expiré est coupé en 2 minutes au pire.
- Aucune variable d'environnement n'est préfixée par `NEXT_PUBLIC_`. L'URL du backend est dans `BACKEND_URL`.
- Les tests vivent dans `tests/`, écrits dans la même PR que le code testé. La CI lance lint, typage, tests et build.

### Versions et Node

Node 22 (`engines`), lu par la CI dans `package.json`. ESLint reste en version 9 : ESLint 10 tire une dépendance qui exige Node 22.18, et le poste de développement est en 22.14. TypeScript reste en 6.0 : `eslint-config-next` 16.5 n'accepte pas TypeScript 7.

`yarn typecheck` lance `next typegen` avant `tsc` : les types de routes sont générés, pas commités, et la CI part d'un clone propre.

### Vercel

`vercel.json` fixe la région `cdg1` (Paris), comme le backend. Sans elle, les fonctions tourneraient à Washington et chaque section de page ferait un aller-retour transatlantique vers le backend.

## Plus tard

- Lien magique par e-mail pour les personnes sans Discord. Reporté le 2026-12-21 : sans domaine d'envoi vérifié, Resend n'envoie qu'à l'adresse du compte, et Brevo réécrit l'expéditeur avec une adresse qui a l'air fausse. Il faudra un domaine, un service d'envoi (Resend) et une base pour les jetons de vérification (adaptateur Auth.js). Le backend sait déjà gérer des accès de type `email`.

## Décisions

- 2026-12-21 : Réécriture complète sur `refonte` avec un nouveau squelette Next ; la réorganisation non commitée et la branche locale `dev` sont abandonnées.
- 2026-12-21 : App Router, TypeScript, Server Components avec streaming, Server Action pour « Mettre à jour » ; pas de TanStack Query.
- 2026-12-21 : App privée : Auth.js (Discord + lien magique e-mail), toutes les pages derrière une session.
- 2026-12-21 : Interface entièrement en français, textes centralisés.
- 2026-12-21 : PR depuis des branches temporaires vers `refonte`, bascule unique vers `main`.
- 2026-12-21 : Phase 2 en une PR par tâche, fusionnée par Claude quand la CI est verte, avec trois arrêts de revue pour Matteo (après la connexion, l'accueil et le profil).
- 2026-12-21 : Next 16.5, React 19.3, Tailwind 4.3, TypeScript 6.0, Jest 30, ESLint 9. Ancien code supprimé dès la tâche 1, CI complète dès la tâche 1.
- 2026-12-21 : Connexion par Discord seul ; le lien magique est reporté (voir « Plus tard »). Remplace « Discord + lien magique e-mail ».
- 2026-12-21 : Session de 30 jours, accès revérifié toutes les 2 minutes au plus.
- 2026-12-21 : Recherches récentes dans un cookie plutôt que dans `localStorage`.
- 2026-12-21 : Profil coupé au dernier tiret ; lien de match en paramètre `?match=` du profil.
- 2026-12-22 : `proxy.ts` à la place de `middleware.ts`, convention dépréciée par Next 16.
- 2026-12-22 : Région Vercel `cdg1`, comme le backend.

## Questions ouvertes

- Version d'Auth.js : la v5 n'existe qu'en bêta (`next-auth@beta`, 5.0.0-beta.32 le 2026-12-21), la v4 est la version stable. À trancher à la tâche 4 avec la doc Auth.js (Context7).
