---
status: Code review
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
  vignette jusqu'à sa place plein écran, en 280 ms, ease-out. Pas de
  rebond, pas d'ombre, pas de voile noir : le fond reste le papier.
- Sortie (`Échap` ou croix) : l'image se réduit vers la vignette de l'œuvre
  affichée à cet instant, même après avoir navigué — c'est la dernière œuvre vue
  qui compte. La sortie dure 280 ms, ease-out, même geste que l'entrée.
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
- Une flèche par bord, centrée verticalement, dans la couche de contrôles (elle
  s'efface avec elle en veille). Pas de flèche en bas : une seule affordance par
  direction. Quand le panneau est ouvert, elle suit le bord de la scène, pas
  celui de la fenêtre.
- Au repos, un disque de papier et un fin glyphe de flèche, discrets, aux mêmes
  dimensions et à la même opacité que les autres contrôles.
- Survoler la bande de bord gauche ou droite (largeur d'une main, au moins
  96 px) remplace le glyphe par une petite vignette de l'œuvre cible (côté le
  plus long autour de 140 px) ; pas de légende, pas de bord épais, pas d'ombre.
- La vignette vient du cache : elle s'affiche sans délai perceptible. La bande de
  bord (au moins 96 px) est l'unique déclencheur : le même état gouverne le
  glyphe, le disque et l'aperçu. Le survol du bouton de 46 px n'est pas une
  seconde source, sinon l'aperçu clignote quand le pointeur glisse du disque vers
  la vignette.
- Le disque et le glyphe se dissolvent en 120 ms ; l'aperçu se pose en 400 ms
  (doublement demandé au constat), opacité 0 → 1 et échelle 0,98 → 1, l'origine
  de l'échelle au bord extérieur.
  Au départ, l'aperçu se retire en 120 ms et le glyphe revient en 120 ms. Pas de
  glissement, pas de rebond.
- Aucune flèche dans la vignette : le glyphe du disque est la seule flèche. Deux
  flèches centrées différemment (46 px et 140 px) se décalaient d'environ 47 px
  pendant le fondu croisé ; c'était le défaut le plus visible.
- Le pointeur immobile n'importe où dans la bande suspend la veille : l'interface
  ne s'efface pas sous l'aperçu. Quitter la bande relance le minuteur.
- Au clavier, pas d'aperçu : le focus garde le glyphe et son contour. L'aperçu est
  une affordance de pointeur, pas une seconde navigation.
- La vignette se tait quand le panneau d'informations est ouvert ou que l'image
  est zoomée : le regard est ailleurs. La flèche, elle, reste pour naviguer.
- Cliquer la vignette navigue comme la flèche ; le clavier reste inchangé. Aux
  extrémités de la sélection, rien ne s'affiche : ni flèche, ni vignette.
- Pendant le diaporama, aucune vignette de navigation : le silence reste entier.

**Constat du 2026-12-09.** Le mécanisme fonctionne, mais l'aperçu a été jugé
disgracieux : deux déclencheurs concurrents (bande de 96 px et survol du bouton),
deux flèches décalées d'environ 47 px pendant le fondu, aucune ancrage, trois
durées, veille non suspendue dans la bande. S2 est rouvert ; la chorégraphie
ci-dessus remplace le fondu de 120 ms. Le ticket doit repasser `En cours` au
démarrage du lot 1 (aperçu), sur la branche `feat/f14-animations`.

**Critère observable.** Je survole n'importe où dans la bande droite : le disque
se dissout, la vignette de la suivante se pose vers l'intérieur, sans seconde
flèche ni saut ; un clic avance. J'y reste immobile : l'interface ne s'efface
pas. Je quitte : elle se retire vivement. Au bord gauche, la précédente ; à la
première œuvre, le bord gauche est vide. Panneau ouvert ou image zoomée, la
vignette ne s'affiche pas ; la flèche reste. Au clavier, seule la flèche et le
contour de focus.

**Dépend de.** [[F1 — Visionneuse plein écran]], livré.

## Synthèse de session

- **État (2026-12-09).** F14 `À vérifier` ; lot 1 (aperçu) commité en `2ea5fde`. 261 tests verts, `tsc` et build OK ; constat manuel attendu.
- **Tranché.** S2 : la bande de bord (96 px) est l'unique déclencheur, hors croix et bouton d'informations ; le disque et le glyphe se dissolvent en 120 ms, l'aperçu se pose en 400 ms (échelle 0,98 → 1 ancrée au bord extérieur), puis se retire en 120 ms.
- **Tranché.** Aucune flèche dans la vignette ; le glyphe du disque reste la seule. Pas d'aperçu au clavier. La veille est suspendue dans toute la bande, et se relance en la quittant.
- **Tranché.** Jetons `--dur-touch`, `--dur-ui`, `--ease-settle`, `--ease-leave` ajoutés à `global.css` ; l'aperçu les consomme. Le reste de la grammaire appartient à [[F20 — Grammaire des animations]], démarrée à la demande de l'utilisateur.
- **Conservé.** Le survol d'une commande suspend l'effacement d'inactivité ; l'interface ne s'évanouit plus sous le pointeur.
- **Corrigé pendant le constat.** Coins arrondis (4 px) sur la vignette d'aperçu ; son apparition passe de 200 à 400 ms.
- **Ouvert.** Constater à la main le survol de la bande, l'immobilité, le clic sur l'aperçu, les extrémités, le panneau et le zoom ; vérifier la zone cliquable de l'aperçu au-delà de 96 px.
- **Écart (2026-12-09).** F20 est `En cours` sur `feat/f20-grammaire-animations`, issue de F14, avant sa livraison ; la vérification de F14 couvrira aussi ce socle.
- **Ensuite.** Constater F14 à la main, puis livrer ; F20 applique la grammaire au reste de l'application.
