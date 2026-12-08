---
status: À affiner
order: 3
depends_on:
  - F1
spec: §11.2, §11.4
---

# F3 — Favori

## S1 — Marquer ce qui m'a touché

**En tant qu'amateur, je veux marquer une œuvre d'un cœur en un geste, afin de
retrouver ce qui m'a touché.**

**Particularités.**
- Grille : au survol seulement, un voile très léger et un cœur fin en coin.
  Clic = bascule. Une œuvre favorite garde son cœur visible, plein, sans
  animation permanente.
- Plein écran : `F` ou double-clic. Retour visuel bref et discret : un
  battement d'opacité, jamais d'échelle ni de rebond.
- Bascule optimiste : le cœur change immédiatement. En cas d'échec d'écriture,
  il revient en arrière et une mention discrète « non enregistré » propose de
  réessayer. Jamais de dialogue modal.
- Valeur écrite dans le fichier : `XMP-xmp:Label = favori`. Retirer le favori
  supprime la valeur ; on n'écrit pas « non favori ».
- Une étiquette préexistante d'une autre provenance est conservée tant qu'on
  ne touche pas au cœur. La basculer l'écrase — cas rare, accepté.
- Aucun compteur de favoris, aucune section dédiée : le filtre (F5) suffit.

**Critère observable.** Je mets un cœur, je ferme l'app, je rouvre le fichier
avec un autre outil : l'étiquette y est. Je retire le cœur : elle a disparu.
(Spec §11.2 et §11.4, partiellement)

**Dépend de.** F1 pour le geste plein écran ; écriture métadonnées.
