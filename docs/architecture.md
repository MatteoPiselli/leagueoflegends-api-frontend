# Architecture frontend

Voir aussi : [ecrans.md](ecrans.md) (écrans et design). Accès et esport sont décrits côté backend : `leagueoflegends-api-backend/docs/acces.md` et `docs/esport.md`.

## État actuel (audit du 2026-12-21)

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

Réécriture complète sur la branche `refonte` : nouveau squelette Next (App Router), TypeScript, Tailwind. Le navigateur n'appelle jamais le backend : tout passe par le serveur Next.

```
src/
  app/
    layout.tsx                          # police, fond, providers
    (auth)/connexion/page.tsx           # seule page visible sans session
    (app)/layout.tsx                    # exige une session valide
    (app)/page.tsx                      # accueil : recherche + esport
    (app)/summoner/[riotId]/page.tsx    # profil, ex. /summoner/Kazuya-EUW
    (app)/admin/page.tsx                # liste d'accès, propriétaire seulement
    api/auth/[...nextauth]/route.ts     # Auth.js
  auth.ts                               # config Auth.js (Discord + e-mail)
  middleware.ts                         # redirige vers /connexion sans session
  components/ui/                        # composants génériques (états, boutons, squelettes)
  features/
    search/ profile/ ranked/ matches/ masteries/ champion-stats/ insights/ esport/ admin/
      components/ · actions.ts · queries.ts · types.ts      # 2 niveaux maximum
  lib/
    backend.ts                          # appels serveur au backend (X-Internal-Token), server-only
    ddragon.ts                          # version du patch + URL d'images
    i18n/fr.ts                          # textes de l'interface
```

```mermaid
flowchart LR
  B[Navigateur] --> MW[middleware.ts : session ?]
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
- Historique des 5 dernières recherches dans `localStorage` (composant client).

## Décisions

- 2026-12-21 : Réécriture complète sur `refonte` avec un nouveau squelette Next ; la réorganisation non commitée et la branche locale `dev` sont abandonnées.
- 2026-12-21 : App Router, TypeScript, Server Components avec streaming, Server Action pour « Mettre à jour » ; pas de TanStack Query.
- 2026-12-21 : App privée : Auth.js (Discord + lien magique e-mail), toutes les pages derrière une session.
- 2026-12-21 : Interface entièrement en français, textes centralisés.
- 2026-12-21 : PR depuis des branches temporaires vers `refonte`, bascule unique vers `main`.

## Questions ouvertes

- Versions exactes de Next, Tailwind (3 ou 4) et Auth.js : à vérifier sur Context7 au début de la phase 2.
- Adaptateur Auth.js pour le lien magique : voir `acces.md` côté backend.
