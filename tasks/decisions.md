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
| 2026-12-21 | Phase 2 : une PR par tâche vers `refonte`, fusionnée par Claude quand la CI est verte ; trois arrêts de revue (après connexion, accueil, profil) ; retour sur `refonte` après chaque fusion | [architecture.md](../docs/architecture.md) |
| 2026-12-21 | Pile phase 2 : Next 16.5, React 19.3, Tailwind 4.3, TypeScript 6.0, Jest 30, ESLint 9 ; ancien code supprimé dès la tâche 1 ; CI complète dès la tâche 1 | [architecture.md](../docs/architecture.md) |
| 2026-12-21 | Connexion par Discord seul ; lien magique e-mail reporté (pas de domaine d'envoi) ; remplace la décision « Discord ou lien magique » | [architecture.md](../docs/architecture.md) |
| 2026-12-21 | Session de 30 jours, accès revérifié auprès du backend toutes les 2 minutes au plus | [architecture.md](../docs/architecture.md) |
| 2026-12-21 | Demandes d'accès : une personne non autorisée envoie une demande en se connectant, Matteo l'accepte ou la refuse dans `/admin` ; l'identifiant Discord reste la clé et n'est jamais affiché | [ecrans.md](../docs/ecrans.md) |
| 2026-12-21 | 5 recherches récentes dans un cookie, par navigateur ; remplace `localStorage` | [architecture.md](../docs/architecture.md) |
| 2026-12-21 | Profil à `/summoner/Nom-TAG`, coupé au dernier tiret ; lien de match en `?match=<id>` sur le profil | [architecture.md](../docs/architecture.md) |
| 2026-12-21 | « International » regroupe Worlds et MSI ; « Regarder le stream » pointe vers lolesports.com | [ecrans.md](../docs/ecrans.md) |
| 2026-12-22 | Bloc esport sur Leaguepedia seule : plus de bandeau « En direct », de lien de stream ni de classement ; annule « Regarder le stream » | [ecrans.md](../docs/ecrans.md) |
| 2026-12-21 | Logo « S ruban rouge » dessiné en SVG d'après les maquettes | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | En-tête du profil : barre du haut avec recherche, sans menu de compte ; « Mettre à jour » dit quand recommencer sous 2 minutes et suit un joueur renommé | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Bloc esport : titre « Esport » seul, emblème de chaque ligue dans le sélecteur, logos d'équipe sans fond gris | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Profil : file choisie dans l'adresse (`?file=`), valable pour Champions, rôles et « Joué avec » ; Champions montre Solo/Duo quand « Toutes » est choisi ; pas d'onglets | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Sections du profil : une feature par ressource, assemblées dans `app/` ; `champion-stats` lu après `insights` pour ne pas doubler les appels Riot | [architecture.md](../docs/architecture.md) |
| 2026-12-23 | Profil : emblèmes de rang et écussons de maîtrise du jeu (CommunityDragon), icône de profil des coéquipiers, niveau sur l'icône, « Toutes » compte toutes les files. À la demande de Matteo | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Profil : emblèmes de rang réduits, niveau de maîtrise sur l'écusson, portraits carrés ; « Toutes » sur 40 matchs, sans nombre de matchs dans l'en-tête de Champions. À la demande de Matteo | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Profil : « Toutes » = Solo/Duo + Flex + Normal, sans ARAM ni Arena ; « Joué avec » sur 40 matchs avec « Toutes », en-tête « Toutes files » sans nombre de matchs ; icône d'un coéquipier = son dernier match connu. À la demande de Matteo | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Profil, colonne de droite : résumé en quatre chiffres, file entre le résumé et les matchs, matchs regroupés par jour (heure de Paris) dans le frontend ; partie annulée listée sans compter ; pas de total de LP par jour | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Profil : total de LP dans le bilan d'un jour, seulement quand chaque match classé du jour affiche ses LP ; remplace « pas de total de LP par jour ». À la demande de Matteo | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Profil : aucun en-tête de carte n'écrit le nombre de matchs, le nom de la file seul ; portrait de champion d'un match en 40 px comme dans Champions. À la demande de Matteo | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Profil : « Charger plus de matchs », 10 par clic, 100 au plus, longueur dans l'adresse (`?matchs=`) ; remplace « pas de bouton Charger plus ». À la demande de Matteo | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Profil : titre d'un jour de matchs sans le jour de la semaine (« 20 décembre »), après « Aujourd'hui » et « Hier ». À la demande de Matteo | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Profil : le total de LP d'un jour compte les LP connus par groupe de matchs (`lpGroups`) ; remplace « seulement quand chaque match classé du jour affiche ses LP » ; pas d'estimation par match. À la demande de Matteo | [ecrans.md](../docs/ecrans.md) |
| 2026-12-23 | Profil : détail d'un match déplié dans la liste (deux équipes, sorts, runes, dégâts, objets), plusieurs à la fois ; ni bouton « Copier le lien du match » ni lien `?match=<id>`, à la demande de Matteo (remplace « lien de match en `?match=<id>` » du 2026-12-21) | [ecrans.md](../docs/ecrans.md) |
| 2026-12-24 | Profil, à la demande de Matteo : objets en deux rangées de trois, CS par minute, « % KP », rang de chaque joueur d'un match relevé à la première ouverture du détail puis gardé (file du match, sans LP, sans date affichée) | [ecrans.md](../docs/ecrans.md) |
| 2026-12-24 | Profil, à la demande de Matteo : ligne de match sans score de vision, CS/min sous les CS, LP sur plaque sombre, portrait du vis-à-vis direct ; bilan du jour sur fonds bleu et rouge, LP selon leur signe | [ecrans.md](../docs/ecrans.md) |
| 2026-12-24 | Profil, à la demande de Matteo : bilan d'un jour en toutes lettres (« 3 Victoires », « 1 Défaite ») ; portrait du vis-à-vis en 40 px comme celui du joueur | [ecrans.md](../docs/ecrans.md) |
| 2026-12-24 | Profil, à la demande de Matteo : KDA coloré en quatre paliers partout où il s'affiche ; infobulle complète des objets au survol, d'après Data Dragon | [ecrans.md](../docs/ecrans.md) |
| 2026-12-24 | Ligne de match : runes à gauche des objets ; infobulle d'objet : icône du jeu et couleur par statistique (planche du client, version fixe) | [ecrans.md](../docs/ecrans.md) |
| 2026-12-24 | Ligne de match : sorts d'invocateur à gauche des runes ; infobulle d'objet : passages colorés selon leur sujet (balises de Data Dragon) | [ecrans.md](../docs/ecrans.md) |
| 2026-12-24 | Tâche 12, réponses de Matteo : profil en une colonne sous 1 024 px avec les onglets Matchs / Champions / Maîtrises, onglet dans l'adresse (`?onglet=`), ligne de match en trois rangées sur téléphone, emblème seul dans la barre du haut, retouches (tailles, graisses, rayons, grille de 4 px), infobulle des sorts et des runes ; barre de winrate du classement Solo/Duo retirée ; logo, rubans et « Finder » rouge inchangés | [ecrans.md](../docs/ecrans.md) |
| 2026-12-24 | Un seul fournisseur d'infobulles par liste de matchs (`TipsProvider`) pour les objets, les sorts et les runes ; un seul composant pour dessiner un sort ou une rune (`GameIconSlot`) | [architecture.md](../docs/architecture.md) |
| 2026-12-24 | Couverture des tests mesurée sur `src/` hors fichiers de types, avec quatre seuils globaux deux points sous la mesure ; la CI lance `yarn test:coverage` et échoue si la couverture recule | [architecture.md](../docs/architecture.md) |
| 2026-12-24 | Un seul mot dans l'interface : « match », plus « partie » (sauf « Partie rapide », nom de la file chez Riot) | [ecrans.md](../docs/ecrans.md) |
| 2026-12-24 | Phrase sur les LP retirée sous la liste des matchs ; icône du jeu devant chaque poste de « Performance par rôle » (CommunityDragon, fichiers nommés par poste) | [ecrans.md](../docs/ecrans.md) |
| 2026-12-26 | Bascule faite, `refonte` supprimée, PR vers `main` ; connexion Discord en production et en local seulement, pas sur les previews | [architecture.md](../docs/architecture.md) |
