---
status: À merge
type: feature
order: 9
depends_on:
  - "[[F1 — Visionneuse plein écran]]"
  - "[[F5 — Tri, filtres, recherche]]"
epic: "[[EPIC 1 - Créer des modes différents]]"
spec: §6.2, §6.4, §11.7
branch: feat/features-pretes
---

# F9 — Diaporama

**Valeur.** Laisser la galerie se dérouler d'elle-même, pour contempler sans
geste et sans interface.

## S1 — Contempler sans geste

**En tant qu'amateur, je veux laisser défiler mes œuvres lentement, afin de
contempler sans geste.**

**Particularités.**
- Accès : depuis la visionneuse, `Espace` lance le diaporama. Aucun bouton dans
  la grille ni dans la barre du haut, aucun geste de survol : le geste est la
  porte, comme le veut §6.2.
- Dans la visionneuse, `Espace` est réservé au diaporama, même quand une
  commande a le focus ; `Entrée` active la commande. Une saisie de texte garde
  son espace.
- `Espace` quitte ensuite le diaporama, comme `Échap`, et laisse la
  visionneuse ouverte sur l'œuvre affichée. Aucun indicateur, aucune icône.
- Au lancement, l'œuvre affichée est la première ; le panneau se referme s'il
  était ouvert et le zoom revient à l'échelle 1. Le premier passage n'a lieu
  qu'après une durée pleine.
- Source : la série de la visionneuse, donc l'ensemble visible au moment de
  l'ouverture et son ordre (tri en cours dans la grille, ordre chronologique
  depuis la timeline). Aucun tirage propre au diaporama : le tri aléatoire
  existant suffit.
- Durée par œuvre : 3,5 s par défaut. La durée se lit dans les réglages de
  l'app si elle y est réglée (5, 10, 20 ou 30 s ; toute autre valeur retombe sur
  3,5 s) ; l'écran qui l'expose appartient à F11, pas à cette story. Aucun
  contrôle de durée dans le diaporama.
- Passage automatique : fondu enchaîné de 1,5 s, l'ancienne s'efface pendant
  que la nouvelle apparaît, sans glissement ni échelle. C'est l'unique
  exception assumée à la grammaire des animations, consignée dans
  `docs/grammaire-animations.md`.
- `←` / `→` changent d'œuvre avec le même fondu de 1,5 s et relancent une durée
  pleine.
- `Échap` quitte le diaporama et laisse la visionneuse ouverte sur l'œuvre
  affichée ; un second `Échap` revient à la vue qui l'a ouverte, avec le geste
  de sortie habituel de 280 ms.
- Pendant le diaporama, le fond de la visionneuse devient gris foncé.
- Pendant le diaporama : aucune commande, aucun curseur, aucun aperçu de bord,
  aucun panneau, aucun zoom, aucun favori. Le mouvement de la souris ne
  rallume rien. `I`, `F`, la molette et le double-clic sont ignorés ; seuls
  `Espace`, les flèches et `Échap` agissent.
- Jamais de scène vide : pendant le fondu, l'ancienne reste sous la nouvelle ;
  la suivante est préchargée pendant la durée, et à défaut sa vignette en cache
  tient la place.
- Le diaporama boucle indéfiniment : après la dernière, la première revient par
  le même fondu. Avec une seule œuvre, il reste sur elle.
- `prefers-reduced-motion` : pas de fondu, passage instantané au terme de
  chaque durée ; le rythme et l'absence d'interface ne changent pas.
- Pas de musique, pas de titre affiché, pas de compteur, pas de fin en fondu au
  noir.

**Critère observable.** J'ouvre une œuvre, je presse `Espace` : l'interface
disparaît, le fond devient gris foncé, les œuvres se succèdent toutes les 3,5 s
en fondu de 1,5 s ; `Espace` ou `Échap` sort du diaporama en laissant la
visionneuse ouverte, un second `Échap` me rend la vue d'où je viens. Pendant
tout le diaporama, aucune commande ne s'affiche. (Spec §6.4, §11.7)

**Dépend de.** [[F1 — Visionneuse plein écran]] et
[[F5 — Tri, filtres, recherche]] (série visible, filtres et tri), livrés.

## Synthèse de session

**2026-12-09** — État : revue signée sans réserve bloquante ; branche
`feat/features-pretes`, jusqu'à `1573754`, 349 tests et build verts.
Tranché : 3,5 s par défaut (5/10/20/30 lus via F11, sinon 3,5 s), fondu de 1,5 s,
fond gris foncé, aucune interface.
Tranché : `Espace` comme `Échap` quitte le diaporama sans fermer la visionneuse ;
un second `Échap` rend la vue d'origine ; les flèches relancent une durée pleine.
Tranché : état local (`slideshow`), bouclage et durée dans `viewer/slideshow.ts`,
préchargement des voisines, ancienne couche sous la nouvelle.
Ouvert : rien de bloquant ; la revue n'a relevé aucune dette propre à ce ticket.
Ensuite : fusion dans `main`, puis critère constaté sur le tronc avant `Livrée`.
