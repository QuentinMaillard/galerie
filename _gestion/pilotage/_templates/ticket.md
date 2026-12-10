<!--
Modèle d'un ticket. Un fichier par ticket, dans `_gestion/pilotage/tickets/`.

Le nom du fichier porte l'identité du ticket : `<ID>-<Type> • <Nom>`, par
exemple `13-Feature • Réglages`. L'ID est un entier attribué une seule fois, dans
l'ordre de création, sans trou et sans réutilisation ; il ne change jamais, même
si l'ordre de livraison change. Un ticket livré garde son ID dans l'archive.

Le frontmatter est un contrat lu par `_gestion/pilotage/tickets.base` : ne pas renommer les
propriétés. `status` doit valoir exactement l'un des états du tableau :
"Backlog", "Next up", "En cours", "En pause", "À vérifier", "À review",
"À merge", "Livrée", "Refusée".
Le type vit dans le nom du fichier, pas dans le frontmatter : il doit valoir
exactement, en minuscules, "feature", "doc", "gestion", "bug" ou "refacto". Une
feature est une capacité visible de l'app ; doc couvre la spec de référence
(`docs/PRODUIT.md`), la documentation, le workflow, les modèles, les skills et
les agents ; gestion couvre la tenue du projet
(tickets, epics, kanban, pilotage, livraisons) ; bug et refacto parlent d'eux-mêmes.
`top_prio` est une case à cocher : vrai pour un ticket à regarder en premier,
faux sinon. L'ID identifie ; aucune propriété d'ordre ne double le tableau.
`depends_on` et `epic` portent des liens Obsidian vers le nom complet du fichier
(`"[[5-Feature • Édition des champs]]"`, `"[[EPIC 1 — Créer des modes différents]]"`),
jamais des identifiants nus ; laisser vide quand il n'y a ni dépendance ni epic.
`branch` nomme la branche courte ouverte à l'entrée de `En cours`
(`<type>/<slug>`, par exemple `feat/metadata-writer`, `doc/grammaire`,
`gestion/passe-tickets`) ; laisser vide avant.
`branch_url` porte le lien GitHub de cette branche
(`https://github.com/QuentinMaillard/galerie/tree/<branch>`), rempli dès
qu'elle est poussée, vidé à `Livrée` quand la branche est supprimée.
Une fois `Livrée` ou `Refusée`, le fichier rejoint `_gestion/pilotage/tickets/Archives/` dans
la même foulée que la transition : l'archivage n'est pas une tâche séparée.

Definition of Ready, cinq lignes : la valeur, la story et le critère observable
tiennent chacun en une phrase ; `## À vérifier` compte de trois à sept cases ;
les dépendances et le hors-périmètre sont nommés. Un ticket tient en une session
d'agent et livre un incrément démontrable ; au-delà de trois stories ou d'une
journée estimée, il se découpe.
-->
---
status: Backlog
top_prio: false
depends_on: []
epic:
branch:
branch_url:
---

# <ID>-<Type> • <nom du ticket>

**Valeur.** <une phrase, du point de vue de l'amateur : ce qu'il gagne, non ce
que le code fait.>

## S1 — <l'acte>

**En tant que** <rôle>, **quand** <situation>, **je veux** <intention>, **afin
de** <bénéfice>.

**Particularités.**
- <décision d'interface, cas limite, refus explicite>

**Critère observable.** <ce que je fais, ce que je vois>

**Dépend de.** <lien vers le ticket, ou « Rien »>.

## À vérifier

<!-- Ce que l'utilisateur fait pour valider le ticket, dans l'app. Une case par
geste ou constat ; le product-owner les coche au constat. Le product-owner écrit
la liste avec la story, l'implémenteur la complète si un cas nouveau apparaît. -->

- [ ] <geste> → <résultat attendu>

## Revue

<!-- À remplir quand l'utilisateur demande la revue. Cinq lignes, pas une de
plus. Le packet ne remplace pas le diff : le diff dit ce qui a changé, le packet
dit pourquoi, ce qui reste risqué et ce qui a déjà été vérifié. -->

- **Fichiers touchés.** <liste courte>
- **Risques.** <ce qui pourrait casser, ou « Rien de notable »>
- **Tests exécutés.** <commande et résultat>
- **Vérifications manuelles.** <ce qui a été constaté à la main>
- **Questions ouvertes.** <ce qui reste à trancher, ou « Rien »>

## Synthèse de session

<!-- Mémoire du dossier, lue par l'agent suivant. Réécrite à chaque compression
(plugin dcp), jamais cumulée : dix lignes au plus, datées, dans l'ordre
ci-dessous. L'historique vit dans git ; supprimer cette section d'un ticket
qui n'a pas encore vécu. -->

**<AAAA-MM-JJ> — <thème de la session>**
- **État.** <statut du ticket et où en est l'implémentation, en une phrase>
- **Tranché.** <les décisions prises et leur raison, une puce par décision>
- **Ouvert.** <les questions encore vives, ou « Rien »>
- **Ensuite.** <l'action attendue, et de qui>
