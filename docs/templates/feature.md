<!--
Modèle d'une feature. Un fichier par feature, dans `docs/features/`.

Le frontmatter est un contrat lu par `docs/features.base` : ne pas renommer les
propriétés. `status` doit valoir exactement l'un des états du tableau :
"À affiner", "Prête", "En cours", "À vérifier", "Livrée", "Refusée".
`order` fixe l'ordre de livraison, sans trous ni doublons.
-->
---
status: À affiner
order: 99
depends_on: []
spec: ""
---

# F<n> — <nom de la feature>

**Valeur.** <une phrase, du point de vue de l'amateur : ce qu'il gagne, non ce
que le code fait.>

## S1 — <l'acte>

**En tant que** <rôle>, **quand** <situation>, **je veux** <intention>, **afin
de** <bénéfice>.

**Particularités.**
- <décision d'interface, cas limite, refus explicite>

**Critère observable.** <ce que je fais, ce que je vois>

**Dépend de.** <identifiant de feature, ou « Rien »>.
