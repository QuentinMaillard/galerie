---
status: Livrée
type: feature
order: 3
depends_on:
  - "[[F1 — Visionneuse plein écran]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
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
  réessayer, effacée au succès et au plus tard après huit secondes. C'est la
  seule exception admise à « aucune interface ».
- Des bascules rapides sur la même œuvre laissent l'état du dernier clic : pas
  de file d'écritures contradictoires, pas de retour en arrière fantôme.
- Valeur écrite dans le fichier : `XMP-xmp:Marked = true`. Retirer le favori
  supprime la propriété ; on n'écrit jamais « faux » ni « non favori ».
- `Marked` est un booléen XMP standard, distinct de `XMP-xmp:Label` : les
  étiquettes couleur de macOS ou de Windows ne sont ni lues ni modifiées. Le
  favori reste donc embarqué dans le fichier après une copie, un déplacement ou
  un passage par une clé USB, et reste lisible par un outil XMP sous Windows ou
  Linux (même si l'Explorateur ne l'affiche pas dans ses colonnes).
- Une étiquette préexistante d'une autre provenance est conservée, puisque
  l'app n'écrit pas dans `Label`.
- Une écriture venue de l'app ne fait ni clignoter la grille, ni régénérer la
  miniature, ni sauter la position de défilement.
- Lecture tolérante : `Marked` est reconnu en booléen, en nombre ou en texte
  (`true`, `1`), champ absent = non favori. Si le fichier dit autre chose que
  l'index, le fichier gagne et le cœur se rafraîchit ; le favori de l'index
  n'est qu'un cache reconstructible.
- Aucun compteur de favoris, aucune section dédiée : le filtre (F5) suffit.
  Pas de cœur en sélection multiple (F10), pas de raccourci de grille au-delà du
  clic : `F` reste le geste du plein écran.

**Critère observable.** Je mets un cœur depuis la grille sans ouvrir l'œuvre, je
ferme l'app, je rouvre le fichier avec un autre outil : `XMP-xmp:Marked` vaut
`true`, et une étiquette couleur préexistante est restée intacte. Je copie le
fichier sur une clé USB et je le relis sous Windows avec un outil XMP : le
favori y est toujours. Je relance l'app : le cœur est plein. Je retire le cœur :
`Marked` a disparu, l'étiquette couleur est toujours là. Sur une copie en
lecture seule (dossier temporaire, jamais `oeuvres/`), le cœur revient en
arrière, « non enregistré » s'affiche, et le réessai aboutit une fois le droit
rendu. (Spec §11.2 et §11.4, partiellement)

**Dépend de.** F1 pour le geste plein écran ; écriture métadonnées.

## Synthèse de session

2026-12-08

- État : implémentée avec `XMP-xmp:Marked` ; clic grille réel, `F`, panneau, redémarrage, échec/réessai et effacement de la mention vérifiés sur copies dans /tmp ; cœur de grille confiné sous la visionneuse (z-index) ; 82 tests, typechecks, svelte-check et build verts.
- Tranché : le favori est le booléen XMP standard `Marked`, jamais `Label` ; les étiquettes couleur macOS/Windows restent intactes et le favori voyage avec le fichier (clé USB, Windows, Linux). Retrait = suppression de la propriété. Le fichier gagne sur le cache ; écritures sérialisées par œuvre, dernier clic gagne, état persisté mis à jour à chaque succès. La mention d'échec s'efface au succès ou après huit secondes.
- Ouvert : `oeuvres/Katsushika_Hokusai_Ashikaga-Gyodozan-Bridge-of-Heaven_1830.jpg` est un WebP renommé en `.jpg` ; exiftool refuse d'y écrire. Le favori y échouera tant que le fichier n'est pas renommé (l'app ne renomme jamais). Décider si le scan doit détecter ce type d'anomalie.
- Ensuite : livrée après constat manuel ; F4 prend la suite.
- Pendant le dev de F3 (hors story) : verrou d'instance unique et packaging macOS `npm run package:mac` ajoutés pour tester sans empiler les instances Electron ; `release/` ignoré par git.
