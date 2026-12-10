---
status: Backlog
top_prio: false
depends_on: []
epic: "[[EPIC 0 — La galerie contemplative]]"
branch:
branch_url:
---

# 27-Refacto • Les champs structurés deviennent des tags préfixés

**Valeur.** Mes champs gardent leur nom dans l'app, mais le fichier ne parle plus
qu'une langue : le mot-clé. Une œuvre décrite ici reste lisible partout ailleurs,
et un mot que j'ajoute à la main ne se confond jamais avec un champ que j'ai
rempli.

## Le principe

Un seul réservoir de vocabulaire dans le fichier : les mots-clés
(`XMP-dc:Subject` + `IPTC:Keywords`, déjà fusionnés à la lecture). Il s'y range
deux natures, distinguées par la forme :

- **Un champ structuré** (collection, type, mouvement, champ personnalisé)
  s'écrit en tag préfixé : `Collection/Portraits de famille`,
  `Mouvement/Impressionnisme`, `Technique/Huile sur toile`,
  `Nom-du-champ/Info` ;
- **Un tag libre** reste flottant, sans barre oblique, à la racine du vocabulaire.

Le préfixe n'est qu'un rangement de stockage : dans l'app, un champ reste un
champ, à sa place dans le panneau, avec son libellé et son éditeur propres. Un
tag préfixé n'est pas une nouvelle manière de saisir les champs ; c'est la trace
que le fichier en garde.

**Ce que ce refacto change quand même — à assumer franchement.** La définition
d'un `refacto` est « un travail sans effet observable voulu » ; ce ticket la
déborde. Le contenu des mots-clés écrits dans le fichier change, donc un
observateur extérieur (exiftool, ExifToolGUI, un autre catalogue) voit autre
chose après qu'avant, et les fichiers déjà décrits doivent être relus puis
migrés. L'interface, elle, ne doit pas bouger : c'est la seule partie qui
ressemble à un refacto. Le type est retenu parce que la valeur est de
consolidation, non de capacité nouvelle ; si la passe `Next up` conclut autrement,
elle peut le requalifier en `feature` sans changer la story.

**État des lieux (au 2026-12-09).** Collection vit dans `XMP-dc:Relation`,
Mouvement dans `XMP-iptcCore:IntellectualGenre` (liste séparée par `;`), Type
dans `XMP-dc:Type` (liste), les tags libres dans `XMP-dc:Subject` + `IPTC:Keywords`.
Titre, artiste, année, favori et commentaire vivent dans des propriétés
standard propres (`XMP-dc:Title`, `XMP-dc:Creator`, `XMP-dc:Date`,
`XMP-xmp:Marked`, `XMP-dc:Description`) : ce sont des champs *standard*, pas des
champs *originaux*, et ils ne sont pas concernés par le basculement — sauf
arbitrage contraire ci-dessous.

## S1 — Fixer le modèle et les préfixes

**En tant que** concepteur de la galerie, **quand** je regarde un fichier décrit
par l'app, **je veux** un vocabulaire de préfixes arrêté une fois pour toutes,
**afin que** deux œuvres du même coffre parlent exactement la même langue.

**Particularités (propositions à trancher).**

- Un tableau clos des préfixes : `Collection`, `Type`, `Mouvement`, puis les
  champs personnalisés du coffre. Un préfixe inconnu n'est jamais inventé à la
  lecture.
- Le libellé affiché dans le panneau et le préfixe écrit dans le fichier sont
  deux choses distinctes ; le préfixe est stable, le libellé peut être plus
  aimable (« Mouvement » plutôt que `Mouvement`).
