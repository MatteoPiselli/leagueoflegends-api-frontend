# Frontend — décisions

Journal des décisions frontend. Les décisions communes aux deux parties sont dans `leagueoflegends-api-backend/tasks/decisions.md`. Le détail de chaque conception est dans `docs/`.

| Date | Décision | Doc |
|---|---|---|
| 2026-12-21 | Réécriture complète sur `refonte`, nouveau squelette Next ; réorganisation non commitée et branche `dev` abandonnées | [architecture.md](../docs/architecture.md) |
| 2026-12-21 | App Router, TypeScript, Server Components avec streaming, Server Action pour « Mettre à jour » | [architecture.md](../docs/architecture.md) |
| 2026-12-21 | Toutes les pages derrière une session Auth.js (Discord ou lien magique e-mail) | [architecture.md](../docs/architecture.md) |
| 2026-12-21 | Interface en français, textes centralisés dans `lib/i18n/fr.ts` | [architecture.md](../docs/architecture.md) |
| 2026-12-21 | Direction A sur ordinateur, C sur mobile, couleurs actuelles conservées, nouveau logo « S ruban rouge » | [ecrans.md](../docs/ecrans.md) |
| 2026-12-21 | Riot ID en un seul champ `Nom#TAG`, 5 recherches récentes en `localStorage` | [ecrans.md](../docs/ecrans.md) |
| 2026-12-21 | Accueil : recherche, notes du patch et bloc esport ; pas de bloc méta | [ecrans.md](../docs/ecrans.md) |
| 2026-12-21 | Profil : reprises de DPM.lol en V1, détail de match en une vue, LP par match si certain, pas de courbe des LP | [ecrans.md](../docs/ecrans.md) |
