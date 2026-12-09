---
status: Prête
type: feature
order: 9
depends_on:
  - "[[F1 — Visionneuse plein écran]]"
  - "[[F5 — Tri, filtres, recherche]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §6.4, §11.7
---

# F9 — Diaporama

**Valeur.** Laisser la galerie se dérouler d'elle-même, pour contempler sans
geste et sans interface.

## S1 — Contempler sans geste

**En tant qu'amateur, je veux laisser défiler mes œuvres lentement, afin de
contempler sans geste.**

**Particularités.**
- Plein écran, fondu enchaîné lent (1,2 à 1,6 s), aucune interface.
- Durée par œuvre : 5, 10, 20 ou 30 s ; défaut 10 s.
- Source : l'ensemble visible, filtres et tri respectés — par exemple les
  favoris seuls.
- Ordre : tri en cours ou aléatoire.
- `Espace` met en pause et reprend, sans aucun indicateur : l'immobilité est le
  signal.
- `←` / `→` reculent et avancent, `Échap` quitte.
- Si le panneau d'informations est ouvert au lancement, il se referme : pendant
  le diaporama, ni croix, ni bouton, ni panneau.
- Le diaporama boucle indéfiniment. À la sortie, on revient à la grille.
- Pas de musique, pas de titre affiché, pas de fin en fondu au noir.

**Critère observable.** Je lance le diaporama : les images se succèdent en
fondu, sans aucune interface ; `Échap` m'arrête. (Spec §11.7)

**Dépend de.** [[F1 — Visionneuse plein écran]] et
[[F5 — Tri, filtres, recherche]] (source visible, filtres et tri), livrés.
