<!--
Modèle d'un ticket. Un fichier par ticket, dans `docs/tickets/`.

Le frontmatter est un contrat lu par `docs/tickets.base` : ne pas renommer les
propriétés. `status` doit valoir exactement l'un des états du tableau :
"À affiner", "Prête", "En cours", "En pause", "À vérifier", "Code review",
"À merge", "Livrée", "Refusée".
`type` doit valoir exactement : "feature", "management", "bug", "refacto",
"other". Une feature est une capacité de l'app ; management couvre l'outillage,
la documentation et les décisions ; bug, refacto et other parlent d'eux-mêmes.
`order` fixe l'ordre de livraison, sans trous ni doublons.
`depends_on` et `epic` portent des liens Obsidian (`"[[F4 — …]]"`,
`"[[EPIC 1 — …]]"`), jamais des identifiants nus ; laisser vide quand il n'y a
ni dépendance ni epic.
`branch` nomme la branche courte ouverte à l'entrée de `En cours`
(`<type>/<slug>`, par exemple `feat/metadata-writer`) ; laisser vide avant.
`branch_url` porte le lien GitHub de cette branche
(`https://github.com/QuentinMaillard/galerie/tree/<branch>`), rempli dès
qu'elle est poussée, vidé à `Livrée` quand la branche est supprimée.
Une fois `Livrée`, le fichier quitte `docs/tickets/` pour
`docs/tickets/Archives/`.
-->
---
status: À affiner
type: feature
order: 99
depends_on: []
epic:
spec: ""
branch:
branch_url:
---

# F<n> — <nom du ticket>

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
