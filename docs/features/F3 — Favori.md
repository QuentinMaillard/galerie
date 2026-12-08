---
status: Prête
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
  Glyphe de 14 px, zone cliquable de 28 px, encre à 40 % qui monte à 100 % au
  survol du cœur seul. Clic = bascule ; le clic n'ouvre jamais l'œuvre.
  Une œuvre favorite garde son cœur visible, plein, très pâle (≈ 35 %), sans
  animation permanente.
- Plein écran : `F` ou double-clic. Retour visuel bref et discret : un
  battement d'opacité, jamais d'échelle ni de rebond. Pendant le diaporama, `F`
  bascule sans interrompre le défilement.
- Panneau `I` : le cœur, déjà visible en lecture (F2), devient cliquable avec la
  même bascule. Le champ éditable reste l'affaire de F4.
- Bascule optimiste : le cœur change immédiatement. En cas d'échec d'écriture,
  il revient en arrière et une mention « non enregistré » propose de réessayer.
  Jamais de dialogue modal.
- La mention d'échec est une seule ligne, 11 px, encre à 45 %, centrée à 12 px
  du bas de la fenêtre, identique en grille et en plein écran, cliquable pour
  réessayer, effacée au succès. C'est la seule exception admise à « aucune
  interface ».
- Des bascules rapides sur la même œuvre laissent l'état du dernier clic : pas
  de file d'écritures contradictoires, pas de retour en arrière fantôme.
- Valeur écrite dans le fichier : `XMP-xmp:Label = favori`. Retirer le favori
  supprime la valeur ; on n'écrit pas « non favori ».
- Une étiquette préexistante d'une autre provenance est conservée.
- Une écriture venue de l'app ne fait ni clignoter la grille, ni régénérer la
  miniature, ni sauter la position de défilement.
- Lecture tolérante : `favori` est reconnu après trim et sans tenir compte de la
  casse. Si le fichier dit autre chose que l'index, le fichier gagne et le cœur
  se rafraîchit ; le favori de l'index n'est qu'un cache.
- Aucun compteur de favoris, aucune section dédiée : le filtre (F5) suffit.
  Pas de cœur en sélection multiple (F10), pas de raccourci de grille au-delà du
  clic : `F` reste le geste du plein écran.

**Critère observable.** Je mets un cœur depuis la grille sans ouvrir l'œuvre, je
ferme l'app, je rouvre le fichier avec un autre outil : l'étiquette y est. Je
relance l'app : le cœur est toujours plein. Je retire le cœur : l'étiquette a
disparu. Sur une copie en lecture seule (dossier temporaire, jamais `oeuvres/`),
le cœur revient en arrière, « non enregistré » s'affiche, et le réessai aboutit
une fois le droit rendu. (Spec §11.2 et §11.4, partiellement)

**Dépend de.** F1 pour le geste plein écran ; écriture métadonnées.
