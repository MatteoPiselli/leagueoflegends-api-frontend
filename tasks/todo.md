# Frontend — todo

Conception : [architecture.md](../docs/architecture.md) et [ecrans.md](../docs/ecrans.md). Accès et esport : `leagueoflegends-api-backend/docs/acces.md` et `esport.md`.

## Phase 0 : socle (PR ouverte, en revue)

- [x] Annuler la réorganisation non commitée (`git restore --staged .` puis `git restore .`), garder `docs/` et `tasks/`
- [x] Revenir sur `main` et supprimer la branche locale `dev`
- [x] Créer la branche `refonte` depuis `main` et la pousser
- [x] Branche `chore/phase-0-socle` depuis `refonte`, commiter `docs/` et `tasks/`
- [x] `/simplify` puis `/security-review`, commit, PR `chore/phase-0-socle` vers `refonte`, en français

## Phase 2 : réécriture frontend (sur `refonte`, une PR par tâche)

- [ ] Nouveau squelette Next App Router + TypeScript + Tailwind + ESLint + Jest (versions vérifiées sur Context7), `.env.example`
- [ ] Thème Tailwind (couleurs, polices) et `components/ui` (boutons, cartes, squelettes, états d'erreur)
- [ ] `lib/backend.ts` (server-only, `X-Internal-Token`) et `lib/ddragon.ts`
- [ ] Auth.js : Discord, lien magique e-mail (Resend), `middleware.ts`, page `/connexion`
- [ ] Page `/admin` : liste d'accès (ajout, expiration, retrait), propriétaire seulement
- [ ] Accueil : recherche `Nom#TAG`, 5 recherches récentes, lien vers les notes du patch
- [ ] Accueil : bloc esport (en direct, prochains matchs, résultats, classement, 6 ligues), masqué si la source ne répond pas
- [ ] Profil : en-tête et Server Action « Mettre à jour »
- [ ] Profil : ranked, champions par file, maîtrises, performance par rôle, « Joué avec »
- [ ] Profil : résumé, matchs groupés par jour, LP par match quand il est certain
- [ ] Profil : détail d'un match en une seule vue, « Copier le lien du match »
- [ ] Responsive (maquette C), accessibilité (44 px, contrastes), textes passés au humaniser
- [ ] Tests Jest + Testing Library, CI lint + typage + tests + build, preview Vercel protégée par la connexion

## Phase 3 : bascule

- [ ] PR finale `refonte` vers `main`, fusionnée en même temps que celle du backend
- [ ] Variables Vercel de prod à jour, vérification en prod

## Bilan

### Phase 0 (2026-12-21)

- Réorganisation abandonnée annulée. `git restore` laissait les 118 fichiers de destination des renommages (`src/features/`, `src/components/ui/`) en non suivis : vérifiés identiques un à un aux originaux suivis, puis supprimés avec `src/ARCHITECTURE.md`.
- Branche locale `dev` supprimée (même commit que l'ancien `main`, jamais poussée).
- `main` local était en retard de 9 commits sur `origin/main` (README, petits correctifs) : avance rapide avant de créer `refonte`, poussée sur GitHub.
- `yarn build` de `main` passe (Next 12.1.6, Node 22.14), donc CI corrigée : install + build seulement, déclenchée sur `main` et `refonte`, droits en lecture seule. Retirés : les `test -f` sur d'anciens chemins, la recherche de `console.log`, le démarrage du serveur de dev.
- PR [MatteoPiselli/leagueoflegends-api-frontend#1](https://github.com/MatteoPiselli/leagueoflegends-api-frontend/pull/1) ouverte vers `refonte`, liée à [MatteoPiselli/leagueoflegends-api-backend#1](https://github.com/MatteoPiselli/leagueoflegends-api-backend/pull/1) (fusionnée). CI verte sur la PR. Job CI gardé sous le nom `test` pour la phase 2. Variables Vercel inchangées.
