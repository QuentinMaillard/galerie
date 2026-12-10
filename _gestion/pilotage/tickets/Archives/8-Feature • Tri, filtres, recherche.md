---
status: Livrée
top_prio: false
depends_on:
  - "[[3-Feature • Panneau d'informations en lecture]]"
  - "[[4-Feature • Favori]]"
  - "[[7-Feature • Index, date d'ajout et timeline]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
---

# 8-Feature • Tri, filtres, recherche

**Valeur.** Retrouver, dans une collection qui grandit, la poignée d'œuvres qui
me touchent à cet instant, sans quitter la contemplation.

## S1 — Réduire la collection à une série

**En tant qu'amateur, quand la collection grandit, je veux la réduire à un
ensemble qui m'intéresse, afin de contempler une série plutôt qu'un
catalogue.**

**Particularités.**
- Tri, un seul actif à la fois, sens fixe (pas de bascule ascendant/descendant) :
  date d'ajout (défaut, plus récent d'abord), artiste A→Z, type A→Z, mouvement
  A→Z, titre A→Z, aléatoire.
- Le tri gouverne la grille et la visionneuse ouverte depuis la grille. La
  timeline garde son ordre chronologique par mois : les filtres et la recherche
  s'y appliquent, le tri non, et le sélecteur de tri n'y est pas proposé (§6.3
  ne mentionne que les filtres pour la timeline ; ceci précise la formule de
  F6). La recherche est une réduction, pas un ordre : elle réduit la timeline
  comme elle réduit la grille. La visionneuse ouverte depuis la timeline suit
  l'ordre de la timeline.
- Aléatoire : un tirage a lieu au moment où l'on choisit « aléatoire ». L'ordre
  reste stable ensuite — navigation, plein écran, frappe dans la recherche et
  changement de filtre ne re-tirent pas ; un filtre conserve l'ordre relatif des
  œuvres qui restent. Rechoisir « aléatoire » dans le menu re-tire. Le tirage ne
  survit pas au relancement.
- Filtres combinables, ET entre catégories : tags (plusieurs, OU entre eux),
  type (plusieurs, OU), mouvement (plusieurs, OU), artiste (un seul), favoris
  uniquement (bascule). Chaque catégorie se vide d'un geste.
- Recherche libre : une suite de termes séparés par des espaces ; chaque terme
  doit apparaître dans le titre, l'artiste, un type, un mouvement ou un tag (ET
  entre termes, OU entre champs). Insensible à la casse et aux accents (un
  « ete » trouve « Été »), par sous-chaîne. Pour une œuvre sans titre, le nom du
  fichier sans extension en tient lieu, comme dans le panneau et le tri.
- La recherche et les filtres se composent en ET : la vue — grille ou timeline —
  montre l'intersection. Le texte de recherche n'apparaît pas en puce ; il vit
  dans son champ.
- Vocabulaire des menus : uniquement les valeurs réellement présentes dans au
  moins une œuvre du dossier au moment du scan — pas l'historique
  d'autocomplétion de l'édition, qui peut garder des valeurs disparues. Une
  valeur vide ne figure jamais au menu.
- Compteurs : nombre d'œuvres portant la valeur ; une œuvre à plusieurs types,
  mouvements ou tags compte sous chacune de ses valeurs. Les compteurs portent
  sur la collection entière, indépendamment de la recherche et des filtres
  actifs : le menu est la carte de la collection, pas un reflet de la vue.
- Premier lancement : l'indexation des métadonnées se fait en tâche de fond.
  Silence total — aucun écran de chargement, aucune mention, aucun squelette.
  Les menus s'ouvrent sur ce qui est déjà connu et se complètent aux ouvertures
  suivantes ; un menu fige ses valeurs et ses compteurs à l'instant où il
  s'ouvre, pour que rien ne s'incrémente sous les yeux. La grille n'attend
  jamais l'indexation.
- Menus : un déclencheur discret par catégorie dans la barre du haut, une liste
  simple défilante avec les compteurs, refermée au clic ailleurs ou par `Échap`.
  Ni tiroir, ni modal, ni arborescence.
- Accès au filtre favoris : un petit cœur dans la barre du haut, à côté des
  menus, est le geste — la découverte ne passe pas par un menu. Clic = bascule ;
  cœur plein, très pâle, quand il est actif (même vocabulaire que F3), et clic à
  nouveau = retrait. Il tient lieu de puce : pas de seconde « puce Favoris »
  redondante.
- État actif visible discrètement : les valeurs choisies forment des puces
  refermables sous la barre du haut ; le cœur actif en est une, d'une autre
  forme. Pas de barre d'outils lourde, pas de bouton « tout effacer ».
