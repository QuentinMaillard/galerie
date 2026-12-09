---
status: À affiner
type: feature
order: 11
depends_on:
  - "[[F — Diaporama]]"
  - "[[F18 - pouvoir créer des vaults à la obsidian qui pointent vers des dossiers particuliers]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §9
---

# F11 — Réglages

**Valeur.** Régler les quelques paramètres qui comptent, et rien de plus :
l'app doit me ressembler sans me demander de l'administrer.

## S1 — Régler ce qui compte, sans administrer

**En tant qu'amateur, je veux régler les quelques paramètres qui comptent, afin
que l'app me ressemble sans me demander de l'administrer.**

**Particularités.**
- Les réglages s'appliquent au coffre ouvert ([[F18 - pouvoir créer des vaults à la obsidian qui pointent vers des dossiers particuliers|F18 — Coffres à la Obsidian]]) ;
  la gestion des coffres vit dans la barre du haut, pas ici.
- Diapo : durée par défaut du diaporama, ordre
  aléatoire oui/non, reconstruction du cache.
- Pouvoir changer la taille des images dans la grille et la timeline
- Affiche les raccourcis claviers (pas de modifs juste affichage)
- Une seule colonne, pas de sections pliables, pas de sous-onglets.
- Aucune autre option. Pas de thème, pas de raccourcis personnalisables, pas de
  langue, pas de télémétrie.
- La reconstruction du cache est une action explicite, sans explication
  technique dans l'interface.

**Critère observable.** Je change la durée du diaporama, je relance : le
nouveau réglage s'applique.

**Dépend de.** [[F — Diaporama]] (durée et ordre du diaporama), non livré à ce
jour.

## À vérifier

- [ ] J'ouvre les réglages du coffre ouvert, je change la durée du diaporama, je relance : la durée est conservée.
- [ ] Je change la taille des images : la grille et la timeline suivent.
- [ ] J'ouvre la feuille des raccourcis depuis les réglages : elle s'affiche, sans personnalisation possible.
- [ ] Je lance la reconstruction du cache : l'action se termine sans explication technique et ne modifie aucun fichier source.
- [ ] Aucun réglage de thème, de langue, de télémétrie ou de gestion des coffres n'apparaît dans cet écran.
