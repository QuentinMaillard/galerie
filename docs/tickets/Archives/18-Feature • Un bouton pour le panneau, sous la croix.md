---
status: Livrée
top_prio: false
depends_on:
  - "[[2-Feature • Visionneuse plein écran]]"
  - "[[3-Feature • Panneau d'informations en lecture]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
---

# 18-Feature • Un bouton pour le panneau, sous la croix

**Valeur.** Ouvrir et refermer le panneau d'informations au pointeur, sans
connaître `I`.

## S1 — Appeler le panneau d'un clic discret

**En tant qu'**amateur à la souris, **quand** je contemple une œuvre en plein
écran, **je veux** un geste visible pour appeler le panneau, **afin de** ne pas
devoir apprendre un raccourci.

**Particularités.**
- Le bouton vit sous la croix de fermeture, en haut à droite, et suit sa
  visibilité : l'interface n'apparaît qu'au mouvement du pointeur et s'efface
  quand il s'immobilise. Aucun bouton permanent.
- Un seul glyphe au trait — chevron ou « i » — sans libellé visible ; un
  `aria-label` pour les lecteurs d'écran. Même encre atténuée et même taille
  optique que la croix.
- Clic : ouvre le panneau ; second clic : le referme. `I` et `Échap` continuent
  de fonctionner ; le panneau rétrécit la zone image, il ne la recouvre jamais.
- Pendant le diaporama, ni croix ni bouton : le silence reste entier.
- Pas de nouvelle entrée dans la barre de la grille, pas de second bouton dans
  le panneau lui-même.

**Critère observable.** En plein écran, je bouge le pointeur : la croix et le
bouton apparaissent ; je clique le bouton : le panneau s'ouvre ; je clique à
nouveau : il se ferme. Pointeur immobile : l'interface s'efface. `I` fait la
même chose.

**Dépend de.** [[2-Feature • Visionneuse plein écran]] et
[[3-Feature • Panneau d'informations en lecture]], livrés.

## Synthèse de session

**2026-12-09 — constaté, revue différée avant le merge global**
- **État (2026-12-09).** F16 livré sur `main` (`fbe65ef`) ; critère constaté à
  la main par l'utilisateur (« c'est très bien »), 291 tests verts, `tsc --noEmit`
  et `npm run build` passent.
- **Tranché.** Pas de revue isolée maintenant et pas de passage `À merge` :
  cette porte exigerait une revue signée, ce qui serait un mensonge.
- **Tranché.** Bouton « i » sous la croix dans `.controls`, `aria-expanded` /
  `aria-controls`, panneau `id="viewer-info-panel"` ; focus rendu à l'ouvreur ;
  `padding-top` 120 px ; aucun test de composant, constat manuel.
- **Ouvert.** Commit sur `feat/f16-bouton-panneau`, empilée sur
  `feat/affinages-galerie` (`15e2a81`) ; à rebaser sur `main` après fusion de la
  branche de docs.
- **Ensuite.** Aucune ; revue groupée faite, corrections et merge sur `main`.
