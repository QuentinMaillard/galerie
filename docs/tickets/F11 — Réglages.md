---
status: À affiner
type: feature
order: 11
depends_on:
  - "[[F9 — Diaporama]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §9
---

# F11 — Réglages

## S1 — Régler ce qui compte, sans administrer

**En tant qu'amateur, je veux régler les quelques paramètres qui comptent, afin
que l'app me ressemble sans me demander de l'administrer.**

**Particularités.**
- Dossier source (déjà en place), durée par défaut du diaporama, ordre
  aléatoire oui/non, reconstruction du cache.
- Une seule colonne, pas de sections pliables, pas de sous-onglets.
- Aucune autre option. Pas de thème, pas de raccourcis personnalisables, pas de
  langue, pas de télémétrie.
- La reconstruction du cache est une action explicite, sans explication
  technique dans l'interface.

**Critère observable.** Je change la durée du diaporama, je relance : le
nouveau réglage s'applique.

**Dépend de.** F9.
