---
status: Code review
type: feature
order: 21
depends_on:
  - "[[F1 — Visionneuse plein écran]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §6.2
---

# F21 — Naviguer d'un balayage horizontal

**Valeur.** Parcourir la série sans quitter le trackpad ni les yeux de l'œuvre,
comme on fait glisser une pile de dessins.

**Priorité.** Ne pas interrompre [[F20 — Grammaire des animations]] : F21 se
prend dans son sillage, dans la même visionneuse, pour ne pas empiler deux
chantiers sur le même fichier et pour hériter de sa grammaire. F20 est passé en
revue de code : F21 démarre sans attendre sa fusion, mais sa branche part de
celle de F20 (ou de `main` une fois F20 fusionné), jamais de `main` nu, sous
peine de perdre les jetons de mouvement. F21 ne dépend techniquement que de F1 ;
F14 fixe seulement la cohérence des directions (bord droit = suivante).

## S1 — Le balayage à deux doigts change d'œuvre

**En tant qu'**amateur, **quand** je balaie horizontalement à deux doigts sur le
trackpad, **je veux** passer à l'œuvre précédente ou suivante, **afin de**
parcourir la série sans lâcher le geste ni chercher les flèches.

**Particularités.**
- Périmètre : visionneuse plein écran seulement, hors diaporama, grille et
  timeline. C'est un balayage de trackpad, pas un swipe tactile ni un geste
  d'écran.
- Le navigateur émet des `wheel` : le geste est horizontal quand `|deltaX|`
  dépasse `|deltaY|` d'au moins la moitié (`|deltaX| ≥ 1,5 × |deltaY|`). Une
  molette verticale, même légèrement oblique, reste un zoom. Un geste horizontal
  ne zoome jamais, même si `deltaY` n'est pas nul ; un geste ambigu, qui
  n'atteint pas ce rapport, est ignoré plutôt que de zoomer.
- Il faut accumuler environ 50 px de `deltaX` (unités ramenées au pixel selon
  `deltaMode`) avant d'agir. En dessous, le tremblement du trackpad ne fait
  rien ; au-delà, une seule œuvre est franchie.
- Sens : le balayage vers la gauche amène l'œuvre suivante, vers la droite la
  précédente — le contenu suit les doigts, comme les bandes de bord de F14
  (bord droit = suivante). Le sens suit le réglage macOS « défilement
  naturel » ; s'il est désactivé, le geste s'inverse avec lui, sans
  compensation de l'application.
- Un balayage = une œuvre. Après déclenchement, l'élan résiduel est avalé tant
  qu'un `wheel` horizontal est arrivé dans les 150 ms précédentes. Un nouveau
  geste délibéré, après ce silence, navigue à nouveau ; aucun palier fixe ne
  retarde l'enchaînement.
- Aux extrémités de la série, rien : pas de bouclage, pas de rebond, pas de
  message, pas d'erreur. Le geste est simplement consommé, comme la flèche
  correspondante.
- Image zoomée (`scale > 1`) : le balayage horizontal ne navigue pas et ne
  déplace pas l'image ; le zoom vertical existant reste seul maître. On ne
  rajoute pas de déplacement au trackpad. Il faut revenir à l'échelle 1 pour
  changer d'œuvre.
- Panneau ouvert : un geste sur l'image navigue comme une flèche ; un geste sur
  le panneau, un champ ou une commande est absorbé par cette surface et ne
  navigue jamais. Le panneau ne devient pas une seconde zone de navigation.
- Pendant l'animation d'entrée ou de sortie de la visionneuse (F14), et pendant
  le diaporama, le geste est ignoré.
- Le clavier est inchangé : `←` / `→` gardent exactement le même comportement et
  les mêmes bornes. Le geste emprunte le même chemin de navigation que les
  flèches et le clavier, sans repère visuel. F21 livre ce chemin instantané ;
  l'animation du passage d'une œuvre à l'autre appartient à
  [[F22 — Feuilleter d'une œuvre à l'autre]], qui s'appliquera aux trois
  déclencheurs sans rouvrir F21. D'ici là, `prefers-reduced-motion` n'ajoute
  rien : la navigation est déjà instantanée.
- Tests : fonction pure d'interprétation du geste (dominance, seuil, sens,
  accumulation, élan, bornes, zoom, panneau) et test de la visionneuse si le
  harnais existant le permet ; constat manuel au trackpad obligatoire.
- Hors périmètre : navigation au balayage dans la grille ou la timeline,
  déplacement de l'image zoomée au trackpad, réglage du seuil ou du sens,
  indicateur visuel du geste, geste à trois doigts, pincement.

**Critère observable.** J'ouvre une œuvre au trackpad et je balaie deux doigts
vers la gauche : la suivante s'affiche ; vers la droite : la précédente. Un
balayage franc ne franchit qu'une œuvre, même avec de l'élan. À la première, un
balayage vers la droite ne fait rien ; à la dernière, vers la gauche non plus.
Si je zoome, le balayage ne change plus d'œuvre ; la molette verticale zoome
toujours. Panneau ouvert, un balayage sur l'image navigue, un balayage sur le
panneau ne navigue pas. Le clavier fait exactement la même chose.

**Dépend de.** [[F1 — Visionneuse plein écran]], livré. F20 pour l'ordre de
passage, sans dépendance technique.

## Synthèse de session

- **État (2026-12-09).** Implémenté sur `feat/f21-balayage-horizontal` : module pur, intégration `FullscreenViewer`, 17 tests ciblés verts, 284 tests au total, `tsc` et build OK ; app relancée, constat trackpad attendu.
- **Tranché.** Seuil 50 px accumulés, dominance horizontale 1,5, une œuvre par geste, silence de 150 ms ; `deltaX` positif = suivante en défilement naturel, sans compensation du réglage macOS.
- **Tranché.** Image zoomée : aucune navigation ni déplacement ; panneau et commandes absorbent leurs gestes ; entrée/sortie de la visionneuse ignorées ; clavier inchangé.
- **Tranché.** Une pause de plus de 150 ms oublie l'accumulation partielle ; un changement d'axe vide l'accumulation sans lever la garde.
- **Corrigé pendant le constat.** `resetSwipeState` manquait à l'import de `FullscreenViewer` après l'ajout de `clearSwipeAccumulation` : l'ouverture de la visionneuse levait `ReferenceError`. Import rétabli.
- **Corrigé pendant le constat.** La garde fixe de 400 ms empêchait d'enchaîner les balayages ; elle est retirée au profit du seul silence de 150 ms, qui avale encore l'élan.
- **Corrigé pendant le constat.** L'élan continu prolongeait le silence et bloquait une nouvelle gestuelle : `lastAbsX` distingue une accélération franche (facteur 1,35, minimum 10 px) d'une décroissance d'élan, et laisse enchaîner sans attendre la fin du momentum.
- **Corrigé pendant le constat.** Un seul balayage sautait plusieurs œuvres : la garde de 150 ms est redevenue prioritaire sur le spike, qui ne peut plus déclencher avant sa fin. Test de non-répétition ajouté.
- **Ouvert.** Sens réel de `deltaX` au trackpad, à confirmer au constat. F9 devra ignorer explicitement le geste pendant le diaporama.
- **Tranché (2026-12-09).** L'animation de navigation demandée est cadrée dans [[F22 — Feuilleter d'une œuvre à l'autre]] (`Prête`), ticket séparé : F21 reste instantané et ne l'attend pas pour être constaté et commité.
- **Ensuite.** Faire constater gauche/droite, enchaînement, seuil, zoom et panneau, puis passer en revue ; F22 suivra pour l'animation.