- Aucun résultat : un seul mot discret au centre, « Aucune œuvre », en encre
  atténuée, sans illustration ni message d'erreur ; les puces et le cœur restent
  pour revenir en arrière.
- Mise à jour à chaque frappe et à chaque choix, sans rechargement, sans écran
  de chargement, sans délai perceptible. La position de défilement n'est pas
  réinitialisée par un filtre, un tri ou une frappe ; elle n'est bornée que si
  le contenu devient plus court.
- Une édition de métadonnées (F4) met à jour menus, compteurs et sélection sans
  relancement ; l'œuvre éditée peut quitter la vue si elle ne correspond plus.
  Pendant que la visionneuse est ouverte, la sélection visible est figée : elle
  n'est recalculée qu'au retour à la grille, pour qu'aucune œuvre ne disparaisse
  sous les yeux. En grille, un retrait de favori sous le filtre « favoris » la
  fait disparaître aussitôt.
- Tri des valeurs vides : une œuvre sans titre, artiste, type ou mouvement est
  classée en fin de tri, jamais masquée. Pour plusieurs valeurs, on trie sur la
  première dans l'ordre alphabétique. À égalité, la date d'ajout la plus récente
  d'abord, puis le titre A→Z, afin que l'ordre soit stable et sans clignotement.
- Les filtres, le tri et la recherche ne sont pas persistés d'un lancement à
  l'autre : on rouvre sur la collection entière, triée par date d'ajout, la plus
  récente en tête. Ils survivent au changement de vue dans la session et se
  remettent à zéro quand on change de dossier source.
- Ce ticket ne touche ni au diaporama (F9, qui dépendra de F5), ni à la
  sélection multiple (F10). Aucun filtre n'écrit dans un fichier.
- Hors périmètre : tri par année, par couleur, par dimensions ou par date de
  fichier ; historique de recherche ; filtres sauvegardés ; recherche floue ou
  par similarité.

**Critère observable.** « Je filtre par un tag et je trie par artiste : la
grille se met à jour instantanément. » (Spec §11.3, mot pour mot.) À la main :
les puces restent visibles et se referment ; la flèche droite en plein écran
parcourt la même sélection, dans le même ordre, sans en sortir ; au relancement,
la collection entière revient, triée par date d'ajout, la plus récente en tête.

**Dépend de.** [[3-Feature • Panneau d'informations en lecture]] (lecture du titre, de
l'artiste, des types, des mouvements et des tags), [[4-Feature • Favori]] (filtre
favoris), [[7-Feature • Index, date d'ajout et timeline]] (date d'ajout et tri par défaut), toutes
livrées. F5 suppose que ces champs soient disponibles pour toute la collection,
pas seulement pour l'œuvre ouverte ; le moyen — index, cache, lecture à la
demande — revient à plan et Igor, pas à ce ticket.

## Synthèse de session

**2026-12-09 — Livrée, constat sur le tronc et archivage**
- **État.** Ticket `Livrée` ; fusion sur `main` sans commit de merge (`089aa2e` feat, `c92aeb5` docs, `a8c100a` synthèse), branche locale supprimée ; 230 tests verts (33 fichiers), types propres.
- **Tranché.** Critère §11.3 constaté à la main sur `main` : filtre par tag, tri par artiste, puces, flèche droite dans la même sélection, retour à la collection entière au relancement.
- **Tranché.** Métadonnées par œuvre dans `LibraryIndex`, `ImageEntry` inchangé, IPC `listMetadata` + `catalog:updated` par lots ; recherche et filtres sur les deux vues, tri sur la grille seule ; cœur favori sans puce doublon ; compteurs figés à l'ouverture d'un menu ; premier lancement silencieux.
- **Tranché.** Revue signée « aucun bloquant restant » après deux tours : garde d'empreinte réservée au warmup, warmup abandonné après scan réussi, re-tirage aléatoire, catalogue scopé au dossier, favori rafraîchi, rang aléatoire migré au renommage, vocabulaire par lots, backfill relu, flush à la fermeture.
- **Ouvert.** Suggestions 9 à 11 différées avec justification : déduplication de `FullscreenViewer`, allègement d'`App.svelte`, tests supplémentaires de câblage.
- **Ensuite.** Ticket clos, rangé dans `_gestion/pilotage/tickets/Archives/` ; ne se rouvre pas sans story nouvelle. La feuille de route reprend au ticket suivant.
- **Pendant le dev (hors story).** Règle « fermer l'app et relancer `npm run dev` à la fin de chaque phase » ajoutée à `AGENTS.md` (`c92aeb5`).
