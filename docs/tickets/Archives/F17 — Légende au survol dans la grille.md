---
type: feature
order: 17
depends_on:
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §6.1
status: Livrée
---

# F17 — Légende au survol dans la grille

**Valeur.** Identifier une œuvre d'un simple regard posé sur la grille, sans
quitter la contemplation ni ouvrir la visionneuse.

## S1 — Lire la légende au survol

**En tant qu'**amateur, **quand** je survole une vignette — ou l'atteins au
clavier —, **je veux** lire son titre, son artiste et son année en
surimpression, **afin de** l'identifier sans ouvrir la visionneuse.

**Particularités.**
- Surimpression basse sur un dégradé sombre très doux, en deux lignes ; la
  grille ne bouge pas et le cœur garde sa place en coin.
- Même apparition au clavier (`focus-visible`) qu'au survol.
- Titre : `XMP-dc:Title`, à défaut le nom du fichier. Artiste et année suivent
  sur la seconde ligne, séparés par une virgule ; un champ vide est omis, sans
  virgule orpheline ni ligne vide.
- L'année affichée est celle de la date de création.
- La légende ne dépend pas de l'ouverture préalable de l'œuvre : au
  préchauffage, les champs absents sont dérivés du nom `Artiste_Titre_Année` et
  écrits dans le fichier.
- Un nom hors convention ne remplit rien : le fichier garde son nom comme
  titre. Rien d'autre n'apparaît au survol — ni cadre, ni badge.

**Critère observable.** Je survole une œuvre jamais ouverte : son titre, son
artiste et son année s'affichent au bas de la vignette. Je tabule jusqu'à une
autre vignette : la même légende s'y montre. Les champs vides ne laissent ni
virgule ni ligne vide.

**Dépend de.** Rien.

## Synthèse de session

**2026-12-09 — légende au survol et remplissage atomique**
- **État.** Revue signée, 306 tests verts, tsc et build OK ; livré sur `main`.
- **Tranché.** Correction atomique lecture/écriture, parseur durci (suffixes de
  copie, segment final ambigu) et reprise des échecs via `backfilled`.
- **Tranché.** Légende bornée à deux lignes, exposée au clavier et aux lecteurs
  d'écran.
- **Ouvert.** Rien.
- **Ensuite.** Rien.
