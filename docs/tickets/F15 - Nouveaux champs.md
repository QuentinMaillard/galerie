---
status: À affiner
type: feature
order: 15
depends_on:
  - "[[F4 — Édition des champs]]"
epic:
spec: §4, §8
---

# F15 — Deux champs de plus : vu en vrai, commentaire

**Valeur.** Tenir la galerie comme un carnet : savoir ce qu'on a vu de ses yeux
et garder, sous l'œuvre, la phrase qu'elle a laissée.

**Préalable.** Ces deux champs n'existent pas dans `specs.md` §4. Le tableau des
métadonnées doit les accueillir, avec un stockage standard et transportable,
avant que la story puisse passer `Prête`.

## S1 — Marquer une œuvre vue en vrai

**En tant qu'**amateur, **quand** j'ai vu l'œuvre dans un musée ou chez
quelqu'un, **je veux** le noter dans son panneau, **afin de** distinguer l'œuvre
rencontrée de sa reproduction.

**Particularités.**
- Un booléen discret dans le panneau d'informations, libellé « Vu en vrai »,
  distinct du favori ; ni étoile, ni cœur, ni étiquette couleur.
- L'état vrai s'écrit dans le fichier, l'état faux efface le champ ; aucune
  écriture si l'état ne change pas.
- Champ standard, lisible hors de l'app et transporté avec le fichier.
  L'exigence produit : il ne dépend ni de macOS ni de Windows, et il ne se
  confond jamais avec `XMP-xmp:Marked`.
- Si aucun booléen standard ne convient, la valeur réservée « vu en vrai » dans
  les mots-clés standard fait foi ; elle apparaît alors dans les tags, ce qui
  est acceptable.
- Ni filtre dédié, ni regroupement, ni compteur dans cette story. Le champ se
  lit et s'écrit, rien de plus.
- Panneau seulement : aucun indice dans la grille, aucune légende modifiée.

**Critère observable.** J'ouvre une œuvre, j'active « Vu en vrai », je ferme
l'app : le fichier porte l'information, lisible dans un outil de métadonnées ;
je la désactive, le champ disparaît. Les autres métadonnées n'ont pas bougé.

## S2 — Commenter une œuvre

**En tant qu'**amateur, **quand** une œuvre me laisse une pensée, **je veux**
l'écrire sous elle, **afin de** garder aussi ce que j'en ai dit.

**Particularités.**
- Un texte libre court, une à trois lignes, sans mise en forme, dans le panneau
  d'informations : pas de titre de commentaire, pas d'auteur, pas d'horodatage.
- Écriture à la sortie du champ, sans bouton « Enregistrer » ; un commentaire
  vidé efface le champ du fichier. Pas d'écriture à chaque frappe.
- Adossé à la description standard du fichier (`XMP-dc:Description`), donc
  lisible ailleurs ; il ne remplace ni le titre ni la légende de la grille.
- Aucune icône ni badge sur la vignette : le commentaire se découvre dans le
  panneau, pas dans la grille.
- Le commentaire n'entre pas dans la recherche de F5 dans cette story.
- Hors périmètre : commentaires multiples, fil de discussion, citations,
  mise en forme riche.

**Critère observable.** J'écris « Vue à Orsay, plus grande que je ne croyais »,
je quitte le champ : le fichier porte le commentaire ; je le vide : il
disparaît. Rien ne change dans la grille.

**Dépend de.** [[F4 — Édition des champs]] (panneau d'édition et écriture
immédiate), livré.
