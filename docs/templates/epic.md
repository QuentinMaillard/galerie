<!--
Modèle d'un epic. Un fichier par epic, dans `docs/epics/`.

Un epic est une intention large qui regroupe plusieurs tickets ; il ne se
découpe pas en stories et ne se constate pas seul : ce sont les tickets qui se
livrent. Ses colonnes sont celles de `docs/epics.base` :
"À affiner", "Prête", "En cours", "Livrée".
`order` fixe l'ordre de lecture, sans trous ni doublons.
-->
---
status: À affiner
order: 99
---

# EPIC <n> — <nom de l'epic>

**Valeur.** <une phrase, du point de vue de l'amateur : ce que l'app y gagne, non
ce que le code fait.>

**Description.** <quelques lignes ou puces : ce que l'epic recouvre, ce qu'il
exclut, et comment on saura qu'il est abouti.>

## Tickets

<!-- Vue « Liste » de `docs/tickets.base`, filtrée sur les tickets qui portent ce
fichier dans leur propriété `epic`. Se remplit d'elle-même ; ne pas y écrire à
la main. -->

![[tickets.base#Tickets de l'EPIC]]
