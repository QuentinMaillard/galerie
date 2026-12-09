---
status: Backlog
top_prio: false
depends_on:
  - "[[11-Feature • Diaporama]]"
  - "[[20-Feature • Coffres à la Obsidian]]"
  - "[[26-Feature • Les dossiers sont des lieux]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
branch:
branch_url:
---

# 13-Feature • Réglages

**Valeur.** Régler les quelques paramètres qui comptent, et rien de plus :
l'app doit me ressembler sans me demander de l'administrer.

## S1 — Régler le diaporama et la taille des images

**En tant qu'**amateur, **je veux** régler la durée du diaporama et la taille des
images dans la grille et la timeline, **afin que** l'app prenne le rythme et le
grain qui me conviennent.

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

## S2 — Décrire la structure des dossiers et le nom des fichiers

**En tant qu'**amateur qui a déjà rangé ses fichiers, **je veux** associer mes
niveaux de dossier et les motifs de mes noms de fichiers à des champs existants,
**afin que** la galerie propose des valeurs justes sans que je les ressaisisse.

**Particularités (propositions à trancher).**
- Par coffre, l'utilisateur associe un niveau de dossier (dossier de l'œuvre,
  parent, grand-parent…) à un champ existant : artiste, mouvement, type,
  collection, ou champ personnalisé. La lecture reste une suggestion ; elle ne
  s'écrit jamais seule.
- Sans réglage, on garde le comportement actuel : le dossier parent est suggéré
  quand aucun filtre n'est actif, le dossier filtré quand un filtre de lieu
  l'est. Aucune persistance de structure n'est inventée.
- L'utilisateur peut décrire le motif de ses noms de fichiers (`Artiste_Titre_Année`,
  ou tout autre ordre) et l'associer aux champs correspondants. Le motif sert à
  proposer, jamais à écrire en silence ; le comportement par défaut de 6 ne
  s'active qu'avec ce réglage.
- Une action explicite peut réécrire les métadonnées de toutes les œuvres du
  coffre selon cette structure. Avant : un avertissement clair. Pendant : un état
  de l'état précédent est gardé en mémoire de session. Après : l'annulation n'est
  plus possible ; le changement est définitif. Aucun fichier n'est déplacé ni
  supprimé ; le nom dérivé suit l'écriture (6).
- Les écritures se font par les mêmes champs standard que l'édition manuelle,
  sans toucher aux autres métadonnées.
- Hors périmètre : un éditeur de règles conditionnelles, des expressions
  régulières, une réécriture automatique au scan, et un historique persistant des
  migrations.

**Critère observable.** Sur une copie du coffre, j'associe le dossier parent au
champ artiste et le motif `Artiste_Titre_Année` ; les œuvres dont le nom suit ce
motif affichent une proposition d'artiste, sans écriture. Je lance la réécriture
explicite : les champs sont remplis et les noms suivent ; avant relance, je peux
annuler ; après relance, je ne peux plus.

**Dépend de.** [[26-Feature • Les dossiers sont des lieux]] (suggestion de lieu)
et [[6-Feature • Utiliser le nom de fichier comme métadonnée]] (motif de nom),
livrés.

## S3 — Reconstruire le cache et consulter les raccourcis

**En tant qu'**amateur, **je veux** reconstruire le cache des miniatures et
relire la liste des gestes, **afin de** réparer un affichage sans quitter l'app
et sans apprendre les raccourcis par cœur.

**Particularités.**
- La reconstruction du cache est une action explicite, sans explication technique
  dans l'interface, et n'écrit jamais dans le dossier source.
- La liste des raccourcis est celle de 14, en lecture seule : aucun raccourci
  personnalisable.

**Critère observable.** Je lance la reconstruction du cache : l'action se termine
sans explication technique et ne modifie aucun fichier source. J'ouvre la feuille
des raccourcis depuis les réglages : elle s'affiche, sans personnalisation.

**Dépend de.** [[14-Feature • Convoquer la liste des raccourcis]], livré.

## Questions ouvertes à trancher

1. La structure de dossiers et le motif de nom sont-ils un réglage du coffre ou
   de l'app ? Le ticket penche pour le coffre, comme les champs.
2. La réécriture en masse concerne-t-elle toutes les œuvres ou seulement celles
   dont les champs sont vides ? La valeur par défaut devrait être « vides
   seulement » ; la réécriture des champs existants doit être une seconde
   confirmation.
3. L'annulation de session couvre-t-elle aussi les renommages de fichiers, ou
   seulement les métadonnées ? Renommer en arrière est possible, mais doit être
   explicite.
4. Que devient une association de champ si le champ est supprimé ou renommé ?
5. Le motif de nom accepte-t-il des séparateurs libres, ou seulement `_` et `-` ?

## À vérifier

<!-- Provisoire : la liste complète s'écrit à la passe Next up, quand les
arbitrages ci-dessus sont rendus. -->

- [ ] J'ouvre les réglages du coffre ouvert, je change la durée du diaporama, je relance : la durée est conservée.
- [ ] Je change la taille des images : la grille et la timeline suivent sans relance.
- [ ] J'associe un niveau de dossier à un champ : une suggestion apparaît, sans écriture.
- [ ] Je lance la réécriture sur une copie : un avertissement précède, l'annulation de session fonctionne, et rien n'est déplacé ni supprimé.
- [ ] J'ouvre la feuille des raccourcis depuis les réglages : elle s'affiche, sans personnalisation possible.
- [ ] Je lance la reconstruction du cache : l'action se termine sans explication technique et ne modifie aucun fichier source.
- [ ] Aucun réglage de thème, de langue, de télémétrie ou de gestion des coffres n'apparaît dans cet écran.
