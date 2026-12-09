---
status: Livrée
type: feature
order: 4
depends_on:
  - "[[F2 — Panneau d'informations en lecture]]"
epic: "[[EPIC 0 — La galerie contemplative]]"
spec: §8, §11.2
---

# F4 — Édition des champs

## S1 — Nommer ce que je regarde

**En tant qu'amateur, je veux nommer et décrire ce que je regarde, afin que la
collection me ressemble et survive à l'application.**

**Particularités.**
- Édition dans le panneau `I`. Écriture immédiate sur `Entrée` ou au clic sur le
  bouton `enter` du champ. Aucun bouton « Enregistrer ».
- Chaque champ texte affiche deux boutons discrets avec une icône de touche :
  `enter` valide, `esc` annule. Cliquer ailleurs ne valide ni n'annule : la
  saisie reste en cours, avec son brouillon.
- Fermer le panneau abandonne les brouillons en cours sans les écrire.
- Autocomplétion pour artiste, type, mouvement et tags, alimentée par l'existant.
- Type : liste de techniques (peinture à l'huile, gravure, estampe, peinture
  murale, peinture numérique…), recherchable, multisélection. Une base d'une
  vingtaine d'options est proposée ; une valeur libre ajoutée rejoint la base.
- Mouvement : liste de mouvements de l'histoire de l'art, recherchable,
  multisélection. Une base d'une trentaine d'options couvre les grandes périodes
  et aires culturelles ; une valeur libre ajoutée rejoint la base.
- Année de création : millésime à quatre chiffres, vide pour effacer.
- Tag : chaîne libre, insensible à la casse, sans hiérarchie. `Entrée` ajoute,
  `Échap` annule la saisie du champ sans fermer le panneau.
- Un seul artiste par œuvre ; type et mouvement peuvent contenir plusieurs
  valeurs.
- Champs touchés, et eux seuls : titre, artiste, type, mouvement, année, tags,
  favori. Toute autre métadonnée du fichier est préservée intacte.
- En cas d'échec : indicateur discret sur le champ concerné, action de réessai.
  L'œuvre reste contemplable, rien n'est bloqué.
- Fichier en lecture seule ou volume réseau : les champs restent éditables en
  apparence, l'échec est signalé comme ci-dessus. On ne désactive pas l'app.
- Si les métadonnées sont écrites mais que le renommage dérivé échoue (collision,
  nom trop long), l'app le dit explicitement : les champs sont enregistrés, le
  nom du fichier reste inchangé.

**Critère observable.** Je tape un titre, un type, un mouvement et une année,
je ferme l'app, j'ouvre le fichier ailleurs : ces champs y sont, les autres
métadonnées du fichier sont intactes, et les étiquettes couleur du système ne
sont pas modifiées.

**Dépend de.** F2.

## Synthèse de session

- 2026-12-08 — État : titre, artiste, type, mouvement, année et tags éditables dans le panneau `I`, écriture à la sortie du champ ou sur `Entrée`, autocomplétion alimentée par un cache de vocabulaire réchauffé une fois par dossier, échec par champ avec réessai. Le titre est une zone multiligne préremplie, qui grandit et revient à la ligne sans déborder. Vérifié au runtime sur des copies temporaires : hints `enter`/`esc`, clic extérieur qui conserve le brouillon, fermeture du panneau qui l'abandonne, et écriture par le bouton `enter`.
- Tranché : les tags vont dans `XMP-dc:Subject` et `IPTC:Keywords` ; le type dans `XMP-dc:Type` (liste) ; le mouvement dans `XMP-iptcCore:IntellectualGenre` (valeurs jointes par `;`) ; l'année dans `XMP-dc:Date`. Les écritures sont sérialisées par fichier.
- Tranché : Type et Mouvement sont des multi-sélections recherchables ; une valeur libre est écrite dans l'œuvre puis rejoint le vocabulaire du dossier. Le cache reste reconstructible et ne fait pas autorité.
- Tranché : les listes Svelte sont copiées en tableaux simples avant l'IPC ; leur brouillon se recale à l'arrivée des métadonnées sans écraser une saisie échouée.
- Tranché : une lecture tardive des métadonnées ne doit ni écraser une saisie en cours ni vider les tags déjà affichés ; `Échap` annule le champ sans fermer le panneau.
- Tranché : les champs texte montrent des boutons cliquables `enter`/`esc` avec une icône de touche ; le blur ne valide plus, et fermer le panneau jette les brouillons en remontant les composants.
- Tranché : un fichier non inscriptible reste éditable en apparence, l'échec s'affiche sur le champ et le réessai aboutit une fois le dossier réécrivable.
- Tranché : une collision de renommage n'est pas un échec d'écriture ; elle affiche un message distinct et les métadonnées restent enregistrées. `Entrée` dans une multi-sélection vide ne choisit jamais la première option.
- Ouvert : comportement sur volume réseau non constaté ; seul un dossier non inscriptible a été simulé.
- Ouvert : le WebP malgré une extension `.jpg` reste non écrivable par exiftool ; le renommage dérivé échoue alors et le champ le signale.
- Ensuite : livrée après constat manuel ; F5 prend la suite.
