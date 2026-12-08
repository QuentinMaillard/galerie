---
status: Prête
order: 2
depends_on: [F1]
spec: "§6.2"
---

# F2 — Panneau d'informations, en lecture

## S1 — Savoir ce que je regarde

**En tant qu'amateur, quand je veux savoir ce que je regarde, j'appuie sur `I`
pour lire titre, artiste, genre, tags et note.**

**Particularités.**
- Masqué par défaut. `I` l'ouvre et le ferme ; `Échap` le ferme d'abord, puis
  quitte la vue au second appui. Un seul `Échap` ne doit jamais tout emporter.
- Tiroir latéral droit (320–360 px), filet d'un pixel, fond papier. La zone
  image se rétrécit et se recentre : l'œuvre n'est jamais recouverte.
- Le titre est le seul texte en serif. S'il est vide, on affiche le nom du
  fichier sans extension, en teinte atténuée : on voit que c'est un repli.
- Un champ vide disparaît en lecture. Une colonne de tirets serait du bruit.
- Pas de chemin de fichier, pas de dimensions, pas de date d'ajout : la
  timeline (F7) raconte le temps, pas ce panneau.
- Aucun délai d'ouverture : les métadonnées sont déjà là quand on appuie.

**Critère observable.** J'appuie sur `I`, le panneau glisse, l'image reste
entière et visible ; `Échap` ferme le panneau sans quitter l'œuvre.

**Dépend de.** Lecture des métadonnées (préalable technique incontournable,
non visible). F1 pour l'hôte.
