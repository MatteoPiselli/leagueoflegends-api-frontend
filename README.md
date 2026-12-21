# SummonerFinder — frontend

Application privée qui affiche le profil, le classement, les maîtrises et l'historique de matchs d'un joueur League of Legends EUW. Ce dépôt contient le serveur Next ; les données viennent du backend (`leagueoflegends-api-backend`), que seul le serveur Next appelle.

La branche `refonte` porte la réécriture en cours. L'avancement est dans [tasks/todo.md](tasks/todo.md), la conception dans [docs/architecture.md](docs/architecture.md) et [docs/ecrans.md](docs/ecrans.md).

## Pile

Next 16 (App Router), React 19, TypeScript 6, Tailwind CSS 4, Jest 30 avec Testing Library, ESLint 9.

## Démarrage

Il faut Node 22 et yarn.

```bash
yarn install
cp .env.example .env.local   # puis remplir les valeurs
yarn dev                     # http://localhost:3001
```

Le backend doit tourner à côté (port 3000 par défaut) et partager le même `INTERNAL_API_TOKEN`.

## Scripts

| Commande | Rôle |
|---|---|
| `yarn dev` | serveur de développement sur le port 3001 |
| `yarn build` | build de production |
| `yarn start` | sert le build sur le port 3001 |
| `yarn lint` | ESLint |
| `yarn typecheck` | vérification TypeScript |
| `yarn test` | tests Jest (code serveur dans Node, composants dans jsdom) |

## Organisation

```
src/app/         pages et layouts (App Router)
src/components/ui/  composants de base (logo, bouton, carte, squelette, état d'erreur)
src/lib/         code partagé ; les textes de l'interface sont dans lib/i18n/fr.ts
tests/           tests, même arborescence que src/
docs/            conception
tasks/           suivi : todo, décisions, leçons
```
