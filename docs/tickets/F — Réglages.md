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
- Le user doit pouvoir décrire sa structure de dossier : on se base sur les champs existants qu'il peut associer à des niveaux de dossier
	- Il peut demander à changer toutes les metadata de ses fichiers en fonction de ce paramètres ; on lui présente un warning d'abord et l'action doit pouvoir être reversible (seulement juste après, on annule les modifs effectuées, on garde un state de l'état précédent le temps de la session, après ce sera definitif. On devrait ainsi éviter de la complexité et du stockage)
	- Sans réglage de ce type, on garde le comportement par défaut de suggestion (dossier parent si pas de filtre dans la vue, dossier sur lequel on a effectué le filtre si filtre actif)
- Le user doit pouvoir préciser la façon dont est nommé ses fichiers et l'associer à des champs existants afin d'avoir les mécaniques de suggestion
	- Je veux qu'il puisse comme dit au dessus changer toutes les metadata en fonction de ça
	- Avant, on affichait juste dans le champs les infos selon la structure que j'ai défini pour mes propres fichiers, sans persistance. Maintenant, ce comportement par défaut n'existe pas et ne peux être activé qu'avec le réglage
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
