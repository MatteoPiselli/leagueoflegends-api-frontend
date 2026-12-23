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
| Barre du haut des autres pages | `bar` | `#121215` |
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

### Accueil

D'après la planche « Accueil · recherche et esport » du canevas, la seule de l'accueil : elle est fluide et sert aussi sur mobile.

- En-tête sur fond `hero`, avec le ruban du logo deux fois en décor (opacité 8 % et 12 %), le logo (112 px, 72 px sur mobile), le titre « Retrouve le profil de n'importe quel joueur EUW », la recherche, les recherches récentes et le lien du patch.
- Recherche : un seul champ `Nom#TAG` de 60 px, loupe à gauche, pastille « EUW » à droite (pas de sélecteur de région), bouton « Rechercher » à côté, sous le champ et en pleine largeur sur mobile.
- Un Riot ID incomplet n'ouvre rien : un message dit ce qui manque (le `#` et le tag, un nom trop long, un tag invalide) et le texte saisi reste dans le champ.
- Recherches récentes : « Récents : » puis jusqu'à 5 puces `Nom#TAG`, la plus récente d'abord, qui mènent au profil. Rien avant la première recherche.
- Lien « Patch 16.24 · lire les notes du patch → » vers la page des notes de patch de Riot, dans un nouvel onglet ; le numéro vient de Data Dragon.
- Écarts avec la maquette : la bordure du champ est plus claire (`field-line`, contraste 3:1 sur le fond) ; les puces font 44 px de haut sur mobile ; la maquette n'a ni déconnexion ni accès à `/admin`, placés ici en haut à droite de l'en-tête ; une ligne en pied de page dit que SummonerFinder n'est pas affilié à Riot Games.

### Admin

Les demandes en attente montrent l'avatar et le nom d'utilisateur Discord de la personne. Matteo choisit une durée (7, 30, 90 jours ou jamais) et accepte, ou refuse, ce qui supprime la demande. La liste d'accès montre les mêmes noms, la date d'expiration et un bouton de retrait. L'identifiant Discord, un nombre de 17 à 20 chiffres, reste la clé de l'accès mais n'est affiché nulle part.

La durée proposée d'abord est 30 jours. Refuser se fait en un clic, puisque la personne peut redemander ; retirer un accès en demande deux. Une entrée expirée reste affichée (« Accès terminé le … ») jusqu'à son retrait. Si la file des demandes est pleine, un bandeau le dit. Le propriétaire trouve un lien « Gérer les accès » sur l'accueil ; un invité ne le voit pas, et `/admin` lui répond « introuvable ».

Il n'y a pas de notification : Matteo voit les demandes en ouvrant `/admin`. Une personne refusée peut refaire une demande en se reconnectant. Le nom et l'avatar sont mis à jour à chaque connexion.

### Bloc esport de l'accueil

D'après la planche « Accueil · recherche et esport », sous l'en-tête, sur 1240 px de large. Titre « Esport », sans surtitre, puis le sélecteur de ligue (LEC, LCS, LCK, LPL, LCP, International) qui filtre tout le bloc ; International regroupe Worlds, MSI, First Stand et EWC. Chaque bouton porte l'emblème de sa ligue avant son nom, International un globe. Ces emblèmes sont des fichiers de Leaguepedia dont l'adresse est écrite dans `features/esport/leagues.ts` (le wiki ne les nomme pas de façon régulière) ; ils sont dessinés en blanc par un filtre, parce que plusieurs sont noirs ou bleu nuit. Un emblème qui ne charge pas laisse le nom seul. Sous le sélecteur :

- « Prochains matchs », groupés par jour (« Samedi 17 janvier »), à l'heure de Paris, avec le format (BO3) ;
- « Derniers résultats », avec la date, le score de la série et le perdant atténué.

Les deux cartes sont côte à côte sur ordinateur, l'une sous l'autre quand l'écran est étroit. Il n'y a ni bandeau « En direct » ni classement : Leaguepedia, seule source, ne donne pas le direct (décision du 2026-12-22).

