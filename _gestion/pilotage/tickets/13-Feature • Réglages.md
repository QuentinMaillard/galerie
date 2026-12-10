---
status: À vérifier
top_prio: false
depends_on:
  - "[[11-Feature • Diaporama]]"
  - "[[14-Feature • Convoquer la liste des raccourcis]]"
  - "[[20-Feature • Coffres à la Obsidian]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
branch: feat/reglages
branch_url:
---

# 13-Feature • Réglages

**Valeur.** Régler les quelques paramètres qui comptent, réparer l'affichage au
besoin, et rien de plus : l'app doit me ressembler sans me demander de
l'administrer.

## S1 — Régler le diaporama et la taille des images

**En tant qu'**amateur, **quand** j'ouvre les réglages du coffre ouvert, **je
veux** régler la durée du diaporama et la taille des images dans la grille et la
timeline, **afin que** l'app prenne le rythme et le grain qui me conviennent.

**Particularités.**
- Les réglages s'appliquent au coffre ouvert (20) ; la gestion des coffres vit
  dans la barre du haut, pas ici.
- Durée du diaporama : 3,5 s par défaut, ou 5, 10, 20, 30 s ; toute autre valeur
  retombe sur 3,5 s. L'ordre aléatoire du diaporama reprend le tri aléatoire
  existant, sans tirage propre.
- Taille des images : un réglage unique pour la grille et la timeline, appliqué
  sans relance.
- Une seule colonne, pas de sections pliables, pas de sous-onglets.
- Aucune autre option : pas de thème, pas de raccourcis personnalisables, pas de
  langue, pas de télémétrie.

**Critère observable.** Je change la durée du diaporama, je relance : le nouveau
réglage s'applique. Je change la taille des images : la grille et la timeline
suivent sans relance.

**Dépend de.** [[11-Feature • Diaporama]] (durée et ordre), livré.

## S2 — Reconstruire le cache et consulter les raccourcis

**En tant qu'**amateur, **quand** un affichage déraille ou que j'ai oublié un
geste, **je veux** reconstruire le cache des miniatures et relire la liste des
gestes, **afin de** réparer sans quitter l'app et sans apprendre les raccourcis
par cœur.

**Particularités.**
- La reconstruction du cache est une action explicite, sans explication technique
  dans l'interface, et n'écrit jamais dans le dossier source.
- La liste des raccourcis est celle de 14, en lecture seule, affichée à la suite
  des réglages dans le même écran : pas de fenêtre séparée, aucun raccourci
  personnalisable (34 s'en chargera).

**Critère observable.** Je lance la reconstruction du cache : l'action se termine
sans explication technique et ne modifie aucun fichier source. Les raccourcis
apparaissent sous les réglages, dans le même écran, sans personnalisation.

**Dépend de.** [[14-Feature • Convoquer la liste des raccourcis]], livré.

## À vérifier

<!-- Provisoire : la liste complète s'écrit à la passe Next up. -->

- [x] J'ouvre les réglages du coffre ouvert, je change la durée du diaporama, je relance : la durée est conservée.
- [x] Je change la taille des images : la grille et la timeline suivent sans relance.
- [x] Les raccourcis apparaissent à la suite des réglages, dans le même écran, sans personnalisation possible.
- [x] Je lance la reconstruction du cache : l'action se termine sans explication technique et ne modifie aucun fichier source.
- [x] Aucun réglage de thème, de langue, de télémétrie ou de gestion des coffres n'apparaît dans cet écran.

## Synthèse de session

**État** — 10/12/2026 : ticket en `À vérifier`, deux commits sur `feat/reglages`
(`feat(reglages): régler le diaporama, les images et le cache`,
`docs(pilotage): cadrer les réglages, la structure et les raccourcis`) ; build et
432 tests verts. Revue indépendante rendue : aucun bloquant, corrections en cours
(race de reconstruction, version des vignettes durable, `persistedSettings`).
**Tranché** — réglages par coffre dans `userData/settings.json` (`SettingsStore`) ;
curseur continu 180–960 px (une œuvre par ligne au maximum), pas de 10, grille et
timeline (moitié) sans relance ; durée radios 3,5/5/10/20/30 s ; icône en haut à
droite, feuille unique, défilement bloqué, croix et Échap ; raccourcis listés à la
suite des réglages (source partagée avec ⌘H) ; « Cache reconstruit. » ; aperçu de
l'œuvre voisine au survol des flèches même panneau ouvert ; personnalisation des
raccourcis reportée au ticket 34.
**Ouvert** — Échap non reproduit sur app fraîche (panneau puis visionneuse) ; à
reconfirmer. Corrections de revue à finir, puis re-review ciblée.
**Ensuite** — relancer tests, fusion fast-forward sur `main`, archiver le ticket.
