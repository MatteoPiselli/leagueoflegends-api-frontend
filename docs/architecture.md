# Architecture frontend

Voir aussi : [ecrans.md](ecrans.md) (écrans et design). Accès et esport sont décrits côté backend : `leagueoflegends-api-backend/docs/acces.md` et `docs/esport.md`.

## État avant la refonte (audit du 2026-12-21)

Ce code a été remplacé le 2026-12-26, à la bascule de `refonte` vers `main`. Cette partie est gardée pour mémoire, elle ne décrit plus l'app.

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

## Architecture

App en production depuis le 2026-12-26. Versions : Next 16.5, React 19.3, Tailwind 4.3 (thème écrit en CSS avec `@theme`, sans `tailwind.config.js`), TypeScript 6.0, Jest 30 avec Testing Library, ESLint 9. Le navigateur n'appelle jamais le backend : tout passe par le serveur Next.

```
src/
  app/
    layout.tsx                          # police, fond, providers
    (auth)/connexion/page.tsx           # visible sans session
    (auth)/acces/page.tsx               # visible sans session : suite donnée à la demande d'accès, ou accès terminé
    (app)/page.tsx                      # accueil : recherche, notes du patch, esport
    (app)/summoner/[riotId]/page.tsx    # profil, ex. /summoner/Kazuya-EUW
    (app)/admin/page.tsx                # demandes d'accès et invités, propriétaire seulement
    (app)/_components/                  # assemblage des cartes du profil
    api/auth/[...nextauth]/route.ts     # Auth.js
  auth.ts                               # config Auth.js v4 (Discord), construite à chaque requête
  auth-secret.ts                        # lecture de AUTH_SECRET, partagée avec proxy.ts
  proxy.ts                              # redirige vers /connexion sans session (ex-middleware.ts, renommé par Next 16)
  components/ui/                        # composants génériques (états, boutons, squelettes)
  features/
    auth/                               # contrôle d'accès, décision à la connexion, boutons de connexion et de déconnexion
    search/ profile/ ranked/ matches/ masteries/ champion-stats/ insights/ esport/ admin/
      components/ · actions.ts · queries.ts · types.ts      # 2 niveaux maximum
  lib/
    env.ts                              # lecture et contrôle de BACKEND_URL et INTERNAL_API_TOKEN, server-only
    backend.ts                          # appels serveur au backend (X-Internal-Token), server-only
    backend-read.ts                     # lecture d'une section : la réponse vérifiée, ou la raison de son absence
    read.ts · game-stats.ts             # contrôles de forme des réponses, stats communes (parties, winrate, KDA, CS/min)
    queues.ts · format.ts               # file du profil dans l'adresse, écriture des nombres en français
    ddragon.ts · cdragon.ts             # version du patch, noms et images du jeu
    item-text.ts · item-stats.ts        # texte et icônes de l'infobulle d'un objet
    riot-id.ts · rank.ts · dates.ts     # lecture d'un Riot ID, nom d'un rang, jours en heure de Paris
    session.ts                          # requireUser : l'utilisateur de la requête, ou une redirection, server-only
    cn.ts                               # assemblage de classes CSS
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
- Pas de page ni de lien pour un match : son détail se déplie dans la liste du profil.
- Session Auth.js de 30 jours, sans base de données côté Next. L'accès est revérifié auprès du backend à la connexion, puis au plus une fois toutes les 2 minutes : un accès retiré ou expiré est coupé en 2 minutes au pire (une heure si le backend est en panne). Détail dans « Connexion et accès ».
- Aucune variable d'environnement n'est préfixée par `NEXT_PUBLIC_`. L'URL du backend est dans `BACKEND_URL`.
- Les tests vivent dans `tests/`, écrits dans la même PR que le code testé. La CI lance lint, typage, tests avec seuils de couverture et build.

### Connexion et accès

Auth.js v4 (`next-auth` 4.24), Discord comme seul fournisseur, session dans un cookie chiffré (JWT), sans base de données. On ne demande à Discord que l'identité (`scope=identify`), pas l'e-mail.

```mermaid
sequenceDiagram
  participant U as Visiteur
  participant P as proxy.ts
  participant A as Auth.js (signIn)
  participant B as Backend
  U->>P: n'importe quelle page
  P-->>U: pas de cookie valide → /connexion?callbackUrl=…
  U->>A: Continuer avec Discord, puis retour de Discord
  A->>B: POST /internal/access/check (id, nom, avatar)
  alt autorisé
    A-->>U: session ouverte, retour à la page demandée
  else pas sur la liste
    A->>B: POST /internal/access/requests
    A-->>U: /acces?etat=envoyee | pleine | acceptee, sans session
  else backend injoignable
    A-->>U: /connexion?error=indisponible, sans session
  end