« International » regroupe les quatre ligues `worlds`, `msi`, `first_stand` et `ewc` du backend : leurs matchs sont mêlés par date.

La ligue choisie est dans l'adresse (`/?ligue=lck`) : le sélecteur est fait de liens, le choix survit à un rechargement et se partage. Le bloc se charge après la recherche, avec un squelette au premier affichage, et ne la retarde jamais. Au changement de ligue, l'ancien contenu reste en place jusqu'à l'arrivée du nouveau, et le nom de la ligue cliquée clignote : le focus clavier ne quitte pas le sélecteur.

Ce qui manque n'est pas affiché : une carte sans match est absente, et une ligne « Aucun match annoncé… » remplace les deux si la ligue n'a rien. Si le calendrier ne répond pas du tout, le bloc entier est absent ; si la personne avait choisi la ligue, le sélecteur reste, avec une ligne qui le dit, pour qu'elle puisse en choisir une autre. Quand le backend sert une copie ancienne, une ligne donne sa date, et un match commencé depuis plus de 6 heures n'est plus dans « Prochains matchs ». Un match en cours quitte « Prochains matchs » au rafraîchissement qui suit son début (15 minutes au plus) et revient dans « Derniers résultats » quand Leaguepedia a son score. Un score que la source ne donne pas s'affiche « – ».

Le bloc affiche toujours « Données : Leaguepedia, CC BY-SA 3.0 », en lien : la licence du wiki le demande.

Équipes : le carré montre le logo de l'équipe, sans fond derrière lui, une vignette de 96 px sur `static.wikia.nocookie.net` que le navigateur demande lui-même (`unoptimized`) : cet hébergeur répond 403 à l'optimiseur d'images de Next. Toute autre adresse est refusée à la lecture. Sans logo, ou s'il ne charge pas, le carré montre le sigle sur une pastille grise, et sans sigle des initiales (équipe sans page sur Leaguepedia). Sur téléphone, une ligne de match montre le carré seul (logo ou sigle) ; s'il n'a que des initiales, le nom passe sous le carré. Le perdant d'un match a son logo atténué, comme son nom.

Écarts avec la maquette : elle dessine des sigles, remplacés par les logos à la demande de Matteo. Elle dessine aussi un bandeau « En direct » et une carte « Classement », retirés avec lolesports. Les onglets font 44 px de haut au lieu de 40.

### Profil

L'en-tête montre l'icône du joueur, son Riot ID, son niveau, la date de mise à jour et le bouton « Mettre à jour ».

#### Barre du haut et en-tête (tâche 8)

D'après les planches « A · Tableau de bord (profil) » et « C · Mobile d'abord (profil) ».

