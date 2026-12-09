---
status: Livrée
top_prio: false
depends_on:
  - "[[24-Feature • Naviguer d'un balayage horizontal]]"
  - "[[22-Feature • Grammaire des animations]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
---

# 25-Feature • Feuilleter d'une œuvre à l'autre

**Valeur.** Sentir que la série se feuillette au lieu de se remplacer : le regard
suit un geste continu d'une œuvre à la voisine, sans heurter une coupure.

**Priorité.** Ticket séparé de [[24-Feature • Naviguer d'un balayage horizontal]] : F21
livre le geste, F22 livre le passage. La transition entre deux œuvres était
explicitement hors périmètre de [[16-Feature • Entrer et sortir de l'œuvre]] ; la grammaire de
[[22-Feature • Grammaire des animations]] fournit les durées et les courbes. F22 démarre
après le constat et le commit de F21, sur une branche issue de
`feat/f21-balayage-horizontal` (ou de `main` une fois F21 fusionné), jamais de
`main` nu. Un seul fichier concerné : `FullscreenViewer.svelte`, déjà chargé par
F21 ; on n'empile pas deux chantiers dessus.

## S1 — Tourner la page d'une œuvre

**En tant qu'**amateur, **quand** je passe à l'œuvre suivante ou précédente,
**je veux** que l'image se pose avec un court glissement et un fondu, **afin de**
sentir la série se feuilleter sans que mon regard perde le fil.

**Particularités.**
- Déclencheurs, tous égaux : le bouton de flèche des deux bords, le clavier
  `←` / `→`, le balayage de F21, le clic sur l'aperçu de la voisine. Ils
  empruntent tous le même chemin de navigation ; aucun n'a son animation propre,
  aucun n'est instantané quand les autres glissent.
- Sens : la suivante entre par la droite et se pose vers la gauche ; la
  précédente entre par la gauche. L'ancienne dérive du côté opposé en s'effaçant.
  Le contenu suit les doigts du balayage, comme les bandes de bord de F14.
- Chorégraphie : les deux couches durent **280 ms `settle`**. La nouvelle part à
  24 px de son bord d'entrée (environ un quart de main) et à l'opacité 0, puis
  rejoint sa place et l'opacité 1. L'ancienne quitte sa place, dérive de 24 px
  du côté opposé et s'efface. Aucune échelle, aucune ombre, aucun rebond, aucune
  rotation, aucune parallaxe.
- L'ancienne reste visible tant que la nouvelle ne s'est pas posée : jamais de
  scène vide entre deux œuvres. La nouvelle couche est d'abord la vignette déjà
  en cache ; la pleine résolution la raffine ensuite en 120 ms, selon la règle
  existante, sans déplacement ni échelle supplémentaires.
- Une seule transition à la fois. Une navigation pendant les 280 ms interrompt
  le geste en cours et repart de l'état visible : pas de file d'attente, pas de
  glissement cumulé, une pression = une œuvre. Vaut pour une touche maintenue,
  deux clics rapides et deux balayages séparés de plus de 150 ms.
- Aux extrémités de la série, rien : pas de demi-glissement, pas de rebond, pas
  de message. Le geste est consommé comme aujourd'hui.
- Image zoomée (`scale > 1`) : pas de glissement. La navigation reste immédiate
  et ramène l'image à l'échelle 1, comme aujourd'hui ; on ne fait pas voyager une
  loupe. Le zoom n'est pas animé.
- Panneau ouvert : le passage se joue dans la scène rétrécie, à l'identique. Le
  panneau, sa largeur et son contenu ne participent pas au geste ; les
  métadonnées changent sans animation.
- Entrée et sortie de la visionneuse (F14) : inchangées. Pendant l'entrée ou la
  sortie, aucune navigation animée ne se greffe au vol.
- Diaporama (F9) : hors périmètre ; il garde son fondu enchaîné propre.
- `prefers-reduced-motion` : passage instantané, aucun glissement, aucun fondu.
  Le réglage est lu à chaque geste, comme le reste de la grammaire.
- Tests : la décision de sens (delta +1 → entrée par la droite) et le respect de
  la réduction de mouvement peuvent être testés ; le rendu du glissement se
  constate à la main. Aucun test ne doit dépendre d'une durée codée en dur hors
  des jetons.
- Hors périmètre : suivi 1:1 du trackpad pendant le geste, glissement élastique,
  animation dans la grille ou la timeline, transition du diaporama, animation de
  l'échelle ou du zoom, transition propre à chaque œuvre, son.

**Critère observable.** J'ouvre une œuvre et je clique la flèche droite :
la suivante arrive de la droite d'un court glissement et se pose ; la flèche
gauche fait l'inverse. Le clavier et un balayage à deux doigts donnent exactement
le même geste. Pendant le passage, aucune scène vide, aucune échelle, aucun
rebond. À la dernière œuvre, la flèche droite ne fait rien. Image zoomée, le
changement est immédiat. Panneau ouvert, le passage reste identique et le panneau
ne bouge pas. J'enchaîne cinq pressions rapides : le regard ne prend jamais de
retard et rien ne s'empile. « Réduire les animations » activé : tout est
instantané. Entrée et sortie de la visionneuse n'ont pas changé.

**Dépend de.** [[24-Feature • Naviguer d'un balayage horizontal]] pour le geste et le
chemin de navigation ; [[22-Feature • Grammaire des animations]] pour les jetons.

## Synthèse de session

- **État (2026-12-09).** F22 livré sur `main` (`fbe65ef`) : revue groupée sans
  bloquant, 291 tests verts, `tsc` et build OK, constat utilisateur validé ;
  correctifs de revue en `0adb2d4`.
- **Tranché.** Ticket séparé : F21 livre la navigation instantanée, F22 le
  passage animé ; la transition entre deux œuvres était hors périmètre de F14.
- **Tranché.** Glissement court de 24 px + fondu, 280 ms `settle` sur les deux
  couches, sans échelle ni rebond ; suivante par la droite, précédente par la
  gauche.
- **Tranché.** Mêmes déclencheurs partout : flèches (bouton et clavier), balayage,
  clic sur l'aperçu de la voisine. Une seule transition à la fois, interruption
  sans file d'attente.
- **Tranché.** Zoomé : passage immédiat ; panneau ouvert : geste identique sans
  animer le panneau ; extrémités : rien ; diaporama : hors périmètre ;
  réduction de mouvement : instantané.
- **Ouvert.** « Au défilement » a été lu comme le moment où l'on fait défiler la
  série, pas comme un suivi 1:1 du trackpad. Si l'utilisateur veut que l'image
  suive les doigts en continu, c'est un autre ticket, et il contredit le « un
  balayage = une œuvre » de F21.
- **Ouvert.** L'amplitude de 24 px est une intention ; elle peut être ajustée au
  constat sans rouvrir le périmètre, tant qu'elle reste courte.
- **Ensuite.** Aucune. Réserve mineure acceptée : une interruption du feuilletage
  peut repartir d'une opacité 1, non constatée à l'usage ; à traiter dans un
  ticket dédié si elle devient visible.