- La casse et les accents du *préfixe* sont normalisés à l'écriture ; la casse
  et les accents de la *valeur* sont conservés tels que saisis (la lecture reste
  insensible à la casse, comme aujourd'hui).
- Un document court consigne le modèle (préfixes, séparateur, normalisation,
  règles de collision) : c'est le contrat que S2 et S3 appliquent, et ce que
  l'implémenteur ne doit pas avoir à réinventer.
- Aucune écriture dans les fichiers, aucune ligne de code dans cette story.

**Critère observable.** Le document existe ; il nomme chaque préfixe, dit ce
qu'on fait d'une valeur contenant une barre oblique, et permet d'écrire la story
d'écriture sans nouvelle question produit.

**Dépend de.** Rien.

## S2 — Projeter les tags préfixés sur les champs

**En tant qu'**amateur qui ouvre un fichier écrit par un autre outil, **quand**
il porte `Mouvement/Impressionnisme` dans ses mots-clés, **je veux** voir
« Impressionnisme » dans le champ Mouvement, **afin de** ne pas avoir à recopier
ce que le fichier sait déjà.

**Particularités (propositions à trancher).**

- Lecture : tout mot-clé préfixé d'un préfixe connu remplit le champ
  correspondant ; les mots-clés sans préfixe connu restent des tags libres,
  inchangés et affichés comme tels.
- Les anciennes propriétés standard (`Relation`, `IntellectualGenre`, `Type`)
  restent lues tant que la migration n'a pas eu lieu, avec la règle de priorité
  à fixer en cas de désaccord entre les deux sources.
- Une valeur déjà écrite en tag préfixé et en propriété standard ne doit
  jamais apparaître deux fois dans le panneau ni se dédoubler au filtrage.
- Le cache de vocabulaire (`Vocabulary`) continue d'alimenter l'autocomplétion
  des champs sans que les tags préfixés ne s'y invitent comme tags libres.
- Lecture seule : aucun fichier n'est réécrit par cette story.

**Critère observable.** Je prends une copie d'œuvre, j'y ajoute à la main le
mot-clé `Mouvement/Impressionnisme`, je relance l'app : le champ Mouvement
affiche « Impressionnisme », et l'éditeur de tags ne le présente pas comme un
tag ordinaire.

**Dépend de.** S1.

## S3 — Écrire les champs en tags et migrer l'existant

**En tant qu'**amateur, **quand** je renseigne un champ, **je veux** que le
fichier n'en garde qu'une trace, **afin que** la même information ne se
contredise jamais d'un outil à l'autre.

**Particularités (propositions à trancher).**

- Écrire un champ, c'est ajouter/retirer le seul tag préfixé correspondant,
  sans toucher aux autres mots-clés ; vider un champ retire ses tags préfixés.
- Une migration explicite et idempotente des fichiers déjà décrits : les
  propriétés standard sont converties en tags préfixés, puis — selon
  l'arbitrage sur le double stockage — conservées en miroir ou supprimées.
  Aucun fichier n'est migré en silence au scan ; l'action se demande.
- Une migration interrompue ne laisse ni doublon ni perte : relancer la
  migration achève le travail sans réécrire ce qui est déjà juste.
- Les préfixes écrits par une version future ou un autre outil ne sont jamais
  détruits par une écriture de champ voisin.
- Une copie dans un dossier temporaire sert de terrain d'essai ; le coffre réel
  n'est jamais le laboratoire.

**Critère observable.** Sur une copie, je remplis Mouvement avec
« Impressionnisme » : le fichier porte le tag préfixé et plus la propriété
standard ; je vide le champ : le tag disparaît et les tags libres restent. Je
lance la migration sur un fichier ancien : il est converti une fois, et une
seconde exécution ne change rien.

**Dépend de.** S1 et S2.

### S4 — Ajouter un champ au coffre

**En tant qu'**amateur dont la collection demande un champ que les standards
ignorent, **je veux** créer ce champ depuis le panneau d'informations,
**afin que** toutes les œuvres du coffre puissent le recevoir sans passer par un
outil externe.

**Particularités.**
- Un champ personnalisé appartient à un coffre. Il est stocké comme tag préfixé
  (`Champ/<nom>`) pour rester lisible hors de l'app, et son libellé est le nom
  donné par l'amateur.
- La création se fait depuis le panneau d'informations, dans une zone discrète ;
  les réglages pourront reprendre la même action plus tard sans changer le
  modèle.
- Une fois créé, le champ est proposé pour toutes les œuvres du coffre, vide par
  défaut. Il n'écrit rien tant que l'amateur ne saisit pas de valeur.
- Renommer le champ met à jour le préfixe sur les fichiers concernés, après
  confirmation. Supprimer le champ le retire de l'interface et laisse les tags
  dans les fichiers : aucune destruction silencieuse.
- Un champ personnalisé ne peut pas usurper un champ standard ni le mot-clé
  réservé `Vu en vrai`. Les noms vides, en double ou excessivement longs sont
  refusés.
- Hors périmètre : types de champ (date, nombre, booléen), valeurs obligatoires,
  champs calculés, import/export de schéma.

**Critère observable.** Je crée « Techniques » dans le panneau : le champ
apparaît sur toutes les œuvres du coffre. Je saisis « Huile » sur une œuvre : le
fichier porte `Champ/Techniques=Huile`. Je renomme le champ : le tag suit après
confirmation. Je le supprime : le tag reste dans le fichier.

**Dépend de.** S1 à S3 (modèle de tags préfixés).

## Hors périmètre
- Créer un système d'albums, de dossiers-tags ou de hiérarchie navigable : la
  barre oblique range, elle n'ouvre pas un arbre.
- Réécrire l'éditeur de tags, les filtres ou la recherche : leurs évolutions
  éventuelles se discutent ailleurs, une fois le modèle arrêté.
- Toucher aux champs standard (titre, artiste, année, favori, commentaire) et au
  mot-clé réservé `Vu en vrai` de [[17-Feature • Deux champs de plus]], sauf arbitrage
  explicite.
- Migrer en masse sans geste de l'amateur, et écrire quoi que ce soit au scan.

## À vérifier

<!-- Provisoire : la liste complète s'écrit à la passe Next up, quand les
arbitrages ci-dessous sont rendus. -->

- [ ] Le panneau affiche les mêmes champs qu'avant le refacto ; ni libellé, ni
      place, ni geste ne changent.
- [ ] Ouvert dans un outil de métadonnées, un fichier décrit porte ses champs en
      tags préfixés, et ses tags libres sont intacts.
- [ ] Une œuvre ancienne, non migrée, reste lisible dans l'app ; la migration
      faite une fois ne se rejoue pas.

## Questions ouvertes à trancher

1. **Les préfixes exacts, et leur casse.** `Mouvement`, `Type` et `Collection`
   suffisent-ils, ou faut-il un préfixe plus explicite (`Champ/Mouvement`) pour
   qu'un tag préfixé ne ressemble jamais à un tag libre thématique ? Singulier
   ou pluriel ? Accents conservés (`Mouvement` n'en porte pas, `Année` si) ?
2. **La barre oblique dans une valeur.** `Collection/A/B` est-il un chemin à
   deux niveaux ou une valeur contenant une barre ? On échappe, on remplace, on
   refuse la saisie ? La règle doit être unique et écrite.
3. **La collision avec un tag libre.** Que faire d'un tag libre déjà nommé
   exactement `Mouvement/Impressionnisme`, venu d'un autre outil ? On l'adopte
   comme champ, on le laisse flottant, on le signale ? Et si l'amateur tape ce
   texte dans l'éditeur de tags, devient-il un mouvement ?
4. **La lecture des anciennes métadonnées et la migration.** Les propriétés
   standard restent-elles lues indéfiniment, ou seulement jusqu'à migration ?
   En cas de désaccord entre `IntellectualGenre` et `Mouvement/…`, laquelle
   gagne ? La migration est-elle opt-in, proposée au premier lancement, ou
   automatique à la première écriture de l'œuvre ?
5. **Le double stockage des propriétés standard.** `XMP-dc:Type` est un champ
   DCMI standard et `IntellectualGenre` un champ IPTC pensé pour cela : les
   quitter pour un mot-clé, c'est perdre la lisibilité par les outils qui
   connaissent ces vocabulaires. Trois voies : un seul stockage en mot-clé
   (simple, mais rupture avec le tableau §4) ; double écriture (lisible partout,
   mais deux sources à réconcilier) ; conservation des propriétés standard et
   tags préfixés seulement pour les champs personnalisés (le plus prudent, le
   moins conforme à la demande). Le choix engage `docs/PRODUIT.md` §4, qui devra être
   amendé à la passe `Next up` — sans quoi le ticket contredira la spec.
6. **Les champs standard à conserver.** Titre, artiste, année, favori,
   commentaire restent-ils dans leurs propriétés propres ? La réponse rapide est
   oui (ce sont des champs standard, lus par tous les outils, et le nom de
   fichier en dérive) ; il faut le dire explicitement, car c'est la frontière du
   basculement.
7. **La création des champs personnalisés.** Qui nomme un champ, et où ? Un
   champ créé dans un coffre, ou pour toute l'app ? Le préfixe est-il figé à la
   création (renommer un champ réécrit-il tous les fichiers) ? Cela recoupe la
   demande de champs par coffre consignée en [[26-Feature • Les dossiers sont des lieux]] : un seul mécanisme, ou deux ?
8. **La visibilité dans l'éditeur de tags et les filtres.** Un tag préfixé
   apparaît-il dans l'éditeur de tags, en lecture seule, masqué, ou éditable ?
   S'il est masqué, comment l'amateur retire-t-il un mouvement hérité d'un autre
   outil ? S'il est visible, le filtre générique par tag double-t-il le filtre
   Mouvement, et la recherche renvoie-t-elle deux fois la même œuvre ?
9. **Le mot-clé réservé `Vu en vrai`.** Doit-il devenir lui aussi un tag
   préfixé (`Marqueur/Vu en vrai`) pour l'homogénéité, ou rester flottant comme
   décidé en [[17-Feature • Deux champs de plus]] ? Le convertir rouvre une décision
   récente ; le laisser crée une exception assumée.
10. **Les limites du format.** `IPTC:Keywords` est une liste plate, parfois
    bornée en longueur ; un préfixe allonge chaque valeur. Ce point se vérifie
    techniquement (plan / Igor), mais la réponse peut contraindre la longueur
    des préfixes, donc il remonte au produit.
