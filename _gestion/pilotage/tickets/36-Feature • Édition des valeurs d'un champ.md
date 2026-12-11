---
status: À vérifier
top_prio: false
depends_on:
  - "[[27-Refacto • Les champs structurés deviennent des tags préfixés]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
branch: feat/valeurs-de-champ
branch_url:
---

# 36-Feature • Édition des valeurs d'un champ

**Valeur.** Je nettoie le vocabulaire d'un coffre sans ouvrir chaque image : une
valeur mal orthographiée se corrige une fois, et toutes les œuvres qui la
portent suivent.

## S1 — Corriger une valeur partout

**En tant qu'**amateur, **quand** je vois « impressionnisme » à côté de
« Impressionnisme », **je veux** renommer ou supprimer cette valeur depuis les
réglages, **afin que** le vocabulaire reste cohérent sans passer par chaque
fiche.

**Particularités.**
- Une icône discrète par champ custom texte, dans les réglages (« Valeurs de
  {libellé} ») ; elle ouvre une modale par-dessus la feuille, sans la fermer.
- La modale liste les valeurs distinctes du champ dans le coffre, avec le nombre
  d'œuvres qui les portent, triées alphabétiquement.
- Renommer réécrit le tag préfixé de chaque image concernée ; supprimer retire
  le tag. Les autres champs, les tags libres et les préfixes inconnus sont
  intacts.
- Comparaison insensible à la casse et aux accents : renommer « ecole » quand
  « École » existe est refusé (pas de fusion silencieuse).
- Le nom de valeur est borné comme à la saisie (64 octets préfixe compris) ; un
  renommage vide est refusé.
- L'opération s'applique immédiatement, indépendamment du brouillon des
  réglages ; le catalogue, les filtres et l'autocomplétion suivent.
- Les champs booléens et les champs Base n'ont pas cette icône : une valeur
  booléenne vaut vrai/absent, et effacer un titre ou un artiste n'est pas une
  opération de vocabulaire.

**Critère observable.** Sur une copie, je renomme « Impressionnisme » en
« Impressionnisme français » : chaque image portant l'ancien tag porte le
nouveau, les autres métadonnées sont intactes, la modale et le filtre affichent
la nouvelle valeur ; une suppression retire le tag partout.

**Dépend de.** 27.

## Hors périmètre

- Fusion automatique de deux valeurs proches.
- Édition des valeurs conventionnées (titre, artiste, année, favori,
  commentaire).
- Renommage en masse depuis la grille ou la visionneuse.

## Synthèse de session

2026-12-11 — État : S1 implémentée sur `feat/valeurs-de-champ` ; 498 tests verts, `tsc` et build OK.
Tranché : icône discrète seulement pour les champs custom texte, modale par-dessus les réglages ; Base et booléens exclus.
Tranché : `countFieldValues`, `replaceFieldValue`, `removeFieldValue`, `fieldValueError` dans `src/shared/fieldValues.ts` ; `normalizeText`/`compareText` déplacés dans `src/shared/text.ts`.
Tranché : `fields:values` et `fields:value-edit` écrivent immédiatement, hors brouillon, puis rafraîchissent catalogue, autocomplétion et valeurs.
Tranché : renommage vers une valeur existante refusé plutôt que fusionné ; comparaison insensible casse/accents ; 64 octets préfixe compris.
Corrigé : Échap ferme la modale seule, puis les réglages ; le raccourci global d'App ne ferme plus la feuille derrière elle.
Vérifié en direct (CDP) sur `/tmp/galerie-valeurs-test` : renommage et suppression propagés, tags libres intacts ; Échap en deux temps.
Ouvert : vérification manuelle sur une copie du coffre ; aucune image de `oeuvres/` modifiée, coffre temporaire retiré.
Ensuite : suivre `## À vérifier`, puis revue seulement sur demande explicite.