```

- `proxy.ts` est la première barrière : sans cookie de session valide, toute page mène à `/connexion`, sauf `/connexion` et `/acces`. Il ne fait aucun appel réseau. Seuls `/api/auth/*` et les fichiers statiques lui échappent.
- Une seule adresse : l'app répond sur plusieurs adresses (sur Vercel, une par déploiement et une par branche), mais Discord ne renvoie que vers `NEXTAUTH_URL`, et les cookies qui protègent la connexion appartiennent à l'adresse de départ. `proxy.ts` déplace donc toute visite vers `NEXTAUTH_URL` avant le reste. Conséquences : sur Vercel, `NEXTAUTH_URL` doit être en `https://` et limitée à l'environnement Production, sinon la preview de chaque PR renverrait vers la prod. Hors Vercel, derrière un proxy qui masque l'adresse publique, cette règle serait à revoir.
- Si la connexion échoue, `/connexion` affiche le code d'erreur d'Auth.js (`OAuthCallback`, `AccessDenied`…) sous le message ; le détail est dans les journaux du serveur.
- `requireUser()` (`lib/session.ts`) est la vraie barrière : chaque page et chaque Server Action de l'app l'appelle avant tout. Un layout ne suffirait pas, il n'est pas rejoué à chaque navigation. Sans session il redirige vers `/connexion`, sans accès vers `/acces`. Il rend `userId`, à passer à `backendFetch`.
- Contrôle d'accès (`features/auth/access.ts`) : un accès confirmé par le backend est gardé en mémoire 2 minutes par compte et par instance du serveur ; un refus n'est jamais gardé, pour qu'une personne tout juste acceptée entre aussitôt. Si le backend est en panne (erreur 5xx ou délai de 5 s dépassé), un accès confirmé depuis moins d'une heure reste valable, avec un nouvel essai toutes les 30 secondes. Toute autre erreur, ou l'absence d'accès connu, remonte à `(app)/error.tsx`.
- Le fournisseur Discord déclare son émetteur (`issuer: "https://discord.com"`). Discord ajoute `iss` à sa réponse, et sans émetteur déclaré Auth.js v4 refuse toute connexion (`OAuthCallback`, « issuer must be configured on the issuer »).
- À la connexion, le nom envoyé au backend est le `username` Discord (ce que le fournisseur v4 met dans `user.name`), jamais le nom d'affichage.
- L'adresse de retour (`callbackUrl`) n'est acceptée que si c'est un chemin du site.
- Les options d'Auth.js sont construites à chaque requête (`getAuthOptions()`) : `next build` n'a pas besoin des secrets, et un secret absent ou de moins de 32 caractères, ou une `NEXTAUTH_URL` sans `http://` ou `https://`, lève une erreur claire.
- Variables : `AUTH_SECRET`, `AUTH_DISCORD_ID`, `AUTH_DISCORD_SECRET`, et `NEXTAUTH_URL`, l'adresse publique de l'app. Discord doit connaître `<NEXTAUTH_URL>/api/auth/callback/discord`. En production, elle vaut `https://leagueoflegends-api-frontend.vercel.app`. Les previews de PR n'en ont pas, et Discord ne connaît pas leurs adresses : la connexion n'y fonctionne pas, un parcours connecté s'essaie en local.

### Page d'administration

`/admin` montre les demandes d'accès en attente et la liste des personnes invitées. Formats et règles côté backend : `leagueoflegends-api-backend/docs/acces.md`.

```mermaid
sequenceDiagram
  participant M as Matteo
  participant P as /admin (Server Component)
  participant A as Server Action
  participant B as Backend
  M->>P: ouvre /admin
  P->>P: requireOwner()
  P->>B: GET /internal/access/requests et /entries (X-User-Id du propriétaire)
  B-->>P: demandes, liste
  M->>A: Accepter (durée), Refuser ou Retirer
  A->>A: requireOwner(), formulaire validé
  A->>B: POST …/accept, DELETE …
  A-->>P: revalidatePath("/admin")
```

- `requireOwner()` (`lib/session.ts`) garde la page et chaque Server Action. Un invité reçoit la page « introuvable » : rien n'indique que `/admin` existe. Le backend refait le contrôle de son côté (`X-User-Id`).
- `features/admin/queries.ts` retire le champ d'identifiant Discord de ce qu'il rend : ces objets partent au navigateur du propriétaire, et l'identifiant n'est jamais affiché. Il reste lisible dans l'adresse d'un avatar personnel, que Discord construit avec lui. Un avatar qui n'est pas un avatar Discord est remplacé par l'initiale du nom.
- `features/admin/actions.ts` : `answerRequest` (accepter pour 7, 30, 90 jours ou sans date de fin, ou refuser) et `removeEntry`. Un formulaire incompris ne déclenche aucun appel. Un 404 du backend (déjà traité dans un autre onglet) rafraîchit simplement la page. Les autres erreurs donnent un message en français, jamais le texte du backend.
- Retirer quelqu'un demande un second clic. Sa session est coupée au contrôle d'accès suivant, donc en 2 minutes au plus.
- `requireUser()` ou `requireOwner()` est la première instruction de chaque `page.tsx` de `(app)` et de chaque Server Action exportée ; `tests/guard.test.ts` le vérifie sur tous les fichiers `"use server"`, et exige `requireOwner()` pour tout ce qui touche `/admin`.
- Après un échec, le formulaire garde la durée choisie : React remet un formulaire à zéro après chaque action, l'action renvoie donc la durée avec l'erreur.

### Recherche et recherches récentes

- `lib/riot-id.ts` (partagé par la recherche et le profil) lit un Riot ID (`Nom#TAG`, mêmes règles que le backend) et écrit l'adresse du profil, `/summoner/Nom-TAG` : un `#` serait coupé de l'adresse par le navigateur, et un nom ne contient pas de tiret, donc le dernier tiret sépare toujours le tag.
- La recherche est une Server Action (`features/search/actions.ts`) : elle vérifie l'utilisateur, lit le champ, répond par un message si le Riot ID est incomplet, sinon enregistre la recherche et redirige vers le profil. Le formulaire fonctionne sans JavaScript.
- Les 5 dernières recherches sont dans le cookie `recent-searches` (`features/search/recent.ts`) : liste JSON de `Nom#TAG`, `httpOnly`, `SameSite=Lax`, 180 jours. Il est propre au navigateur, pas au compte. Tout ce qui n'y est pas un Riot ID valide est ignoré à la lecture. Une recherche est enregistrée à l'envoi du formulaire, que le joueur existe ou non.

### Profil

- `/summoner/[riotId]` affiche la barre du haut tout de suite, puis l'en-tête du joueur sous un `<Suspense>` dont le squelette porte déjà le nom, lu dans l'adresse. Le `<Suspense>` a pour clé le Riot ID : une recherche lancée depuis un profil montre le squelette du nouveau joueur, pas l'en-tête du précédent. Les autres sections sont décrites dans « Sections du profil ».
- `features/profile/queries.ts` : `getSummoner(nom, tag, userId)` lit `GET /api/summoners/by-riot-id/…` et rend le joueur ou la raison de son absence (`notFound`, `busy` pour la limite de Riot comme pour celle du backend, `unavailable`). Il ne lève pas pour une erreur du backend : l'en-tête affiche le message, la barre du haut reste. La réponse passe par `readSummoner` (`types.ts`), qui ne garde que les champs attendus et refuse un identifiant d'icône qui n'est pas un entier, puisqu'il finit dans une adresse d'image.
- « Mettre à jour » est la Server Action `refreshProfile` (`features/profile/actions.ts`) : `POST /api/summoners/:puuid/refresh`, délai de 40 s. Le `maxDuration = 60` de la page vaut pour les actions envoyées depuis elle, et doit contenir le contrôle d'accès, l'appel et le redessin de la page. Le formulaire porte le PUUID, revérifié côté serveur, ainsi que le Riot ID et la date affichés, qui ne servent qu'à comparer.
- Après l'appel, `refresh()` de `next/cache` redessine la page ; rien n'est en cache côté Next, il n'y a donc rien à invalider. En cas d'échec, ou de réponse illisible, la page est redessinée aussi : le backend garde ce que Riot a déjà rendu.
- Le backend applique ses 2 minutes à chaque ressource séparément (joueur, classement, maîtrises, listes de matchs) et ne dit pas ce qu'il a relu. L'action reconnaît un joueur non relu à sa date, identique à celle que la page affichait, et rend alors « Ce profil est à jour » avec le nombre de minutes à attendre ; le classement ou les matchs ont pu être relus quand même, le message reste vrai. Comparer les dates évite de comparer l'horloge du backend à celle de Next.
- Si le joueur a changé de Riot ID, l'action redirige vers sa nouvelle adresse. Une différence de casse ne compte pas.
- `generateMetadata` met le Riot ID dans le titre de l'onglet, après `requireUser()` comme la page.

#### Sections du profil

```mermaid
flowchart TD
  PG[page.tsx : Riot ID + ?file= + ?onglet=] --> HD[ProfileHeader]
  PG --> PS[_components/profile-sections.tsx]
  HD --> GS[getSummoner]
  PS --> GS
  PS --> RK[ranked : RankedCards] --> R1[GET /ranked]
  PS --> MA[masteries : MasteriesCard] --> R2[GET /masteries]
  PS --> RO[insights : RolesCard] --> GI[getInsights] --> R3[GET /insights?queue=]
  PS --> PW[insights : PlayedWithCard] --> GI
  PS --> CH[champion-stats : ChampionsCard] -. attend .-> GI
  CH --> R4[GET /champion-stats?queue=]
  PS --> SU[insights : SummaryCard] --> GI
  PS --> ML[matches : MatchList] -. attend .-> GI
  ML --> R5[GET /matches?queue=]
```

- `app/(app)/_components/profile-sections.tsx` assemble les cartes : c'est la couche `app` qui compose, parce qu'une feature n'en importe pas une autre. Il relit le joueur par `getSummoner` (même appel que l'en-tête grâce à `cache()`), passe son PUUID à chaque carte, et ne dessine rien si le joueur n'a pas pu être lu : l'en-tête dit déjà pourquoi.
- Chaque carte est un Server Component sous son propre `<Suspense>`, avec son squelette. Les cartes qui dépendent de la file (Champions, rôles, « Joué avec », résumé, matchs) ont cette file dans leur clé : en changer montre les squelettes, pas les chiffres de la file précédente.
- Chaque feature (`ranked`, `masteries`, `champion-stats`, `insights`, `matches`) a son `queries.ts`, son `types.ts` et ses cartes. Une lecture passe par `readBackend` (`lib/backend-read.ts`) : elle rend la réponse une fois reconnue par le lecteur de `types.ts`, ou une raison (`notFound`, `busy`, `unavailable`), sans lever pour une erreur du backend. `getSummoner` passe par là aussi. Les lecteurs ne gardent que les champs affichés et refusent un palier, un poste ou un nombre inattendu.
- `/insights` et `/champion-stats` se calculent sur les mêmes matchs, et le backend ne met pas en commun deux demandes simultanées : lancées ensemble sur un joueur jamais vu, elles feraient demander deux fois les mêmes matchs à Riot (jusqu'à 86 appels au lieu de 43 avec « Toutes », sur un budget de 100 par 2 minutes). `ChampionsCard` reçoit donc la promesse de `getInsights` (`after`) et l'attend avant sa propre lecture, qui trouve alors ces matchs dans la base du backend. `MatchList` fait de même pour `/matches`, qui porte sur les 20 premiers de ces matchs. Le classement et les maîtrises partent en parallèle : autre hôte Riot, autre budget.
- Délais : 15 s pour le joueur, 25 s pour `insights` (les listes des trois files et jusqu'à 40 matchs avec « Toutes », la première fois), 15 s pour `champion-stats` et 15 s pour `matches`, qui passent après et en même temps. Ces lectures tiennent dans le `maxDuration = 60` de la page. Ce n'est pas garanti pour le redessin qui suit « Mettre à jour » (jusqu'à 40 s d'appel avant lui), mais le backend vient alors de tout relire et répond depuis sa base.
- Une carte déjà affichée et sans nouvelle clé (classement, maîtrises) retient la transition si sa lecture est lente : après un clic sur une file, les squelettes des autres cartes n'apparaissent qu'une fois ces deux lectures revenues. Elles sortent presque toujours de la base du backend ; la pastille cliquée clignote pendant ce temps.
- La file vient de `?file=` (`lib/queues.ts`) : `solo`, `flex`, `normal`, toute autre valeur vaut « toutes ». Les cartes calculées sur des matchs reçoivent la file choisie, `all` compris.
- L'onglet du profil sur téléphone vient de `?onglet=` (`tabFromParam` de `lib/queues.ts`) : `champions`, `maitrises`, toute autre valeur vaut « matchs ». `profileHref` construit toutes les adresses du profil à partir de la file, de l'onglet et de la longueur de la liste, et laisse de côté une valeur par défaut. `ProfileSections` dessine toujours tous les panneaux et masque sous 1 024 px ceux des autres onglets, par une classe : le serveur n'a pas à connaître la largeur de l'écran, et un écran large les montre tous. `ProfileTabs` (`features/profile/components/profile-tabs.tsx`) est fait de liens, absent à partir de 1 024 px.
- Les champions sont nommés et illustrés par `getChampionsByKey` (clé numérique → identifiant et nom français de Data Dragon). Sans Data Dragon, la carte Champions garde le nom que porte le match, les maîtrises gardent leurs points.
- La liste des matchs se regroupe par jour dans le frontend (`features/matches/days.ts`, jour de fin en heure de Paris par `parisDay` de `lib/dates.ts`), à partir de `/matches` seul. Le `byDay` de `/insights` n'est pas lu : il laisse de côté les parties annulées, et deux lectures faites à quelques secondes d'écart pourraient ne pas lister les mêmes matchs. Le bilan d'un jour est donc toujours celui des lignes affichées dessous.
- La longueur de la liste vient de `?matchs=` (`matchesFromParam` de `lib/queues.ts`) : 20 par défaut, arrondi au pas de 10 inférieur, borné entre 20 et 100 ; une valeur illisible vaut 20. `MatchList` la passe au backend (`/matches?queue=&count=`), qui répond aussi `hasMore`. Le lien « Charger plus de matchs » (`features/matches/components/more-link.tsx`, composant client pour `useLinkStatus`) pointe vers la même page avec 10 de plus, sans préchargement ni défilement. La clé du `<Suspense>` des matchs ne contient pas la longueur : la liste affichée reste pendant que la suivante arrive.
- Quota Riot : un clic coûte d'habitude les 10 matchs ajoutés, plus 1 à 3 appels si les listes d'identifiants du backend ont plus de 5 minutes. Le backend plafonne de toute façon à 20 matchs demandés à Riot par réponse ; s'il coupe la liste, il répond `hasMore` et le clic suivant continue, y compris à 100 où le lien garde alors la même adresse.
- Si la lecture plus longue échoue, `MatchList` relit la longueur précédente et l'affiche avec la raison de l'échec et un lien vers la même longueur pour réessayer. Ses matchs sont dans la base du backend ; seule sa liste d'identifiants, gardée 5 minutes, peut devoir être redemandée à Riot. Si cette seconde lecture échoue aussi, la carte d'erreur remplace la liste.
- `readMatches` garde d'un match ce que sa ligne montre, pour le joueur du profil retrouvé par son PUUID parmi les dix participants ; un match où il n'est pas est laissé de côté. `lpChange` est gardé s'il est un entier, sinon la ligne n'a pas de LP. `lpGroups` (LP par groupe de matchs) sert au total du jour dans `days.ts` : un groupe compte pour un jour si tous ses matchs y sont listés ; un groupe illisible est laissé de côté. Les numéros d'objet vont dans une adresse d'image : entiers seulement.
- Le sélecteur de file et celui des ligues de l'accueil partagent `components/ui/pill-link.tsx`.
- Détail d'un match : `readMatch` garde aussi les dix joueurs (`players`, `null` si l'un d'eux est illisible : la ligne reste, sans détail). `detailOf` (`features/matches/detail.ts`) en fait sur le serveur ce que la vue dessine : deux équipes, totaux, champions, sorts et runes déjà nommés, lien de profil de chaque joueur. Ce modèle part en propriété vers `MatchDisclosure`, composant client qui porte le bouton et ne dessine `MatchDetailView` qu'une fois le match déplié. Déplier ne lit donc rien, sauf les rangs la première fois (voir ci-dessous). La page embarque le modèle des détails, pas leur dessin : quelques kilo-octets par match avant compression (estimation, non mesurée), ce qui reste acceptable jusqu'aux 100 matchs de la liste la plus longue. Une table commune des sorts, runes et champions l'allégerait si ce poids devenait gênant.
- Objets : `getItems` (`lib/ddragon.ts`) lit `item.json` en français. La description d'un objet est un texte à balises du client de jeu ; `readItemText` (`lib/item-text.ts`) en fait sur le serveur des lignes de texte avec un ton (normal, chiffre ou mot-clé, nom d'effet). Aucune balise n'arrive au navigateur et rien n'est injecté comme HTML. `MatchList` ne passe à `TipsProvider` (`features/matches/components/tips.tsx`, composant client) que les objets présents dans les matchs listés, une seule fois pour toute la liste ; `Items` y lit le nom de chaque objet et y déclenche l'infobulle, dessinée une seule fois, en position fixe, parce qu'une ligne de match coupe ce qui la dépasse. Les icônes de statistiques viennent de la planche `texticons.png` du client (CommunityDragon), en cases de 24 px, lue à une version fixe (`16.24`) parce que la place d'une icône peut changer d'un patch à l'autre ; `lib/item-stats.ts` relie le nom français d'une statistique à sa case et à sa couleur. La table pèse environ 550 octets par objet : 55 à 85 Ko pour 20 matchs, 110 à 140 Ko pour 100, avant compression (estimation sur le fichier 16.24.1).
- Infobulles : `TipsProvider` dessine la seule infobulle de la liste, pour un objet, un sort ou une rune. Une infobulle est une icône et un nom, plus un prix et des lignes de texte pour un objet. Un emplacement (`TipSlot`) donne ce contenu au survol ou au toucher. Un objet le tire de la table du fournisseur ; un sort ou une rune le porte déjà (nom et image, lus sur le serveur), sans table. `GameIconSlot` (`game-icon.tsx`) dessine un sort ou une rune, sur la ligne de match comme dans le détail, à deux tailles. Hors d'une liste de matchs, les emplacements se dessinent sans infobulle.
- Rangs d'un match : la liste porte `ranks` quand le backend les a déjà (une entrée par joueur, dans l'ordre des joueurs, `null` pour un joueur non classé). Sinon `MatchDisclosure` appelle au premier dépliage l'action serveur `readMatchRanks` (`features/matches/actions.ts`), qui exige une session, revérifie l'identifiant du match et lit `GET /api/matches/:matchId/ranks`. Le backend relève alors les rangs chez Riot et les garde avec le match ; le navigateur n'appelle toujours pas le backend. Un échec rend `null` : le détail reste sans rang et le prochain dépliage redemande. `lib/rank.ts` porte la lecture et le nom d'un rang, partagés avec les cartes de classement.

```mermaid
sequenceDiagram
  participant N as Navigateur
  participant S as Serveur Next
  participant B as Backend
  participant R as Riot
  N->>N: déplie un match (détail déjà reçu avec la liste)
  alt rangs déjà dans la liste
    N->>N: les affiche
  else premier dépliage
    N->>S: readMatchRanks(matchId, joueurs)
    S->>B: GET /api/matches/:matchId/ranks
    B->>R: classement de chaque joueur (première fois seulement)
    B-->>S: rangs, gardés avec le match
    S-->>N: rangs, ou rien en cas d'échec
  end
```

### Appels au backend

`lib/backend.ts` est le seul endroit qui parle au backend.

- `backendFetch(chemin, { method, body, userId })` ajoute `X-Internal-Token`, et `X-User-Id` quand l'utilisateur est connu. Il rend le contenu de `data`, ou lève une `BackendError` qui porte le statut et le code du backend (`SUMMONER_NOT_FOUND`, `RATE_LIMITED`…).
- Un chemin se construit avec `backendPath` : chaque valeur insérée est encodée, et `.`, `..` ou une valeur vide sont refusés. Un nom de joueur ne peut donc pas envoyer la requête, et le jeton interne avec elle, vers une autre route ou un autre hôte.
- Rien n'est mis en cache côté Next (`cache: "no-store"`) : le backend décide seul de la fraîcheur de chaque ressource.
- Les redirections sont refusées (`redirect: "error"`) : en suivre une enverrait le jeton interne à une autre origine. `BACKEND_URL` doit être en `https://`, sauf pour `localhost`.
- Le `message` d'une `BackendError` est destiné aux journaux. L'interface traduit le `code` en texte français de `lib/i18n/fr.ts`, elle ne réaffiche jamais le message du backend.
- Délai de 15 s par défaut, réglable par appel (`timeoutMs`) : « Mettre à jour » enchaîne plusieurs appels Riot et a un délai de 40 s. Un délai dépassé donne une `BackendError` 504 `BACKEND_TIMEOUT`, un backend injoignable une 503 `BACKEND_UNREACHABLE`, toutes deux sans la cause d'origine, qui peut contenir les en-têtes de la requête.
- Le délai désactive la déduplication des requêtes de Next. Chaque lecture d'un `queries.ts` est donc enveloppée dans `cache()` de React, avec des arguments simples (chaînes, nombres), pour que la page et ses sections ne refassent pas le même appel.
- Les dates arrivent en chaînes ISO : les `types.ts` du frontend les déclarent en `string`.
- Les variables sont lues à chaque appel et non à l'import : `next build` n'a pas besoin des secrets. Une variable absente lève une erreur claire avant tout appel réseau.

### Data Dragon

`lib/ddragon.ts` donne la version du jeu (revérifiée au plus une fois par heure, avec une version de secours si Data Dragon ne répond pas en 3 s), les champions par identifiant numérique, en français, et les adresses des images (icône de profil, champion, objet). Il donne aussi les sorts d'invocateur (`summoner.json`) et, pour les runes, les arbres et leurs runes clés (`runesReforged.json`), par identifiant numérique, avec leur nom français et le fichier de leur image ; un nom de fichier qui sort du motif attendu est écarté, puisqu'il entre dans une adresse d'image. `next.config.ts` autorise `next/image` à charger les images de `ddragon.leagueoflegends.com`.

### CommunityDragon

`lib/cdragon.ts` donne l'adresse des images que Data Dragon n'a pas : les emblèmes de rang (`plugins/rcp-fe-lol-shared-components/global/default/images/<palier>.png`, plus `unranked.png`) et les écussons de maîtrise (`game/assets/ux/mastery/legendarychampionmastery/masterycrest_level<n>.png`, pour 0, 4 à 9 et 10). CommunityDragon est un miroir public des fichiers du client du jeu, tenu par la communauté ; le contenu d'un dossier se lit sur `https://raw.communitydragon.org/json/latest/<dossier>/`. Les adresses pointent sur `latest` : ces fichiers ne changent pas de nom d'un patch à l'autre. `next.config.ts` autorise `next/image` à les lire sous `/latest/` seulement. Si le site ne répond pas, l'image manque et le texte à côté reste.

### Tests

Deux projets Jest : les fichiers `.test.ts` tournent dans Node (code serveur), les `.test.tsx` dans jsdom (composants). Un test qui a besoin du DOM s'appelle `.test.tsx`, même sans JSX. Jest ne sait pas rendre un Server Component `async` : la logique à tester vit dans `queries.ts`, `actions.ts` et des composants synchrones, et les pages `async` restent minces.

La couverture se mesure avec `yarn test:coverage`, sur tout `src/` sauf les fichiers de types (`types.ts`, `*.d.ts`). `jest.config.mjs` porte quatre seuils globaux : instructions 96 %, branches 97 %, fonctions 97 %, lignes 97 %. Ils sont posés deux points sous la mesure du 2026-12-24, après la passe finale sur les tests (98,81 / 99,01 / 99,48 / 99,27), et la CI échoue si la couverture passe sous l'un d'eux. Quand la couverture monte, les seuils se relèvent à la main.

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
- 2026-12-22 : Auth.js v4 (stable) plutôt que la v5, encore en bêta : la connexion est la porte d'entrée de l'app. Choix de Matteo.
- 2026-12-22 : Accès vérifié par `requireUser()` dans chaque page, réponse gardée 2 minutes en mémoire ; `proxy.ts` ne lit que le cookie.
- 2026-12-22 : Toute visite est ramenée à l'adresse de `NEXTAUTH_URL` ; le code d'erreur d'Auth.js est affiché sur `/connexion`.
- 2026-12-22 : `/admin` réservée au propriétaire par `requireOwner()`, page « introuvable » pour les autres ; l'identifiant Discord n'est jamais affiché ; retrait d'un accès en deux clics.
- 2026-12-22 : Aucun cache Next sur les appels au backend ; chemins construits par `backendPath` ; deux projets Jest (Node et jsdom).
- 2026-12-23 : Profil : une erreur du backend à la lecture du joueur s'affiche dans la page, elle ne lève pas ; « Mettre à jour » redessine avec `refresh()` et reconnaît un profil non relu à sa date inchangée.
- 2026-12-23 : Sections du profil : une feature par ressource du backend, assemblées par `app/(app)/_components/profile-sections.tsx` ; lectures par `readBackend`, qui rend une raison au lieu de lever ; `champion-stats` demandé après `insights` pour ne pas doubler les appels Riot ; file du profil dans `?file=`.
- 2026-12-23 : Emblèmes de rang et écussons de maîtrise lus sur CommunityDragon (`lib/cdragon.ts`), Data Dragon restant la source des champions, objets et icônes de profil. `champion-stats` est lu avec la file choisie, `all` compris.
- 2026-12-23 : Colonne de droite du profil : `features/matches` lit `/matches` après `insights` ; les jours sont regroupés dans le frontend à partir de cette seule liste, sans le `byDay` du backend. Les globs de Jest ne passent plus par `<rootDir>`, pour que les tests tournent aussi depuis un worktree rangé sous un dossier en `.`.
- 2026-12-23 : « Charger plus de matchs » par l'adresse (`?matchs=`, 10 par clic, 100 au plus) plutôt que par un état côté client : rendu serveur comme le reste du profil, lien partageable, aucune lecture depuis le navigateur.
- 2026-12-23 : Détail d'un match déplié côté client à partir des joueurs déjà reçus avec la liste, plutôt que par une lecture au clic ou par l'adresse : dépliage immédiat, aucun appel de plus. À la demande de Matteo, pas de lien vers un match (`?match=`) : remplace la décision du 2026-12-21.

- 2026-12-24 : Rangs des joueurs d'un match lus par une action serveur au premier dépliage, pas avec la liste : jusqu'à dix lectures chez Riot par match, à ne payer que pour un match réellement ouvert. KP et CS par minute calculés sur le serveur Next à partir des joueurs déjà reçus.

- 2026-12-24 : Infobulle des objets : description de Data Dragon lue en segments de texte sur le serveur plutôt qu'injectée en HTML ; une table d'objets par liste, limitée aux objets affichés ; une seule infobulle en position fixe, au survol et au toucher, sans arrêt de tabulation par objet.
- 2026-12-24 : Couverture mesurée sur tout `src/` hors fichiers de types, `fr.ts` compris : ses fonctions de pluriel et de repli sont de la logique. Seuils globaux seulement, deux points sous la mesure, sans seuil par dossier : `src/app` n'a que 87 % de lignes couvertes, à cause de trois fichiers sans test (`layout.tsx`, `error.tsx`, la route Auth.js) que la passe finale traitera. La CI lance `yarn test:coverage` à la place de `yarn test`, en un seul passage.

- 2026-12-24 : Onglet du profil sur téléphone dans l'adresse (`?onglet=`) plutôt que dans un état côté client : rendu serveur, lien partageable, même mécanisme que la file et la longueur de la liste. Les panneaux masqués restent dans la page.

- 2026-12-24 : Le fournisseur d'infobulles des objets devient celui de la liste (`TipsProvider`) : il sert aussi les sorts et les runes, qui donnent leur contenu eux-mêmes. `ItemTipsProvider` et `ItemSlot` disparaissent.
- 2026-12-26 : Bascule faite, la réécriture est sur `main` et en production, `refonte` est supprimée. La connexion Discord marche en production et en local, pas sur les previews de PR.

## Questions ouvertes

_Aucune pour l'instant._
