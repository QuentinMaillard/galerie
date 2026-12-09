---
status: Livrée
type: feature
order: 2
depends_on:
  - "[[F1 — Visionneuse plein écran]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: "§6.2"
---

# F2 — Panneau d'informations, en lecture

## S1 — Savoir ce que je regarde

**En tant qu'amateur, quand je veux savoir ce que je regarde, j'appuie sur `I`
pour lire titre, artiste, genre, tags, coup de cœur et date d'ajout.**

**Particularités.**
- Masqué par défaut. `I` l'ouvre et le ferme ; `Échap` le ferme d'abord, puis
  quitte la vue au second appui. Un seul `Échap` ne doit jamais tout emporter.
- Tiroir latéral droit (320–360 px), filet d'un pixel, fond papier. La zone
  image se rétrécit et se recentre : l'œuvre n'est jamais recouverte.
- Le titre est le seul texte en serif. S'il est vide, on affiche le nom du
  fichier sans extension, en teinte atténuée : on voit que c'est un repli.
- Les champs restent visibles même vides, avec un tiret cadratin : on voit d'un
  coup d'œil ce qui manque. Le titre se replie sur plusieurs lignes, jamais de
  défilement horizontal.
- Le coup de cœur se lit dans `XMP-xmp:Label` (`favori`) : cœur plein ou
  cadratin. Il ne se modifie pas ici ; c'est l'affaire de F3.
- La date d'ajout est celle du fichier (`birthtime`, repli `mtime`) et s'écrit
  en toutes lettres. L'index de première détection (F6) l'affinera.
- Pas de chemin de fichier ni de dimensions : le panneau décrit l'œuvre, pas le
  fichier.
- Le panneau s'ouvre aussitôt ; les champs affichent `…` puis se remplissent à
  la lecture du fichier. Une lecture impossible le dit, sans bloquer l'œuvre.

**Critère observable.** J'appuie sur `I`, le panneau glisse, l'image reste
entière et visible ; `Échap` ferme le panneau sans quitter l'œuvre.

**Dépend de.** Lecture des métadonnées (préalable technique incontournable,
non visible). F1 pour l'hôte.

## Synthèse de session

**2026-12-08 — Panneau d'informations, en lecture**
- **État.** F2 `Livrée` et revue signée ; branche `feat/info-panel` non fusionnée. 58 tests verts, `tsc` (deux configs), `svelte-check` et build propres.
- **Tranché.** `exiftool.read` avec `readArgs: []` : lecture complète mesurée plus rapide que `-fast` (687 ms contre 942 ms sur 90 images). Le `-fast` ne perd pas le chunk PNG déplacé après `IDAT` ; le test qui verrouille l'option est unitaire, pas une characterization.
- **Tranché.** Métadonnées lues à la demande (`metadata:read`), jamais au scan ; état indexé par identifiant d'œuvre, navigation invalidant les lectures en vol, débounce de 80 ms panneau ouvert.
- **Tranché.** Le chemin de fichier ne traverse plus l'IPC (`ScannedImage` → `toImageEntry`). Note retirée du produit ; coup de cœur lu dans `XMP:Label`, date `birthtime`/`mtime` ; champs vides au cadratin, titre replié.
- **Ouvert.** `svelte-check` reste incompatible avec TypeScript 7 (peer `^5 || ^6`) ; lancé à la volée, il rend 0 erreur.
- **Ensuite.** Committer et fusionner F2, puis ouvrir F3 (favori).
