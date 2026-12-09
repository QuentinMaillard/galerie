---
status: À vérifier
type: feature
order: 14
depends_on:
  - "[[F1 — Visionneuse plein écran]]"
epic:
spec: §6.1, §6.2
---

# F14 — Entrer et sortir de l'œuvre

**Valeur.** Sentir que l'œuvre vient de sa place dans la grille et y retourne :
le regard ne se perd pas dans une coupure.

## S1 — Faire grandir l'œuvre depuis sa vignette

**En tant qu'**amateur, **quand** j'ouvre une œuvre depuis la grille, **je veux**
que l'image grandisse depuis sa vignette, **afin de** garder le fil entre la
collection et la contemplation.

**Particularités.**
- Clic sur une vignette : l'image grandit depuis le rectangle exact de la
  vignette jusqu'à sa place plein écran, en 200 à 250 ms, ease-out. Pas de
  rebond, pas d'ombre, pas de voile noir : le fond reste le papier.
- Sortie (`Échap` ou croix) : l'image se réduit vers la vignette de l'œuvre
  affichée à cet instant, même après avoir navigué — c'est la dernière œuvre vue
  qui compte. La sortie dure 220 ms, ease-out, même geste que l'entrée.
- Si l'œuvre est zoomée au moment de sortir, la réduction part du rectangle
  visible de l'image zoomée, sans repasser par l'échelle 1 : le regard suit ce
  qu'il voit, sans saut préalable.
- Si cette œuvre n'a pas de vignette dans la vue courante (ouverte depuis la
  timeline, ou filtre changé entre-temps), la réduction vise sa vignette de
  timeline ; à défaut, un fondu court vers le centre. Jamais d'erreur, jamais de
  saut.
- Une vignette cible présente mais hors champ ne fait pas voyager l'image hors
  écran : fondu court vers le centre. Si la timeline n'est pas montée, on ne la
  monte pas pour mesurer : même fondu centre, assumé comme repli réel.
- `Échap` pendant l'animation d'entrée est ignoré : pas de sortie à mi-course,
  la pression est sans effet.
- `prefers-reduced-motion` : aucune animation, passage immédiat.
- Pendant l'animation, aucune autre interface ne s'affiche et la grille ne se
  réorganise pas.
- Hors périmètre : transition entre deux œuvres, zoom animé, parallaxe,
  animations décoratives.

**Critère observable.** Je clique une vignette : l'image grandit depuis sa
place. J'avance de deux œuvres puis `Échap` : elle se réduit vers la vignette de
la dernière œuvre vue.

## S2 — Voir la voisine avant d'y aller

**En tant qu'**amateur dans la visionneuse, **quand** je survole un bord,
**je veux** voir la vignette de l'œuvre voisine, **afin de** savoir où mène mon
clic avant de le faire.

**Particularités.**
- Les deux flèches quittent le centre bas et rejoignent les bords : une par
  bord, centrée verticalement, dans la couche de contrôles (elles s'effacent
  avec elle en veille). Pas de flèche en bas : une seule affordance par
  direction. Quand le panneau est ouvert, elles suivent les bords de la scène,
  pas ceux de la fenêtre.
- Au repos, un disque de papier et un fin glyphe de flèche, discrets, aux mêmes
  dimensions et à la même opacité que les autres contrôles.
- Survoler la bande de bord gauche ou droite (largeur d'une main, au moins
  96 px) remplace le glyphe par une petite vignette de l'œuvre cible (côté le
  plus long autour de 140 px), avec un fin trait de flèche ; pas de légende, pas
  de bord épais, pas d'ombre.
- La vignette vient du cache : elle s'affiche sans délai perceptible. Fondu très
  bref, autour de 120 ms.
- La vignette se tait quand le panneau d'informations est ouvert ou que l'image
  est zoomée : le regard est ailleurs. La flèche, elle, reste pour naviguer.
- Cliquer la vignette navigue comme la flèche ; le clavier reste inchangé. Aux
  extrémités de la sélection, rien ne s'affiche : ni flèche, ni vignette.
- Pendant le diaporama, aucune vignette de navigation : le silence reste entier.

**Critère observable.** Je survole le bord droit : la flèche du bord cède la
place à la vignette de la suivante ; un clic avance. Au bord gauche, la
précédente ; à la première œuvre, le bord gauche est vide. Panneau ouvert ou
image zoomée, la vignette ne s'affiche pas ; la flèche reste.

**Dépend de.** [[F1 — Visionneuse plein écran]], livré.

## Synthèse de session

- **État (2026-12-09).** S1 et S2 implémentées, constat manuel de S2 attendu.
- **Tranché.** Ghost en overlay WAAPI (220 ms ease-out, fondu 180 ms), géométrie pure dans `viewer/transition.ts` ; la visionneuse reste montée transparente et inerte pendant la sortie, démontée à la fin.
- **Tranché.** La sortie part du rectangle réellement affiché (zoom et panneau compris) et transporte l'œuvre courante, car `App` ignore l'index après navigation.
- **Tranché.** Une transition en vol bloque toute nouvelle sortie ; `Échap` pendant l'entrée ne fait rien. `prefers-reduced-motion` passe outre les durées.
- **Tranché.** S2 : une flèche par bord, centrée ; la bande de survol est déduite du pointeur (96 px), sans overlay, donc zoom, glissement et double-clic restent intacts.
- **Tranché.** L'aperçu (140 px, fondu 120 ms) remplace le glyphe et se tait panneau ouvert ou zoomé ; la flèche reste. Aux extrémités, aucun bord n'est rendu.
- **Ensuite.** Constater S2 à la main, puis commit et revue.
