---
status: Livrée
top_prio: false
depends_on: []
epic:
branch: "gestion-doc/passe-tickets"
branch_url:
---

# 31-Gestion • Passe de structure du pilotage

**Valeur.** Remettre le pilotage au niveau de l'app : des identifiants stables,
des types qui disent la vraie nature du travail, des tickets délivrés rangés
d'eux-mêmes, et des epics qui racontent où va la galerie sans se confondre avec
la liste des courses.

## Périmètre

- Renommer les tickets au format `<ID>-<Type> • <Nom>`, avec un ID attribué une
  fois dans l'ordre de livraison.
- Retirer les propriétés `type`, `order` et `spec` du frontmatter ; ajouter la
  case à cocher `top_prio`.
- Archiver automatiquement les tickets `Livrée` et retirer `.obsidian/` du
  dépôt.
- Reformater les brouillons, vérifier les tickets `Backlog`, trancher les
  refus.
- Retravailler les epics, ajouter leurs dépendances, en créer si le récit le
  demande, et aligner la roadmap.
- Mettre `AGENTS.md`, `docs/WORKFLOW.md`, `docs/PRODUIT.md`, les modèles et les tableaux en
  accord avec ces décisions.

Hors périmètre : toute ligne de code, tout commentaire de code, toute décision
d'architecture. Le renommage des fichiers ne touche que `docs/` et les
documents de référence.

## S1 — Renommer, renuméroter, archiver

**En tant que** product-owner, **je veux** des noms de tickets stables et lisibles,
**afin que** le tableau, les liens et les branches ne se contredisent plus.

**Particularités.**
- Format `<ID>-<Type> • <Nom>` ; le type vit dans le nom, plus dans le
  frontmatter.
- ID entier, attribué une fois, sans trou ni réutilisation ; aucune propriété
  d'ordre ne le double. `top_prio` est une case à cocher.
- Les tickets `Livrée` et `Refusée` rejoignent `Archives/` dans la même foulée
  que la transition ; l'archivage n'est jamais une tâche séparée.
- `.obsidian/` est ajouté au `.gitignore` et retiré de l'index git ; les fichiers
  locaux restent intacts.
- Les refus sont archivés aussi ; ils se rouvrent depuis l'archive avec une
  story nouvelle, jamais par oubli.

**Critère observable.** Le tableau ne montre que le travail vivant ; chaque
fichier de `Archives/` porte un ID et un type ; aucun lien Obsidian ne pointe
vers un ancien nom.

## S2 — Retravailler les epics et la roadmap

**En tant que** product-owner, **je veux** des epics dépendants et une roadmap qui
les reflète, **afin que** l'ordre des intentions soit lisible avant celui des
tickets.

**Particularités.**
- Chaque epic déclare `depends_on` en liens Obsidian ; la dépendance se répète
  dans le « Dépend de. ».
- Deux intentions nouvelles : EPIC 4 (Vues et modules) et EPIC 5 (Le web comme
  ressource). EPIC 6 remplace le fichier vide « Features IA ».
- La roadmap dit les livrés par ID, les vivants, les refus, les dépendances
  d'epics et les décisions du 2026-12-10.
- Aucun epic ne se transforme en dossier de tickets : le lien va du ticket vers
  l'epic.

**Critère observable.** Le tableau des epics affiche `depends_on` ; la roadmap
nomme les sept epics et leurs dépendances ; aucun ticket ne désigne un epic
inexistant.

## S3 — Mettre la documentation en accord

**En tant que** product-owner, **je veux** que les documents de référence disent
la même chose que le tableau, **afin qu'un agent qui reprend après un `clear` ne
réapprenne pas les anciennes règles.

**Particularités.**
- `AGENTS.md` : types `doc`/`gestion`, format `<ID>-<Type>`, frontmatter
  `status`/`top_prio`/`depends_on`/`epic`/`branch`/`branch_url`, archivage
  automatique, `.obsidian/` local, renvoi vers le ticket 6 pour le renommage
  dérivé.
- `docs/WORKFLOW.md` : identité, types dans le nom, `top_prio`, archivage, livraison
  sans `.obsidian/`.
- `docs/PRODUIT.md` : la référence à l'ancien F4.5 devient le ticket 6.
- Les modèles de ticket, story et epic portent le nouveau format,
  `top_prio` et `depends_on`.
- Les commentaires de code et les identifiants techniques ne sont pas touchés.

**Critère observable.** Je cherche `management`, `F<n>` ou `.obsidian/` versionné
dans `AGENTS.md`, `docs/WORKFLOW.md`, `docs/PRODUIT.md` et les modèles : je ne trouve plus
l'ancienne règle. Les commentaires de code peuvent encore porter un ancien
numéro : c'est assumé, le code n'est pas dans ce périmètre.

## À vérifier

- [x] Chaque ticket vivant est nommé `<ID>-<Type> • <Nom>`, sans `type`, `order` ni `spec` dans le frontmatter, et porte `top_prio`.
- [x] Les tickets livrés et refusés sont dans `Archives/` ; le kanban ne montre que le travail vivant.
- [x] Les colonnes du tableau sont `Backlog`, `Next up`, `En cours`, `En pause`, `À vérifier`, `À review`, `À merge`, `Refusée`.
- [x] `.obsidian/` n'apparaît plus dans `git status` et reste présent sur le disque.
- [x] Le tableau des epics affiche les dépendances ; EPIC 4, 5 et 6 existent.
- [x] La roadmap ne cite plus les anciens `F<n>` et dit les décisions du 2026-12-10.
- [x] Demander une revue avec une case de `## À vérifier` encore vide produit un warning nommant la case, et aucune revue ne démarre.
- [x] Aucun fichier de code n'a été modifié par la passe.

## Synthèse de session

**2026-12-10 — Passe de structure du pilotage**

- **État.** Branche `gestion-doc/passe-tickets` : tickets renommés `<ID>-<Type> • <Nom>`, frontmatter allégé (`type`, `order`, `spec` retirés, `top_prio` ajouté), livrés et refusés archivés, `.obsidian/` ignoré et retiré de l'index, epics 0 à 6 réécrits (4 et 5 créés, 6 remplace Features IA), statut `Code review` renommé `À review`, roadmap et workflow alignés.
- **Tranché.** ID unique dans l'ordre de livraison, sans réutilisation ; types `feature/doc/gestion/bug/refacto` dans le nom seulement ; frontmatter réduit à `status`, `top_prio`, `depends_on`, `epic`, `branch`, `branch_url` ; `top_prio` en case à cocher ; archivage automatique à `Livrée` et `Refusée` ; statuts `Backlog` et `Next up` ; la revue ne se déclenche que sur demande explicite de l'utilisateur, et un warning nomme toute case de `## À vérifier` encore vide ; 30 refusé (le papier est l'identité) ; 29 cherche en ligne dans le panneau, sans modale ni remplacement silencieux.
- **Ouvert.** 13 (structure des dossiers et réécriture réversible), 21 (fournisseur et confidentialité), 27 (préfixes et champ par coffre), 28 (format des vues, onglet réseau), 29 (sources et copie téléchargée) ; 23 est `Next up`.
- **Ensuite.** Suivre la liste `## À vérifier` ci-dessus, puis passer `À vérifier` ; ne pas committer sans autorisation.
