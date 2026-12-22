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
