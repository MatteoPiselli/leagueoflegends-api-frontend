# Écrans et design

Maquettes : canevas « SummonerFinder — maquettes de refonte » (https://claude.ai/artifact/33XPUoA1iRc6WyNwNFHpkC). Direction retenue : A sur ordinateur, C sur mobile. B (vitrine) n'est pas retenue.

## Identité

- Logo : le « S » en ruban rouge (artboard « Logo · S ruban rouge » du canevas), emblème et texte « Summoner Finder.gg » sur deux lignes. En dessous de 32 px, l'emblème seul, sans l'ombre du pli et avec un trait plus épais.
- Fond sombre `#0E0E10`, cartes `#16161A`, bordures `#222226`.
- Victoire en bleu, défaite en rose, toujours accompagnées du mot « Victoire » / « Défaite » (la couleur seule ne porte pas l'information, et le rouge de la marque ne signifie pas « défaite »).
- Polices : Space Grotesk (titres, chiffres), Inter (texte).
- Cibles tactiles de 44 px minimum, contrastes AA. Un élément qui n'est pas du texte (bord d'un champ, barre) a un contraste de 3:1 au moins avec ce qui l'entoure.
- Tailles de texte : sept seulement, 12, 13, 14, 16, 18, 22 et 28 px. Le texte courant est en 14 px. Le logo calcule la taille de son texte d'après sa hauteur : il n'est pas sur cette échelle.
- Graisses : 400, 500 et 600. Rien n'est en 700.
- Rayons : 4, 6, 8, 12 et 16 px, plus le rond complet. Un portrait de champion a 8 px à toutes les tailles. Un champ ou un bouton a 12 px, une carte 16 px.
- Espacements, largeurs et hauteurs sur une grille de 4 px. Deux exceptions : les sorts et les runes du détail d'un match font 14 px, pour que deux d'entre eux et leur écart de 4 px aient la hauteur du portrait de 32 px ; la pointe d'une bannière de maîtrise est taillée à 18 px.
- Chiffres à largeur fixe partout (`tabular-nums` sur `body`) : une colonne de nombres reste alignée.
- Icônes au trait : trait de 2, 16 px dans un bouton, 20 px ailleurs.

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
| Bord d'un champ | `field-line` | `#7A6F73` (3,6:1 sur le fond du champ) |
| Barres | `track`, `share` | `#2A2A2F`, `#787882` (3,3:1 sur la piste) |
| Discord | `discord`, `discord-hover` | `#5865F2`, `#4752C4` |
| Blanc | `white` | `#FFFFFF` |

Le rouge de la marque sert à l'action principale et à la sélection. Les polices sont chargées par `next/font` : `font-sans` (Inter) par défaut, `font-display` (Space Grotesk) pour les titres de page et les chiffres. Les titres de carte restent en Inter, comme sur les maquettes.

### Composants de base

Dans `src/components/ui/` : `Logo` (emblème avec ou sans le texte, à plat sous 32 px), `Button` (`primary`, `secondary`, `ghost`, `discord` ; 44 ou 52 px de haut) et `buttonClasses` pour un lien qui a l'allure d'un bouton, `Card`, `Skeleton`, `ErrorState`.

- Le `className` d'un composant sert au placement (largeur, marges). Une autre apparence passe par une variante : sans fusion de classes, deux classes de fond ou de padding se départagent par leur ordre dans le CSS, pas par l'ordre d'écriture.
- `ErrorState` n'a pas de cadre : il se place dans une `Card`, à la place du contenu qui n'a pas pu se charger. Il n'est annoncé aux lecteurs d'écran (`announce`) que s'il suit une action de l'utilisateur. Son titre est un paragraphe dans une carte, qui a déjà le sien. Sur la page d'erreur, qu'il remplit seul, c'est le `h1` (`titleAs="h1"`).
- `PillLink` et `PillNav` (`pill-link.tsx`) : les pastilles d'un filtre gardé dans l'adresse (ligue, file). Pendant que la page demandée charge, le texte de la pastille cliquée clignote et le lien porte `aria-busy`. Les onglets du profil font de même.
- `ChampionIcon` : le portrait d'un champion, avec ses coins de 8 px. L'appelant ne donne que la taille.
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
- Recherche : un seul champ `Nom#TAG` de 60 px, loupe à gauche, pastille « EUW » à droite (pas de sélecteur de région), bouton « Rechercher » à côté, sous le champ et en pleine largeur sur mobile. Quand le champ a le focus, un contour blanc de 2 px l'entoure en entier, loupe et pastille comprises. Le formulaire est un repère de recherche (`role="search"`), sur l'accueil comme dans la barre du haut.
- Un Riot ID incomplet n'ouvre rien : un message dit ce qui manque (le `#` et le tag, un nom trop long, un tag invalide) et le texte saisi reste dans le champ.
- Recherches récentes : « Récents : » puis jusqu'à 5 puces `Nom#TAG`, la plus récente d'abord, qui mènent au profil. Rien avant la première recherche. Les puces ont le fond et le bord des autres contrôles (`raised`, `line-strong`).
- Lien « Patch 16.24 · lire les notes du patch » vers la page des notes de patch de Riot, dans un nouvel onglet ; le numéro vient de Data Dragon. Sa zone de clic fait 44 px de haut, sans que la ligne prenne plus de place.
- « Gérer les accès » et « Se déconnecter » sont dans un `<header>`, hors du `<main>`. Ils restent en haut à droite de l'en-tête rouge sombre : le `<header>` est posé par-dessus, et l'en-tête lui garde sa place.
- Écarts avec la maquette : la bordure du champ est plus claire (`field-line`, contraste 3:1 sur le fond) ; les puces font 44 px de haut à toutes les largeurs ; la maquette n'a ni déconnexion ni accès à `/admin`, placés ici en haut à droite de l'en-tête ; une ligne en pied de page dit que SummonerFinder n'est pas affilié à Riot Games.

### Admin

Les demandes en attente montrent l'avatar et le nom d'utilisateur Discord de la personne. Matteo choisit une durée (7, 30, 90 jours ou jamais) et accepte, ou refuse, ce qui supprime la demande. La liste d'accès montre les mêmes noms, la date d'expiration et un bouton de retrait. L'identifiant Discord, un nombre de 17 à 20 chiffres, reste la clé de l'accès mais n'est affiché nulle part.

La durée proposée d'abord est 30 jours. Refuser se fait en un clic, puisque la personne peut redemander ; retirer un accès en demande deux. Une entrée expirée reste affichée (« Accès terminé le … ») jusqu'à son retrait. Si la file des demandes est pleine, un bandeau le dit. Le propriétaire trouve un lien « Gérer les accès » sur l'accueil ; un invité ne le voit pas, et `/admin` lui répond « introuvable ».

Le logo ramène à l'accueil ; son lien fait 44 px de haut. Sur téléphone, le choix de la durée prend toute la largeur, et les deux boutons de confirmation d'un retrait passent sous le nom.

Il n'y a pas de notification : Matteo voit les demandes en ouvrant `/admin`. Une personne refusée peut refaire une demande en se reconnectant. Le nom et l'avatar sont mis à jour à chaque connexion.

### Bloc esport de l'accueil

D'après la planche « Accueil · recherche et esport », sous l'en-tête, sur 1240 px de large. Titre « Esport » en 22 px, la taille du titre de l'accueil, sans surtitre, puis le sélecteur de ligue (LEC, LCS, LCK, LPL, LCP, International) qui filtre tout le bloc ; International regroupe Worlds, MSI, First Stand et EWC. Chaque bouton porte l'emblème de sa ligue avant son nom, International un globe. Ces emblèmes sont des fichiers de Leaguepedia dont l'adresse est écrite dans `features/esport/leagues.ts` (le wiki ne les nomme pas de façon régulière) ; ils sont dessinés en blanc par un filtre, parce que plusieurs sont noirs ou bleu nuit. Un emblème qui ne charge pas laisse le nom seul. Sous le sélecteur :

- « Prochains matchs », groupés par jour (« Samedi 17 janvier »), à l'heure de Paris, avec le format (BO3) ;
- « Derniers résultats », avec la date, le score de la série et le perdant atténué.

Les deux cartes sont côte à côte sur ordinateur, l'une sous l'autre quand l'écran est étroit. Sous 640 px, les ligues tiennent sur une ligne qui défile sous le doigt, jusqu'aux bords de l'écran, sans barre de défilement. Il n'y a ni bandeau « En direct » ni classement : Leaguepedia, seule source, ne donne pas le direct (décision du 2026-12-22).

« International » regroupe les quatre ligues `worlds`, `msi`, `first_stand` et `ewc` du backend : leurs matchs sont mêlés par date.

La ligue choisie est dans l'adresse (`/?ligue=lck`) : le sélecteur est fait de liens, le choix survit à un rechargement et se partage. Le bloc se charge après la recherche, avec un squelette au premier affichage, et ne la retarde jamais. Au changement de ligue, l'ancien contenu reste en place jusqu'à l'arrivée du nouveau, et le nom de la ligue cliquée clignote : le focus clavier ne quitte pas le sélecteur.

Ce qui manque n'est pas affiché : une carte sans match est absente, et une ligne « Aucun match annoncé… » remplace les deux si la ligue n'a rien. Si le calendrier ne répond pas du tout, le bloc entier est absent ; si la personne avait choisi la ligue, le sélecteur reste, avec une ligne qui le dit, pour qu'elle puisse en choisir une autre. Quand le backend sert une copie ancienne, une ligne donne sa date, et un match commencé depuis plus de 6 heures n'est plus dans « Prochains matchs ». Un match en cours quitte « Prochains matchs » au rafraîchissement qui suit son début (15 minutes au plus) et revient dans « Derniers résultats » quand Leaguepedia a son score. Un score que la source ne donne pas s'affiche « – ».

Le bloc affiche toujours « Données : Leaguepedia, CC BY-SA 3.0 », en lien : la licence du wiki le demande.

Équipes : le carré montre le logo de l'équipe, sans fond derrière lui, une vignette de 96 px sur `static.wikia.nocookie.net` que le navigateur demande lui-même (`unoptimized`) : cet hébergeur répond 403 à l'optimiseur d'images de Next. Toute autre adresse est refusée à la lecture. Sans logo, ou s'il ne charge pas, le carré montre le sigle sur une pastille grise, et sans sigle des initiales (équipe sans page sur Leaguepedia). Sur téléphone, une ligne de match montre le carré seul (logo ou sigle) ; s'il n'a que des initiales, le nom passe sous le carré. Le perdant d'un match a son logo atténué, comme son nom.

Écarts avec la maquette : elle dessine des sigles, remplacés par les logos à la demande de Matteo. Elle dessine aussi un bandeau « En direct » et une carte « Classement », retirés avec lolesports. Les onglets font 44 px de haut au lieu de 40.

### Profil

L'en-tête montre l'icône du joueur, son Riot ID, son niveau, la date de mise à jour et le bouton « Mettre à jour ».

#### Mise en page

D'après les planches « A · Tableau de bord (profil) » pour l'ordinateur et « C · Mobile d'abord (profil) » pour le téléphone.

- À partir de 1 024 px : deux colonnes. À gauche, sur 320 px : le classement, puis Champions, Performance par rôle, Joué avec et Maîtrises. À droite, sur le reste : le résumé, les filtres de file, les matchs. Tout est affiché, il n'y a pas d'onglets.
- Sous 1 024 px : une colonne. Dans l'ordre : l'en-tête, les deux cartes de classement côte à côte, les filtres de file, puis trois onglets. L'en-tête, le classement et les filtres restent visibles sous tous les onglets.
- Onglets : « Matchs » (le résumé et la liste des matchs), ouvert par défaut ; « Champions » (Champions, Performance par rôle, Joué avec) ; « Maîtrises ». Ce sont trois liens de 44 px de haut, sur toute la largeur. Celui qui est ouvert est souligné en blanc et porte `aria-current`.
- L'onglet ouvert est dans l'adresse : `?onglet=champions` ou `?onglet=maitrises`, rien pour « Matchs ». Il survit à un rechargement et se partage. Changer de file garde l'onglet. Changer d'onglet garde la file et la longueur de la liste des matchs. « Charger plus de matchs » garde l'onglet. La page ne remonte pas, et le nom de l'onglet cliqué clignote pendant le chargement.
- Les panneaux des autres onglets restent dans la page, masqués : un écran large les montre tous. Leurs lectures partent donc quel que soit l'onglet.
- La page est écrite dans l'ordre du téléphone, pour qu'un lecteur d'écran y entende les onglets avant leur contenu. Sur ordinateur, le clavier parcourt donc les files et les matchs avant la colonne de gauche.
- Sur téléphone, la ligne de pastilles s'ouvre sur la pastille choisie, même si elle est au bout (« International »).
- Sous 640 px, dans une carte de classement, l'emblème passe au-dessus du texte et les LP sous le rang : une demi-largeur de téléphone est trop étroite pour « Diamant II · 64 LP » sur une ligne. Les filtres de file tiennent sur une ligne qui défile sous le doigt, jusqu'aux bords de l'écran, sans barre de défilement.

#### Barre du haut et en-tête (tâche 8)

D'après les planches « A · Tableau de bord (profil) » et « C · Mobile d'abord (profil) ».

- Barre du haut (`components/ui/top-bar.tsx`, fond `bar` `#121215`) : le logo ramène à l'accueil, puis la recherche `Nom#TAG` sur une ligne de 44 px, puis « Gérer les accès » (propriétaire) et « Se déconnecter ». Sous 768 px la recherche passe sur sa propre ligne. Sous 640 px le logo est son emblème seul, sans « Summoner Finder.gg ».
- En-tête du joueur : icône de 88 px (64 px sur téléphone), Riot ID en titre de page (28 px, 22 px sur téléphone) avec le tag en gris, le niveau dans une pastille posée sur le bas de l'icône, comme dans le jeu, « Mis à jour il y a 3 min » (à l'instant, minutes, heures, jours, puis la date au-delà de 30 jours), bouton rouge « Mettre à jour » à droite, sur toute la largeur sur téléphone.
- Le nom vient de l'adresse et s'affiche tout de suite ; l'icône, le niveau et la date arrivent ensuite, à la place d'un squelette. Une fois le joueur lu, le nom prend l'orthographe de Riot.
- Pendant l'envoi le bouton est désactivé, dit « Mise à jour… » et son icône tourne. Un joueur lu chez Riot il y a moins de 2 minutes n'est pas relu : une ligne sous le bouton dit « Ce profil est à jour » et dans combien de minutes une mise à jour sera possible. Un échec (trop de demandes, service qui ne répond pas) s'affiche au même endroit, en rose.
- Joueur introuvable, trop de demandes ou service en panne : la barre du haut et le nom restent, un message remplace le reste, sans bouton.
- La « date de mise à jour » est celle de la dernière lecture du joueur (nom, icône, niveau) chez Riot ; le classement et les matchs ont leur propre fraîcheur côté backend.
- Écarts avec la maquette : pas de pastille « Ctrl K » (aucun raccourci n'existe) mais un bouton « Rechercher » ; pas de menu de compte, les deux liens sont posés dans la barre comme sur l'accueil ; sur téléphone la recherche reste un champ visible au lieu d'un bouton loupe.

#### File et colonne de gauche (tâche 9)

D'après l'`<aside>` de la planche « A · Tableau de bord (profil) » : une colonne de 320 px, six cartes espacées de 16 px. Sur téléphone, voir « Mise en page ».

- File : quatre pastilles, « Toutes », « Solo/Duo », « Flex », « Normal », dans la colonne de droite entre le résumé et les matchs depuis la tâche 10. Le choix est dans l'adresse (`?file=solo`, rien pour « Toutes ») : il survit à un rechargement et se partage. Il vaut pour les cartes Champions, Performance par rôle et Joué avec, pour le résumé et pour la liste des matchs ; le classement et les maîtrises n'en dépendent pas. « Toutes » réunit Solo/Duo, Flex et Normal et rien d'autre : l'ARAM, l'Arena et les modes temporaires ne sont comptés nulle part sur le profil.
- Chaque carte calculée sur des matchs dit de quelle file elle parle à droite de son titre : « Toutes files », « Solo/Duo », « Flex » ou « Normal », sans nombre de matchs. Le backend compte les 20 derniers matchs de la file, moins les parties annulées ; avec « Toutes », Champions et Joué avec portent sur 40 matchs au lieu de 20.
- Classé Solo/Duo : emblème du palier de 56 px (celui du jeu, lu sur CommunityDragon), « Or I · 64 LP », « 142 V · 121 D · 54 % » sur la saison. La part de victoires est écrite, aucune barre ne la dessine. Maître et au-dessus s'écrivent sans division (« Maître · 312 LP »).
- Classé Flex : une ligne, l'emblème en 36 px, « Platine I · 12 LP » et « 18 V · 14 D ».
- Un joueur sans classement dans une file : l'emblème « sans rang » du jeu et « Non classé » dans la carte de cette file.
- Champions : les 5 plus joués, portrait Data Dragon de 40 px, nom en français, « 3,8 KDA · 8,1 CS/min », winrate et nombre de matchs. Un joueur jamais mort a « KDA parfait ». Le portrait est agrandi de 14 % dans son cadre : l'image de Riot porte une bordure sombre, qui tombe ainsi hors champ. Avec « Toutes », la carte compte les 40 derniers matchs de Solo/Duo, Flex et Normal réunis ; chaque champion garde son nombre de matchs.
- Performance par rôle : les cinq postes (Top, Jungle, Mid, ADC, Support), chacun avec l'icône dorée du jeu (20 px, CommunityDragon) devant son nom, les postes joués d'abord, du plus joué au moins joué. La barre grise donne la part des matchs à ce poste, parmi ceux qui en ont un ; elle ne dit rien du winrate, écrit à droite. Un poste non joué reste affiché avec « 0 match » et « – ».
- Joué avec : les joueurs retrouvés au moins deux fois dans la même équipe (5 au plus), chacun en lien vers son profil (sans lien si son nom n'est pas un Riot ID que la recherche accepte), avec le nombre de matchs ensemble, le winrate commun et, dessous, le bilan « 5 V · 3 D ». Chacun a l'icône de profil de son dernier match connu du backend, quelle que soit la file : la même icône sous les quatre filtres. Ce n'est pas forcément celle du jour, Riot n'est pas interrogé pour elle. L'initiale du nom la remplace quand aucun match connu n'en porte.
- Les lignes de Champions, de Performance par rôle et de Joué avec ont la même hauteur minimale, 44 px, et le même écart, 4 px.
- Winrate : bleu au-dessus de 50 %, rose en dessous, blanc à 50 %, « – » en gris sans match. Le chiffre est toujours écrit : la couleur ne porte pas l'information.
- Chargement : chaque carte a son squelette et arrive dès que sa lecture répond. Les lignes d'un squelette ont la hauteur et l'écart de la vraie liste : la carte ne change pas de taille à l'arrivée des données (cinq lignes pour Champions, cinq pour les rôles ; « Joué avec » en prévoit trois, la liste peut en avoir jusqu'à cinq). Changer de file fait clignoter la pastille choisie, puis remet en squelette les trois cartes qui en dépendent.
- Carte vide : une phrase (« Aucun match récent dans cette file. », « Aucun rôle joué sur ces matchs. », « Personne n'a joué deux fois avec ce joueur sur ces matchs. », « Aucune maîtrise pour le moment. »).
- Carte en échec : « Trop de demandes pour le moment », « Cette section n'a pas pu être chargée » ou « Riot ne trouve plus ce joueur », dans la carte ; les autres cartes restent. Le classement en échec tient en une carte « Classement ».
- Maîtrises : trois bannières (un rectangle taillé en pointe vers le bas), avec le portrait du champion (le même carré arrondi que dans la carte Champions), l'écusson de son niveau de maîtrise (celui du jeu : un sans niveau sous 4, un par niveau de 4 à 9, le plus haut à partir de 10) et le niveau en chiffre en bas à droite de l'écusson, son nom et ses points (« 412 k points », « 1,3 M points »). Un champion que Data Dragon ne connaît pas garde sa bannière, avec un carré gris à la place du portrait et le nom « Champion inconnu ».
- Écarts avec la maquette : les titres de carte gardent le style des cartes de l'app (16 px, sans capitales) ; l'emblème du jeu remplace la pastille de rang de la maquette ; le sous-titre fixe « 20 derniers matchs » devient le nom de la file ; la maquette ne dessine ni « Non classé », ni carte vide, ni chargement, ni échec. Les onglets (Aperçu, Matchs, Champions) de la maquette A ne changent rien : ils ne sont pas repris sur ordinateur. La barre de winrate de la carte Solo/Duo est retirée à la demande de Matteo.

#### Colonne de droite (tâche 10)

D'après la `<section>` de droite de la planche « A · Tableau de bord (profil) » : elle prend la largeur qui reste à côté de la colonne de gauche (560 px au moins, sinon elle passe dessous), ses blocs espacés de 16 px.

- Résumé : une carte « Résumé », avec à droite du titre le nom de la file (« Solo/Duo »). Quatre chiffres en Space Grotesk 22 px, sur quatre colonnes (deux sous 640 px) : le winrate et « 11 V · 9 D » ; le KDA moyen et les moyennes « 6,2 / 4,1 / 6,5 » (« Parfait » sans aucune mort) ; les CS par minute et le poste le plus joué (« Mid surtout ») ; la série en cours, « 3 V » en bleu ou « 2 D » en rose, un tiret sans match.
- File : les quatre pastilles, sous le résumé.
- Matchs : les 20 derniers de la file d'abord, du plus récent au plus ancien, regroupés par jour de fin en heure de Paris. Chaque jour a son titre (« Aujourd'hui », « Hier », puis le jour et le mois sans le jour de la semaine, « 17 janvier ») et à droite son bilan en toutes lettres : « 3 Victoires » sur fond bleu, « 1 Défaite » sur fond rouge, puis le total de LP du jour (« +27 LP », Solo/Duo et Flex ensemble), sur fond bleu s'il est positif, rouge s'il est négatif, gris s'il est nul. Ce total n'est écrit que si les LP de chaque match classé du jour, parties annulées à part, sont connus : par match, ou par groupe de matchs du même jour quand plusieurs parties séparent deux relevés de LP (ces lignes-là n'affichent pas de LP, seul le total est sûr). S'il en manque un, ou si un groupe déborde sur un autre jour, pas de total. Comme le bilan V/D, il porte sur les lignes affichées : le jour le plus ancien de la liste peut être coupé par la limite de 20 matchs.
- Ligne de match, de gauche à droite : le résultat écrit (« Victoire » en bleu sur fond bleu nuit, « Défaite » en rose sur fond bordeaux), les LP quand le backend les donne (« +22 LP », « −18 LP »), sur une plaque sombre pour qu'ils se lisent sur le fond coloré de la ligne, la file, puis « il y a 2 h · 28:14 » ; le portrait du champion en 40 px, comme dans la carte Champions ; « 9 / 2 / 7 », puis le ratio et la part des kills de l'équipe auxquels le joueur a participé (« 8,0 KDA · 62 % KP », « KDA parfait » sans mort ; pas de KP si l'équipe n'a aucun kill ou si les joueurs du match n'ont pas pu être lus) ; les CS et, dessous, leur rythme (« 189 CS », « 7,2/min ») ; les deux sorts d'invocateur du joueur l'un sous l'autre, puis sa rune clé et son arbre secondaire (rien dans un mode sans runes), en 28 px, chacun avec son infobulle, à 12 px des objets ; les objets en 28 px, six en deux rangées de trois, la relique à leur droite, à mi-hauteur, un emplacement vide restant gris ; puis, entre les objets et le bouton, le vis-à-vis direct : « vs » et le portrait du champion adverse au même poste, en 40 px comme celui du joueur. Pas de vis-à-vis dans un mode sans postes (ARAM), si les joueurs du match n'ont pas pu être lus, ou si Riot ne donne ce poste à aucun adversaire ou à plusieurs. Le score de vision n'est pas affiché.
- Match annulé (remake) : la ligne est listée, sur fond neutre, avec « Match annulé » à la place du résultat, sans LP ni ratio. Elle ne compte ni dans le bilan du jour ni dans le résumé ; un jour fait seulement de parties annulées n'a pas de bilan.
- Couleur d'un KDA, partout où il s'écrit (ligne de match, Résumé, Champions) : gris sous 1, blanc de 1 à 3, bleu de 3 à 5, or à partir de 5 et pour un KDA parfait. La couleur suit le chiffre écrit, arrondi au dixième. Seul le ratio est coloré ; « · 62 % KP » reste gris.
- Infobulle d'un objet, sur la ligne de match et dans le détail : au survol (ou au toucher) d'un objet, une carte de 288 px montre son icône, son nom français, son prix (« 3 000 or », rien pour un objet gratuit comme une relique), puis ses statistiques et ses effets, les chiffres et mots-clés en or, le nom des effets en blanc gras. Un passage qui parle d'un type de dégâts ou d'une statistique prend sa couleur du jeu, d'après la balise de Data Dragon : dégâts physiques en orange, dégâts magiques, mana et résistance magique en bleu, puissance en violet, soins et PV en vert, létalité, pénétration d'armure et vol de vie en rouge, dégâts bruts, bouclier et vitesse de déplacement en blanc cassé. Une statistique que le jeu dessine (dégâts d'attaque, létalité, PV, mana, armure…) s'écrit avec l'icône du client à la place du « + », et son chiffre prend la couleur de l'icône ; les autres gardent leur ligne en or. Elle se place au-dessus de l'objet, ou dessous si la place manque, sans jamais sortir de la fenêtre, et disparaît quand le pointeur sort ou que la page défile. Au doigt, un toucher sur l'objet l'ouvre et un toucher ailleurs la ferme. Les textes viennent de Data Dragon, en français. Chaque image d'objet porte son nom pour un lecteur d'écran. Si Data Dragon ne répond pas, les objets restent, sans infobulle.
- Infobulle d'un sort ou d'une rune, sur la ligne de match et dans le détail : la même carte que celle d'un objet, avec l'icône et le nom français, sans prix ni description. Elle s'ouvre au survol et au toucher, et se ferme comme celle d'un objet. Le nom n'est plus dans un `title`, que seule une souris montre ; l'image le garde pour un lecteur d'écran (`alt`). Un emplacement vide n'a pas d'infobulle.
- File d'un match : Riot donne un numéro, l'app nomme les plus courantes (Solo/Duo, Flex, Normal, ARAM, Swiftplay, Clash, Arena, URF) et écrit « Autre mode » pour le reste.
- États : un squelette pour le résumé et un pour la liste ; « Aucun match récent » quand la file est vide ; l'état d'erreur des autres cartes quand la lecture échoue.
- « Charger plus de matchs » : un bouton sur toute la largeur sous la liste, tant qu'il reste des matchs plus anciens. Un clic en ajoute 10, jusqu'à 100. La longueur est dans l'adresse (`?matchs=30`), comme la file : elle survit à un rechargement et se partage. La page ne remonte pas, la liste déjà affichée reste en place pendant le chargement et le bouton écrit « Chargement des matchs… ». Changer de file repart de 20. Si la liste plus longue ne peut pas être lue (Riot qui limite, service qui ne répond pas), les matchs déjà affichés restent quand le backend peut encore les servir, une ligne dit pourquoi et le bouton permet de réessayer ; sinon la carte d'erreur habituelle les remplace. Le résumé et la colonne de gauche ne changent pas : ils restent calculés sur les derniers matchs.
- Écarts avec la maquette : la carte du résumé a un titre et dit sur quoi elle porte, à la place de « Winrate (20) » ; pas de « depuis hier » sous la série (le backend ne donne pas la date de son début) ; sept objets au lieu de six, la relique comprise ; le bouton qui déplie un match est décrit plus bas (tâche 11).
- Ligne de match sous 640 px, en trois rangées. La première : le résultat, les LP, la file et la date à gauche, le portrait du champion, et le vis-à-vis contre le bord droit. La deuxième : le score avec le ratio et le KP, puis les CS. La troisième : les sorts, les runes et les objets. Le bouton qui déplie le match reste à droite, à la hauteur de la première rangée.

#### Détail d'un match (tâche 11)

D'après la ligne dépliée de la planche « A · Tableau de bord (profil) ». La planche mobile n'en dessine pas : sur téléphone, chaque joueur tient en deux rangées, décrites plus bas.

- Bouton : un carré de 44 px au bout de chaque ligne de match, avec un chevron qui se retourne une fois le match déplié. Pour un lecteur d'écran il nomme son match, « Détail du match : Ahri, 9 / 2 / 7 », et dit s'il est déplié. Plusieurs matchs peuvent rester dépliés en même temps. Déplier ne demande rien au serveur, sauf les rangs la première fois (voir plus bas) : les dix joueurs arrivent avec la liste.
- Détail : sous la ligne, dans la même carte, sur le fond de la barre du haut. Les deux équipes l'une sous l'autre, le côté bleu d'abord.
- En-tête d'équipe : « Victoire · côté bleu » en bleu ou « Défaite · côté rouge » en rose, et à droite le score et l'or de l'équipe, « 28 / 14 / 41 · 62,4 k or ». Pour un match annulé, « Partie annulée · côté bleu » en gris.
- Ligne de joueur, de gauche à droite : le portrait du champion en 32 px ; ses deux sorts d'invocateur l'un sous l'autre, puis sa rune clé et son arbre secondaire, en 14 px, chacun avec son infobulle (icône et nom français) ; son Riot ID, en lien de 44 px de haut vers son profil (sans lien si la recherche refuserait ce nom ; « Joueur sans nom » pour un bot, qui n'en a pas), et son rang dessous ; « 9 / 2 / 7 » et « 62 % KP » dessous ; « 189 CS » et « 7,2/min » dessous ; la barre de dégâts aux champions et son chiffre, « 29,4 k » ; ses objets en 20 px, six en deux rangées de trois, la relique à leur droite.
- Ligne de joueur sous 640 px, en deux rangées, les mêmes pour les dix joueurs. La première : le portrait, les sorts et les runes, le Riot ID et le rang, puis le score et le KP contre le bord droit. La seconde : les CS, la barre de dégâts sur la place qui reste, les objets. L'en-tête d'une équipe passe à la ligne si son score ne tient pas à côté de son nom.
- Barre de dégâts : orange pour les deux équipes, pleine pour le joueur qui en a infligé le plus dans le match, les autres en proportion.
- Rang d'un joueur : le petit emblème du jeu (16 px) et « Or I », sans les LP ; « Maître » sans division ; « Non classé » avec l'emblème gris. C'est le rang de la file du match (Flex pour un match Flex, Solo/Duo pour toutes les autres, parties normales et ARAM comprises), pour les dix joueurs.
- Riot ne donne pas le rang qu'un joueur avait pendant un match. Les rangs sont donc relevés la première fois que le détail d'un match est déplié, puis gardés avec ce match : ils ne changent plus. Pour une partie dépliée le jour même, c'est à peu près le rang de la partie ; pour une vieille partie, c'est celui du jour de la première ouverture. Rien ne l'écrit à l'écran.
- Pendant ce relevé, un trait gris tient la place du rang ; le reste du détail est déjà là. Si Riot ne répond pas, le détail reste sans rang, sans message, et un nouveau dépliage redemande.
- Le joueur du profil : sa ligne a un fond un peu plus clair, rien d'autre.
- Pas de détail, donc pas de bouton, pour un mode qui ne se joue pas à deux équipes de cinq au plus, l'une gagnante et l'autre perdante (Arena), ou si un joueur du match ne peut pas être lu.
- Écarts avec la maquette : les sorts et les runes sont ajoutés (prévus dans ce document, pas dessinés) ; sept objets au lieu de six ; le tag du Riot ID est grisé comme dans « Joué avec » ; le bouton nomme son match au lieu de « Voir le détail du match » / « Masquer le détail du match », l'état déplié étant déjà annoncé ; plusieurs matchs peuvent être dépliés, la maquette n'en ouvre qu'un ; pas de bouton « Copier le lien du match » ni de lien vers un match (retirés à la demande de Matteo).

Il n'y a pas de courbe des LP.

Sur mobile (C) : une colonne, onglets Matchs / Champions / Maîtrises, filtres de file qui défilent horizontalement. Le détail est dans « Mise en page ».

### Page d'erreur

Quand une page de l'app échoue, un message la remplace : « Cette page n'a pas pu s'afficher », en titre de page (`h1`), une phrase et le bouton « Réessayer ». Le message est annoncé aux lecteurs d'écran.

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
- 2026-12-23 : Profil, colonne de gauche : la file se choisit dans l'adresse (`?file=`) et vaut pour Champions, rôles et « Joué avec » ; avec « Toutes », Champions montre Solo/Duo et l'écrit ; chaque carte donne la file et le nombre de matchs comptés ; pas d'onglets ; les coéquipiers ont leur initiale pour icône.
- 2026-12-23 : À la demande de Matteo, colonne de gauche du profil : emblèmes de rang et écussons de maîtrise du jeu (CommunityDragon) à la place des pastilles de couleur, maîtrises en bannières, portraits de champion agrandis pour perdre leur bordure, icône de profil des coéquipiers, niveau du compte posé sur l'icône, et « Toutes » compte les champions de toutes les files. Remplace sur ces points la décision du même jour.
- 2026-12-23 : À la demande de Matteo : emblèmes de rang réduits (56 et 36 px) ; niveau de maîtrise écrit sur l'écusson et portraits carrés dans les maîtrises ; avec « Toutes », Champions porte sur 40 matchs et son en-tête n'écrit plus le nombre de matchs (corrigé le jour même : j'avais d'abord retiré le nombre de parties par champion).
- 2026-12-23 : À la demande de Matteo, « Joué avec » écrit le bilan victoires/défaites de chaque coéquipier sous son winrate, dans la même forme que le classement (« 5 V · 3 D »).
- 2026-12-23 : À la demande de Matteo : « Toutes » ne réunit que Solo/Duo, Flex et Normal sur tout le profil, sans ARAM ni Arena (remplace « ARAM et modes temporaires compris ») ; « Joué avec » porte sur 40 matchs avec « Toutes », et son en-tête dit alors « Toutes files » sans nombre de matchs, comme Champions (corrigé le jour même : j'avais d'abord écrit « Toutes files · 40 matchs ») ; l'icône d'un coéquipier est celle de son dernier match connu, toutes files confondues, et non plus celle du dernier match commun de la vue.
- 2026-12-23 : Profil, colonne de droite : résumé en quatre chiffres, sélecteur de file entre le résumé et les matchs, matchs regroupés par jour de fin en heure de Paris. Une partie annulée est listée mais ne compte pour personne. Sept objets par ligne, relique comprise.
- 2026-12-23 : À la demande de Matteo, le bilan d'un jour donne le total de LP quand chaque match classé du jour (hors partie annulée) affiche ses LP ; sinon il n'y a pas de total.
- 2026-12-23 : À la demande de Matteo : plus aucun en-tête de carte du profil n'écrit le nombre de matchs (Champions, Performance par rôle, Joué avec, Résumé), quelle que soit la file : le nom de la file seul. Le portrait du champion d'une ligne de match passe de 48 à 40 px, la taille de la carte Champions. Remplace « chaque carte donne la file et le nombre de matchs comptés ».
- 2026-12-23 : À la demande de Matteo, « Charger plus de matchs » : 10 matchs par clic, 100 au plus, longueur dans l'adresse (`?matchs=`). Remplace « pas de bouton Charger plus de matchs ».
- 2026-12-23 : À la demande de Matteo, le titre d'un jour de matchs n'écrit plus le jour de la semaine : « 20 décembre » au lieu de « Dimanche 20 décembre ». Le bloc esport garde le sien.
- 2026-12-23 : À la demande de Matteo, le total de LP d'un jour compte aussi les matchs dont les LP ne sont connus qu'ensemble (plusieurs parties entre deux relevés). Remplace « seulement quand chaque match classé du jour affiche ses LP ». Relevé automatique et estimation par match écartés.
- 2026-12-23 : Détail d'un match : deux équipes empilées, sorts et runes ajoutés à la maquette, sept objets, plusieurs matchs dépliables à la fois.
- 2026-12-24 : À la demande de Matteo : sorts d'invocateur à gauche des runes sur la ligne de match, un peu plus d'espace avant les objets ; dans l'infobulle, les passages en or prennent la couleur de leur sujet (dégâts physiques en orange…) ; la ténacité et la pénétration magique avaient leurs icônes inversées, corrigé.
- 2026-12-24 : À la demande de Matteo : sur la ligne de match, la rune clé et l'arbre secondaire du joueur, l'un sous l'autre, à gauche des objets ; dans l'infobulle d'un objet, l'icône du jeu pour chaque statistique et son chiffre de la même couleur.
- 2026-12-24 : À la demande de Matteo : code couleur du KDA en quatre paliers (gris, blanc, bleu, or), partout où un KDA s'affiche ; infobulle complète des objets au survol (icône, nom, prix, statistiques, effets), d'après Data Dragon.
- 2026-12-24 : À la demande de Matteo, le portrait du vis-à-vis passe de 32 à 40 px, la taille de celui du joueur.
- 2026-12-24 : À la demande de Matteo, le bilan d'un jour s'écrit en toutes lettres (« 3 Victoires », « 1 Défaite ») au lieu de « 3 V » et « 1 D ». Les autres bilans du profil (classement, résumé, « Joué avec ») gardent « V » et « D ».
- 2026-12-24 : À la demande de Matteo, sur la ligne de match : plus de score de vision, le CS par minute sous les CS ; LP sur une plaque sombre ; portrait seul du vis-à-vis direct entre les objets et le bouton. Sur l'en-tête d'un jour : victoires sur fond bleu, défaites sur fond rouge, LP sur fond bleu ou rouge selon leur signe.
- 2026-12-24 : À la demande de Matteo, sur le détail d'un match et la ligne de match : objets en deux rangées de trois avec la relique à droite ; CS par minute ; part des kills (« % KP ») ; rang de chaque joueur sous son nom, relevé à la première ouverture du détail puis gardé avec le match (Riot ne donne pas le rang de l'époque), dans la file du match, sans les LP, sans ligne qui en donne la date.
- 2026-12-24 : Tâche 12, réponses de Matteo. Oui à la répartition des onglets du profil sur téléphone (Matchs, Champions, Maîtrises), à l'onglet dans l'adresse (`?onglet=`), à la ligne de match en trois rangées, aux retouches (sept tailles de texte, graisse 600 au plus, cinq rayons, grille de 4 px, chiffres à largeur fixe), à l'emblème seul dans la barre du haut sur téléphone, à l'infobulle des sorts et des runes. La barre de winrate de la carte Solo/Duo est retirée. Le logo, les rubans de l'accueil et « Finder » en rouge ne changent pas.
- 2026-12-23 : À la demande de Matteo, qui n'en voit pas l'utilité : pas de bouton « Copier le lien du match » ni de lien `?match=<id>`. Remplace « Lien de match en `?match=<id>` sur le profil » du 2026-12-21.

- 2026-12-24 : À la demande de Matteo, un seul mot : « match » partout (« 6 matchs », « 8 matchs ensemble », « Match annulé »). « Partie rapide » reste, c'est le nom de la file chez Riot. Les icônes de l'omnivampirisme et de la régénération de PV sont validées.

- 2026-12-24 : À la demande de Matteo : la phrase sur les LP sous la liste des matchs est retirée ; chaque poste de « Performance par rôle » porte l'icône du jeu.

## Questions ouvertes

_Aucune pour l'instant._