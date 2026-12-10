---
status: Backlog
top_prio: false
depends_on:
  - "[[13-Feature • Réglages]]"
  - "[[20-Feature • Coffres à la Obsidian]]"
  - "[[26-Feature • Les dossiers sont des lieux]]"
  - "[[6-Feature • Utiliser le nom de fichier comme métadonnée]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
branch:
branch_url:
---

# 33-Feature • Structure des dossiers et nom des fichiers

**Valeur.** La galerie devine les champs à partir du rangement que j'ai déjà
fait, sans que je les ressaisisse.

## S1 — Décrire la structure des dossiers et le nom des fichiers

**En tant qu'**amateur qui a déjà rangé ses fichiers, **quand** j'ouvre les
réglages du coffre, **je veux** associer mes niveaux de dossier et les motifs de
mes noms de fichiers à des champs existants, **afin que** la galerie propose des
valeurs justes sans que je les ressaisisse.

**Particularités (propositions à trancher).**
- Par coffre, l'utilisateur associe un niveau de dossier (dossier de l'œuvre,
  parent, grand-parent…) à un champ existant : artiste, mouvement, type,
  collection, ou champ personnalisé. La lecture reste une suggestion ; elle ne
  s'écrit jamais seule.
- Sans réglage, on garde le comportement actuel : le dossier parent est suggéré
  quand aucun filtre n'est actif, le dossier filtré quand un filtre de lieu
  l'est. Aucune persistance de structure n'est inventée.
- L'utilisateur peut décrire le motif de ses noms de fichiers (`Artiste_Titre_Année`,
  ou tout autre ordre) et l'associer aux champs correspondants. Le motif sert à
  proposer, jamais à écrire en silence ; le comportement par défaut de 6 ne
  s'active qu'avec ce réglage.
- Une action explicite peut réécrire les métadonnées de toutes les œuvres du
  coffre selon cette structure. Avant : un avertissement clair. Pendant : un état
  de l'état précédent est gardé en mémoire de session. Après : l'annulation n'est
  plus possible ; le changement est définitif. Aucun fichier n'est déplacé ni
  supprimé ; le nom dérivé suit l'écriture (6).
- Les écritures se font par les mêmes champs standard que l'édition manuelle,
  sans toucher aux autres métadonnées.
- L'interface de ce réglage vit dans l'écran de 13 ; le réglage lui-même est du
  coffre, comme les champs.
- Hors périmètre : un éditeur de règles conditionnelles, des expressions
  régulières, une réécriture automatique au scan, et un historique persistant des
  migrations.

**Critère observable.** Sur une copie du coffre, j'associe le dossier parent au
champ artiste et le motif `Artiste_Titre_Année` ; les œuvres dont le nom suit ce
motif affichent une proposition d'artiste, sans écriture. Je lance la réécriture
explicite : les champs sont remplis et les noms suivent ; avant relance, je peux
annuler ; après relance, je ne peux plus.

**Dépend de.** [[13-Feature • Réglages]] (écran qui porte l'interface),
[[20-Feature • Coffres à la Obsidian]] (réglage du coffre),
[[26-Feature • Les dossiers sont des lieux]] (suggestion de lieu) et
[[6-Feature • Utiliser le nom de fichier comme métadonnée]] (motif de nom),
livrés.

## Questions ouvertes à trancher

1. La structure de dossiers et le motif de nom sont-ils un réglage du coffre ou
   de l'app ? Le ticket penche pour le coffre, comme les champs.
2. La réécriture en masse concerne-t-elle toutes les œuvres ou seulement celles
   dont les champs sont vides ? La valeur par défaut devrait être « vides
   seulement » ; la réécriture des champs existants doit être une seconde
   confirmation.
3. L'annulation de session couvre-t-elle aussi les renommages de fichiers, ou
   seulement les métadonnées ? Renommer en arrière est possible, mais doit être
   explicite.
4. Que devient une association de champ si le champ est supprimé ou renommé ?
5. Le motif de nom accepte-t-il des séparateurs libres, ou seulement `_` et `-` ?

## À vérifier

<!-- Provisoire : la liste complète s'écrit à la passe Next up, quand les
arbitrages ci-dessus sont rendus. -->

- [ ] Sans réglage, je parcours la galerie : le dossier parent reste suggéré quand aucun filtre n'est actif, le dossier filtré quand un filtre de lieu l'est.
- [ ] J'associe un niveau de dossier à un champ existant : une suggestion apparaît, sans écriture.
- [ ] Je décris le motif `Artiste_Titre_Année` et l'associe aux champs : les œuvres conformes affichent une proposition, sans écriture.
- [ ] Je lance la réécriture explicite sur une copie du coffre : un avertissement précède, les champs sont remplis, les noms suivent.
- [ ] Avant relance, j'annule : l'état précédent revient.
- [ ] Après relance, l'annulation n'est plus possible ; aucun fichier n'a été déplacé ni supprimé.
