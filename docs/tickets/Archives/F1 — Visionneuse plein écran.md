---
status: Livrée
type: feature
order: 1
depends_on: []
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §11.6
---

# F1 — Visionneuse plein écran

## S1 — Contempler une œuvre seule

**En tant qu'amateur, quand je clique sur une œuvre, je veux la voir seule et
entière, afin de la contempler sans que l'application se rappelle à moi.**

**Particularités.**
- Image entière (jamais rognée), centrée sur le fond papier, sans cadre, sans
  ombre, sans légende — sauf le repère période + date exacte demandé par F6
  quand la visionneuse est ouverte depuis la timeline.
- `←` / `→` parcourent la série dans l'ordre et le filtre en cours. Aux
  extrémités, la navigation s'arrête : pas de bouclage en contemplation
  manuelle.
- `Échap` revient à la grille, à la position de défilement exacte.
- Aucune fioriture d'interface : ni compteur, ni nom de fichier, ni barre de
  progression. Seules deux flèches basses et une croix, qui s'effacent quand la
  souris s'immobilise ; la contemplation ne doit rien avoir sous les yeux.
- Le curseur et les commandes s'effacent dès que la souris s'immobilise (0,7 s),
  en 0,7 s de fondu : on ne doit rien avoir sous les yeux.
- Les images voisines sont préchargées pour que la flèche soit instantanée.
- La navigation manuelle coupe net. Le fondu est réservé au diaporama (F9) :
  naviguer n'est pas contempler.
- Clic sur l'image : rien. Le double-clic bascule le favori (F3), il ne zoome
  pas.
- Zoom à la molette jusqu'à 400 %, glisser pour déplacer quand zoomé. Pas de
  panneau de zoom, pas de bouton de remise à zéro (double-clic étant pris, la
  molette inverse suffit).

**Critère observable.** J'ouvre une œuvre, je ne vois qu'elle ; `←` et `→`
changent l'image sans clignotement ; `Échap` me rend ma grille là où je
l'avais laissée. (Spec §11.6)

**Dépend de.** Rien.
