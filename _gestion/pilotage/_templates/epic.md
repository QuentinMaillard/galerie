<!--
Modèle d'un epic. Un fichier par epic, dans `_gestion/pilotage/epics/`.

Un epic est une intention large qui regroupe plusieurs tickets ; il ne se
découpe pas en stories et ne se constate pas seul : ce sont les tickets qui se
livrent. Ses colonnes sont celles de `_gestion/pilotage/epics.base` :
"Backlog", "Next up", "En cours", "Livrée".
`order` fixe l'ordre de lecture, sans trous ni doublons.
`depends_on` porte les epics dont celui-ci hérite, sous forme de liens Obsidian
vers le nom complet du fichier (`"[[EPIC 0 — La galerie contemplative]]"`),
jamais des identifiants nus. Un epic fondateur laisse la liste vide.
-->
---
status: Backlog
order: 99
depends_on: []
---

# EPIC <n> — <nom de l'epic>

**Valeur.** <une phrase, du point de vue de l'amateur : ce que l'app y gagne, non
ce que le code fait.>

**Description.** <quelques lignes ou puces : ce que l'epic recouvre, ce qu'il
exclut, et comment on saura qu'il est abouti.>

**Dépend de.** <lien vers l'epic amont, ou « Rien » ; la même liste que le
frontmatter.>

## Tickets

<!-- Vue « Liste » de `_gestion/pilotage/tickets.base`, filtrée sur les tickets qui portent ce
fichier dans leur propriété `epic`. Se remplit d'elle-même ; ne pas y écrire à
la main. -->

![[tickets.base#Tickets de l'EPIC]]