- Barre du haut (`components/ui/top-bar.tsx`, fond `bar` `#121215`) : le logo ramène à l'accueil, puis la recherche `Nom#TAG` sur une ligne de 44 px, puis « Gérer les accès » (propriétaire) et « Se déconnecter ». Sous 768 px la recherche passe sur sa propre ligne.
- En-tête du joueur : icône de 88 px (64 px sur téléphone), Riot ID en titre de page avec le tag en gris, étiquette « Niveau 412 », « Mis à jour il y a 3 min » (à l'instant, minutes, heures, jours, puis la date au-delà de 30 jours), bouton rouge « Mettre à jour » à droite, sur toute la largeur sur téléphone.
- Le nom vient de l'adresse et s'affiche tout de suite ; l'icône, le niveau et la date arrivent ensuite, à la place d'un squelette. Une fois le joueur lu, le nom prend l'orthographe de Riot.
- Pendant l'envoi le bouton est désactivé, dit « Mise à jour… » et son icône tourne. Un joueur lu chez Riot il y a moins de 2 minutes n'est pas relu : une ligne sous le bouton dit « Ce profil est à jour » et dans combien de minutes une mise à jour sera possible. Un échec (trop de demandes, service qui ne répond pas) s'affiche au même endroit, en rose.
- Joueur introuvable, trop de demandes ou service en panne : la barre du haut et le nom restent, un message remplace le reste, sans bouton.
- La « date de mise à jour » est celle de la dernière lecture du joueur (nom, icône, niveau) chez Riot ; le classement et les matchs ont leur propre fraîcheur côté backend.
- Écarts avec la maquette : pas de pastille « Ctrl K » (aucun raccourci n'existe) mais un bouton « Rechercher » ; pas de menu de compte, les deux liens sont posés dans la barre comme sur l'accueil ; sur téléphone la recherche reste un champ visible au lieu d'un bouton loupe ; les onglets et les colonnes arrivent avec les tâches 9 à 12.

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
- 2026-12-22 : Accueil : déconnexion et « Gérer les accès » en haut à droite de l'en-tête, absents de la maquette ; bordure du champ de recherche éclaircie pour le contraste.
- 2026-12-22 : Icône Discord à gauche du texte du bouton de connexion : logo officiel non modifié, en blanc, décoratif (le texte nomme déjà Discord).
- 2026-12-21 : Demandes d'accès acceptées ou refusées dans `/admin`, avec nom et avatar Discord ; l'identifiant n'est jamais affiché.
- 2026-12-21 : « Regarder le stream » pointe vers lolesports.com ; « International » regroupe Worlds et MSI.
- 2026-12-22 : « International » regroupe aussi First Stand (demande de Matteo).
- 2026-12-22 : La ligue choisie est dans l'adresse (`?ligue=`), le sélecteur est fait de liens. Sigles d'équipe sans logo pour l'instant.
- 2026-12-22 : Logos d'équipe dans le bloc esport, sur ordinateur et sur téléphone (demande de Matteo à l'arrêt 2) ; le sigle reste en secours. Le sélecteur qui reste affiché quand la ligue choisie ne répond pas est validé.
- 2026-12-21 : Lien de match en `?match=<id>` sur le profil, sans page dédiée.
- 2026-12-21 : Logo dessiné en SVG d'après les maquettes, validé par Matteo au premier arrêt.
- 2026-12-22 : Palette par défaut de Tailwind retirée, seules les couleurs des maquettes sont disponibles. L'ancien `favicon.ico` (ancien logo) est remplacé par `icon.svg`.
- 2026-12-22 : À la demande de Matteo, LFL retirée, LPL et EWC ajoutées, ordre LEC, LCS, LCK, LPL, LCP, International (Worlds, MSI, First Stand, EWC).
- 2026-12-22 : Logos d'équipe aussi avec Leaguepedia, affichés sans l'optimiseur d'images ; sans clé lolesports, aucun logo n'apparaissait.
- 2026-12-22 : À la demande de Matteo, lolesports supprimé, Leaguepedia seule source. Le bandeau « En direct », le lien « Regarder le stream » et le classement disparaissent ; « Prochains matchs » et « Derniers résultats » passent côte à côte ; la mention Leaguepedia est toujours affichée. Annule la décision du 2026-12-21 sur le lien de stream.
- 2026-12-23 : En-tête du profil : barre du haut avec recherche et déconnexion, sans menu de compte ni « Ctrl K » ; « Mettre à jour » dit quand recommencer si le profil a moins de 2 minutes ; un joueur qui a changé de Riot ID est suivi vers sa nouvelle adresse.
- 2026-12-23 : À la demande de Matteo, bloc esport : titre « Esport » seul (plus de surtitre ni de « Côté compétition ») ; chaque ligue du sélecteur porte son emblème, lu sur Leaguepedia et dessiné en blanc, « International » un globe ; les logos d'équipe n'ont plus de pastille grise derrière eux, seul un sigle de remplacement en garde une.

## Questions ouvertes

_Aucune pour l'instant._
