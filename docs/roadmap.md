# Roadmap produit — Galerie contemplative

Document de pilotage produit. Il décrit l'ordre des fonctionnalités, la valeur
attendue de chacune et les décisions déjà prises. Il ne prescrit aucune
architecture : les choix techniques restent du ressort de `plan` et d'Igor.

Règle de progression : une feature à la fois, livrée avec ses tests, et l'on ne
passe à la suivante qu'une fois son critère observable vérifié à la main.

---

## Où nous en sommes

La coquille existe (F0) : choix du dossier, scan récursif, miniatures en cache,
grille masonry. C'est une antichambre. Le cœur de l'app — une œuvre seule,
silencieuse — reste à construire. L'ordre de livraison suit la valeur ressentie,
pas la commodité technique.

---

## Pilotage

Une feature, un fichier : `docs/features/F<n> — <nom>.md`. Ses stories vivent à
l'intérieur, les unes sous les autres, au format de `docs/templates/story.md`.
Le frontmatter de ce fichier est le seul contrat que l'outil lit.

Le tableau de bord est [[docs/features.base|le tableau des features]]. La vue
« Tableau » est un kanban groupé par la propriété `status` : une carte par
feature, une colonne par état. Déplacer une carte d'une colonne à l'autre
réécrit ce `status` — c'est tout le pilotage. La vue « Ordre de livraison »
donne les mêmes features en table, triées par `order`.

Les états, dans l'ordre où ils s'enchaînent :

| État | Ce qu'il affirme | Qui le déplace |
| --- | --- | --- |
| À affiner | L'idée existe ; la story n'est pas tranchée. | Le product owner |
| Prête | Story, particularités et critère observable écrits ; le périmètre est clos, rien ne bloque le démarrage. | Le product owner |
| En cours | L'implémentation a commencé. Une seule feature à la fois. | Qui implémente |
| À vérifier | L'implémentation est finie ; le critère observable attend d'être constaté. | Qui implémente |
| Livrée | Le critère observable a été constaté à la main. | Le product owner |
| Refusée | Hors périmètre, ou idée écartée. On garde la trace. | Le product owner |

Tenue du tableau :

- La colonne `None`, à la fin, recueille les features dont le `status` manque ou
  est mal orthographié. Elle doit rester vide : c'est le seul signal d'alarme du
  dispositif.
- Les valeurs de `status` sont les colonnes elles-mêmes. On ne les renomme pas à
  la légère : on les choisit dans `groupOrder` de `docs/features.base`.
- Une feature refusée ne se supprime pas. Elle se range dans `Refusée`, pour que
  le refus ne se rediscute pas tous les trois mois.
- Une feature livrée ne se rouvre pas sans story nouvelle : on crée une feature
  suivante, avec son propre `order`.

L'ordre de livraison est porté par `order`, non par l'ordre alphabétique des
fichiers : F6 précède F5 parce que le tri par défaut est la date d'ajout — sans
index, il n'y a pas de tri par défaut honnête.

Le détail d'une feature ne s'écrit plus ici, mais dans son fichier. Modèles :
`docs/templates/feature.md` (squelette et frontmatter), `docs/templates/story.md`
(une story à insérer dans un fichier de feature).

Chaque fichier de feature se referme sur une `## Synthèse de session` : le
distillat de la dernière compression, daté, dix lignes au plus. C'est la mémoire
du dossier. Un agent qui reprend après un `clear` n'a besoin que de ce
paragraphe et de la story ; tout le reste du fil peut s'oublier sans dommage.

---

## Décisions transverses

- **L'œuvre ne se cache jamais.** Le panneau rétrécit la zone image, il ne la
  recouvre pas.
- **Le silence est une interface.** Pas de toast d'arrivée, pas d'indicateur de
  pause, pas d'écran de chargement plein cadre. Les échecs d'écriture font
  exception : ils sont discrets mais visibles, avec réessai.
- **Aucune modal.** Rien ne doit interrompre la contemplation.
- **Le chargement est progressif.** La grille se remplit au fil des miniatures ;
  le rideau « Chargement… » actuel disparaît.
- **Une seule serif**, réservée aux titres d'œuvres et aux libellés de mois.
  Tout le reste en sans-serif.
- **Pas de gras décoratif, pas d'ombre portée, pas de couleur d'accent.** Le
  contraste, l'espace et le rythme font le travail.
- **La mémoire est un fichier, pas un chat.** Toute compression laisse son
  distillat dans le fichier de feature concerné, sous `## Synthèse de session` ;
  un arbitrage transverse se range ici même. On ne compte jamais sur
  l'historique de conversation pour retrouver une décision.

---

## Hors périmètre, à refuser poliment

Albums et collections, notation par étoiles, notes en markdown, thème sombre,
tri par couleur ou par dominante, import depuis le web, partage, comptes,
synchronisation, « œuvre du jour », statistiques de collection, recherche
floue par similarité.

Chacune ajoute du bruit sans servir la contemplation. Une idée hors périmètre
qui revient avec insistance mérite son fichier de feature, `status: Refusée` :
le refus cesse alors d'être une conversation.

---

## Points laissés à l'équipe technique

- Stratégie d'identification stable d'un fichier (chemin relatif + taille, ou
  hash) pour la date de première détection.
- Comportement détaillé sur volume réseau et fichiers en lecture seule
  (l'exigence produit est ci-dessus : jamais de blocage).
- Format exact de l'index (JSON ou SQLite), du moment qu'il reste un cache
  reconstructible.
- Sort de la propriété `depends_on` : simple lecture pour l'instant, sans
  vérification automatique de cohérence.
