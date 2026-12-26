# Frontend — leçons

Règles tirées des corrections. À relire au début de chaque session frontend.

Format : **Contexte** → **Erreur** → **Règle**.

**Contexte** : mise à jour d'un fichier de suivi (todo, bilan) pendant une tâche git (phase 0, 2026-12-21).
**Erreur** : commit, PR et fin de phase écrits comme faits avant d'exister.
**Règle** : avant d'écrire un commit, un push, une PR, une CI ou une fusion comme fait, le vérifier (`git log -1`, `gh pr view`, `gh pr checks`) ; sinon écrire « prévu ». Ce qui suit un commit se coche dans un commit de suivi, avec le lien.

**Contexte** : premier essai de la connexion Discord par Matteo sur la preview Vercel (phase 2, tâche 4, 2026-12-22).
**Erreur** : le retour de Discord échouait avec un message générique, sans dire quelle étape avait échoué ; je n'avais essayé que sur une seule adresse, alors que l'app en a plusieurs sur Vercel, et je ne pouvais pas lire la preview, protégée par la connexion Vercel.
**Règle** : pour un parcours que je ne peux pas essayer moi-même jusqu'au bout (OAuth réel, preview protégée), afficher ou journaliser de quoi nommer l'étape en échec dès la première version, et lister avant la livraison ce qui diffère entre mon essai local et la cible (adresses multiples, https, variables par environnement).

**Contexte** : même essai, après lecture du journal Vercel par Matteo (2026-12-22).
**Erreur** : j'ai corrigé une cause supposée (adresse de départ) et désigné le secret Discord de Matteo comme suspect, avant d'avoir le message d'erreur ; la vraie cause était dans ma configuration (émetteur Discord non déclaré).
**Règle** : devant un échec que je ne peux pas reproduire, demander d'abord la ligne de journal exacte, et ne pas renvoyer l'utilisateur vérifier ses réglages tant que mon propre code n'est pas écarté.

**Contexte** : retour de Matteo sur la colonne de gauche du profil (tâche 9, 2026-12-23).
**Erreur** : avec « Toutes », la carte Champions montrait Solo/Duo parce que le backend ne savait pas faire autrement ; j'ai contourné la limite dans le frontend et écrit une note, au lieu de la lever. J'ai aussi dessiné des pastilles de couleur et des initiales là où le jeu a ses propres images (emblèmes de rang, écussons de maîtrise, icônes de profil).
**Règle** : un filtre fait ce que son nom dit ; si le backend ne le permet pas, changer le backend (deux PR liées) plutôt que d'afficher autre chose avec une explication. Et avant de dessiner un substitut pour un élément du jeu, chercher l'image d'origine : Data Dragon d'abord, CommunityDragon ensuite.

**Contexte** : « Toutes : enlève le nombre de parties » (retours de Matteo sur le profil, 2026-12-23).
**Erreur** : la phrase pouvait désigner « N parties » sous chaque champion ou « N matchs » dans l'en-tête ; j'ai choisi une lecture sans demander, c'était la mauvaise, et il a fallu une PR de plus.
**Règle** : quand une demande d'écran peut désigner deux éléments visibles, poser la question avant de coder, en nommant les deux éléments tels qu'ils sont écrits à l'écran.

**Contexte** : « Joué avec » passé à 40 matchs avec « Toutes » (retour de Matteo, 2026-12-23).
**Erreur** : j'ai écrit « Toutes files · 40 matchs » dans l'en-tête et ajouté un champ au backend pour ce nombre, alors que Matteo avait fait retirer le même nombre de l'en-tête de Champions le jour même. Je ne lui avais pas montré ni demandé ce que l'en-tête dirait.
**Règle** : avant d'ajouter un texte visible, chercher dans `docs/ecrans.md` et ses décisions si Matteo a déjà tranché le même cas sur une autre carte, et reprendre son choix ; dans la question qui précède le code, écrire le texte exact que l'écran affichera.

**Contexte** : tâche 11, bouton « Copier le lien du match » et lien `?match=<id>` (2026-12-23).
**Erreur** : j'ai construit en entier une fonction secondaire du plan (bouton, lecture d'un match à part, cas d'erreur, tests) que Matteo avait validée d'un « oui » parmi vingt questions ; à l'écran il n'en a pas vu l'utilité et tout a été retiré.
**Règle** : avant de coder une fonction secondaire du plan que Matteo n'a pas demandée lui-même, lui redire en une phrase à quoi elle sert et ce qu'elle ajoute à l'écran, et attendre son oui ; sinon livrer d'abord le cœur de la tâche sans elle.

**Contexte** : icônes de statistiques dans l'infobulle des objets, découpées dans une planche sans légende (2026-12-24).
**Erreur** : j'ai attribué les icônes à l'œil ; la ténacité et la pénétration magique étaient inversées, et c'est Matteo qui l'a vu à l'écran.
**Règle** : quand j'attribue une image du jeu à un nom sans source qui le dise (planche sans légende, fichier sans nom parlant), chercher d'abord une source qui nomme l'image ; à défaut, montrer à Matteo la liste nom → image dans le compte rendu et lui dire lesquelles sont devinées.
