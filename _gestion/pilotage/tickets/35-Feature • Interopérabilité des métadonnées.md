---
status: Backlog
top_prio: false
depends_on:
  - "[[27-Refacto • Les champs structurés deviennent des tags préfixés]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
branch:
branch_url:
---

# 35-Feature • Interopérabilité des métadonnées

**Valeur.** Mes œuvres restent lisibles par les autres outils, sans renoncer au
vocabulaire de la galerie.

## S1 — Choisir ce que le fichier expose

**En tant qu'**amateur qui prête ses fichiers à d'autres logiciels, **quand**
j'ouvre les réglages d'un coffre, **je veux** décider si mes champs custom sont
aussi écrits dans les propriétés standard, **afin que** mes œuvres restent
exploitables ailleurs.

**Particularités (propositions à trancher).**
- Double écriture optionnelle : un champ custom peut être recopié dans une
  propriété standard (`XMP-dc:Type`, `XMP-iptcCore:IntellectualGenre`,
  `XMP-dc:Relation`…), en plus du tag préfixé.
- Les champs conventionnés (titre, artiste, année, favori, commentaire) restent
  dans leurs propriétés propres ; la question porte sur les champs custom.
- En cas de désaccord entre tag et propriété standard, une source gagne : à
  trancher, lecture comme écriture.
- Désactiver la double écriture ne supprime rien dans les fichiers existants,
  sauf action explicite.
- Aucun fichier migré en silence.

## Hors périmètre
- Choisir un vocabulaire tiers (IPTC, Dublin Core complet, Schema.org).
- Import/export de schéma ou conversion vers un autre catalogue.

## Questions ouvertes à trancher

1. La double écriture est-elle un réglage du coffre ou de l'app ?
2. Quels champs custom sont éligibles : tous, ou seulement ceux qui ont un
   équivalent standard ?
3. En cas de désaccord, le tag préfixé fait-il toujours foi ?

## À vérifier

<!-- Provisoire : la liste complète s'écrit à la passe Next up. -->

- [ ] J'active la double écriture sur un champ : le fichier porte le tag et la propriété standard.
- [ ] Je la désactive : les fichiers existants restent intacts.
- [ ] Un désaccord entre les deux sources est résolu selon la règle retenue.
