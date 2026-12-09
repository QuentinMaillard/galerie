# Grammaire des animations

Référence produit du mouvement dans Galerie contemplative. Elle ne prescrit pas
d'implémentation : les jetons CSS et leur lecture en JavaScript appartiennent à
`plan` et Igor. Elle fixe ce que l'amateur doit ressentir et les valeurs qui le
produisent.

Le principe tient en une phrase : **l'interface bouge d'une seule main.** Trois
durées de geste, une durée de veille, deux courbes. Rien d'autre. Pas de rebond,
pas d'ombre, pas de dépassement, pas de rotation, pas de mouvement décoratif.
Le papier ne rebondit pas ; il se pose.

## Les durées

| Jeton | Valeur | Ce qu'il gouverne |
| --- | --- | --- |
| `--dur-touch` | **120 ms** | Micro-retour : couleur et opacité d'une commande, cœur, glyphe, disque, barre du haut. Le doigt doit sentir une réponse immédiate. |
| `--dur-ui` | **200 ms** | Apparition d'une surface d'interface : commandes, légende, contenu du panneau, fondu de repli. L'aperçu de la voisine en prend deux (400 ms), par dérogation du constat du 2026-12-09. |
| `--dur-move` | **280 ms** | Déplacement d'une chose : l'œuvre plein écran, la largeur du panneau, la flèche qui suit le bord. |
| `--dur-sleep` | **700 ms** | L'unique effacement lent : l'interface qui s'endort à l'inactivité. |

La veille n'est pas une quatrième gamme : c'est une exception assumée. Ce qui
s'endort s'éteint lentement ; tout le reste s'efface vite.

Les huit durées sans nom (120, 180, 200, 220, 260, 300, 640, 700 ms) sont
ramenées à quatre jetons nommés. Une durée qui n'est pas dans ce tableau est un
défaut.

## Les courbes

Deux courbes, pas trois.

| Jeton | Valeur | Usage |
| --- | --- | --- |
| `--ease-settle` | `cubic-bezier(0.22, 0.61, 0.36, 1)` | Tout ce qui arrive ou se déplace, dans les deux sens. Départ franc, arrivée posée. |
| `--ease-leave` | `cubic-bezier(0.55, 0.06, 0.68, 0.19)` | Tout ce qui disparaît parce qu'on l'a quitté ou demandé. Départ posé, sortie franche. |

Le déplacement utilise `settle` dans les deux sens : un geste de retour est le
même geste, joué à l'envers, pas une chute accélérée. Seules les disparitions
purement optiques (opacité, visibilité) emploient `leave`.

## Table des surfaces

| Surface | Entrée | Sortie |
| --- | --- | --- |
| Voile et légende de vignette (grille, timeline) | 200 ms `settle` | 120 ms `leave` |
| Cœur de vignette | 120 ms `settle` | 120 ms `leave` |
| Boutons de barre du haut, menus | 120 ms `settle` | 120 ms `leave` |
| Commandes de la visionneuse | 200 ms `settle` | 700 ms `leave` (veille) |
| Repère de période | 200 ms `settle` | 700 ms `leave` (veille) |
| Largeur du panneau, décalage de la flèche droite | 280 ms `settle` | 280 ms `settle` |
| Contenu du panneau | 200 ms `settle`, sans délai | 120 ms `leave` |
| Glyphe et disque de bord | 120 ms `settle` | 120 ms `leave` |
| Aperçu de la voisine | 400 ms `settle` (2 × `--dur-ui`), échelle 0,98 → 1 | 120 ms `leave`, échelle 1 → 0,98 |
| Œuvre plein écran | 280 ms `settle` | 280 ms `settle` |
| Passage d'une œuvre à l'autre | 280 ms `settle`, glissement 24 px + fondu | 280 ms `settle`, glissement 24 px + fondu |
| Fondu de repli (vignette absente ou hors champ) | 200 ms `settle` | 200 ms `leave` |
| Passage vignette → pleine résolution | 120 ms `settle` | — |
| Battement du favori | 560 ms (2 × 280), montée `settle`, retombée `leave` | — |

Le battement du favori reste un battement d'opacité (0 → 0,65 → 0), sans échelle
ni rebond. Il confirme le geste, il ne le célèbre pas.

Le passage de la vignette à la pleine résolution est un raffinement de texture,
pas un nouvel écran : 120 ms `settle` sur l'opacité de l'image pleine, sans
déplacement ni échelle, la vignette restant dessous. Aucun fondu croisé large.

## La chorégraphie de l'aperçu de la voisine

C'est le geste qui a motivé cette grammaire ; il se décrit comme une pose, pas
comme une liste de propriétés.

1. **Un seul déclencheur : la bande de bord.** La largeur d'une main (au moins
   96 px) est la seule source de vérité. Le survol du bouton de 46 px n'est pas
   une seconde condition : autrement, l'aperçu clignote quand le pointeur passe
   du disque à la vignette. Le même état gouverne le glyphe, le disque et
   l'aperçu.
2. Le pointeur entre dans la bande. **Aucun délai.** Le disque de papier et le
   glyphe se dissolvent ensemble en 120 ms `settle`. Le disque ne s'envole pas,
   il s'efface.
3. Au même instant, la vignette de la voisine se pose vers l'intérieur en
   400 ms `settle` (2 × `--dur-ui`, doublé au constat du 2026-12-09) : opacité
   0 → 1 et échelle 0,98 → 1, l'origine de l'échelle étant le bord extérieur.
   Elle a l'air déposée sur le papier, jamais lancée. Pas de glissement : une
   image lourde ne coulisse pas.
4. **Aucune flèche dans la vignette.** Le glyphe du disque est la seule flèche de
   la direction. Deux flèches centrées différemment (46 px et 140 px) se
   décalaient d'environ 47 px pendant le fondu croisé : c'était le défaut le plus
   visible. L'aperçu est une image seule, sans légende, sans bord épais, sans
   ombre.
5. Le pointeur quitte la bande : l'aperçu se retire en 120 ms `leave` (échelle
   1 → 0,98), le glyphe et le disque reviennent en 120 ms `settle`. La sortie est
   plus vive que l'entrée : on a choisi, ou l'on s'en va.

Panneau ouvert ou image zoomée : pas d'aperçu, la flèche reste. Aux extrémités,
le bord n'existe pas. Pendant le diaporama, rien. **Au clavier, pas d'aperçu :**
le focus garde le glyphe et son contour ; l'aperçu est une affordance de
pointeur, pas une seconde navigation.

## Le feuilletage d'une œuvre à l'autre

Le passage d'une œuvre à sa voisine n'est pas un couloir : c'est une page qu'on
tourne. L'image ne traverse pas l'écran ; elle se décale d'un doigt et se pose.

1. **Un seul déclencheur, quatre entrées.** Le bouton de flèche, le clavier
   `←` / `→`, le balayage de trackpad et le clic sur l'aperçu de la voisine
   empruntent le même chemin. Aucun n'a son mouvement propre, aucun n'arrive
   d'un coup quand les autres glissent.
2. **Le sens suit le contenu.** La suivante entre par la droite et se pose vers
   la gauche ; la précédente entre par la gauche. L'ancienne dérive du côté
   opposé en s'effaçant. Le balayage suit les doigts.
3. **280 ms `settle` pour les deux couches.** La nouvelle part à 24 px de son
   bord d'entrée et à l'opacité 0, puis rejoint sa place et l'opacité 1 ;
   l'ancienne dérive de 24 px du côté opposé et s'efface. 24 px, un quart de
   main : assez pour que le regard sente le sens, trop peu pour qu'il suive un
   objet. Aucune échelle, aucune ombre, aucun rebond, aucune rotation, aucune
   parallaxe.
4. **Jamais de scène vide.** L'ancienne reste visible tant que la nouvelle ne
   s'est pas posée. La nouvelle est d'abord la vignette en cache ; la pleine
   résolution la raffine en 120 ms, sans déplacement ni échelle ajoutés.
5. **Une seule transition à la fois.** Une navigation pendant les 280 ms
   interrompt le geste visible et repart de là : pas de file d'attente, pas de
   glissement cumulé. Une pression, une œuvre.
6. **Les exceptions sont muettes.** Image zoomée : passage immédiat, retour à
   l'échelle 1, on ne fait pas voyager une loupe. Panneau ouvert : le passage
   se joue dans la scène rétrécie ; le panneau et son contenu ne participent
   pas. Aux extrémités : rien, pas de demi-geste. Pendant l'entrée ou la sortie
   de la visionneuse, et pendant le diaporama, rien non plus.
7. **`prefers-reduced-motion`** : passage instantané, sans glissement ni fondu.

## Le panneau

La largeur est un déplacement : 280 ms `settle`, dans les deux sens. La flèche
du bord droit suit exactement le même tempo, pour rester collée à l'image.

Le contenu n'a plus de délai de 80 ms. Il apparaît en 200 ms `settle` pendant que
le tiroir s'ouvre ; le découpage du panneau le révèle naturellement. À la
fermeture, il s'efface en 120 ms `leave`, puis le tiroir se referme en 280 ms.
Le contenu part avant le meuble : c'est plus propre que de voir du texte glisser
hors champ.

Le tiroir **rétrécit l'image**, il ne la recouvre pas : c'est une décision
transverse déjà prise, on ne la rouvre pas. Conséquence : la largeur reste une
animation de layout et la flèche droite la suit. Le reclamp du zoom après
ouverture ne doit donc pas dépendre uniquement d'un `transitionend` : si la
transition est interrompue, ou supprimée par la réduction de mouvement, l'état
final est tout de même corrigé. Un panneau ouvert ne doit jamais laisser l'image
déborder de la scène.

## L'interface qui s'endort

La règle existante est conservée : **l'interface s'efface lentement, elle revient
vite.** Disparition en 700 ms `leave` après le délai d'inactivité ; retour en
200 ms `settle` au moindre mouvement, touche, zoom, glissement ou survol.

Survoler une commande suspend l'effacement. Le pointeur peut rester immobile sur
une flèche ou un bouton sans que l'interface s'évanouisse sous lui. Quitter la
commande relance le minuteur. La règle vaut aussi pour **toute la bande de bord**,
pas seulement le disque : l'aperçu est une surface d'interface, il ne doit pas
s'effacer pendant qu'on le lit. Un pointeur immobile dans les 96 px suspend la
veille.

## `prefers-reduced-motion`

On ne supprime pas des gestes au hasard : on supprime le mouvement, pas l'état.

- Les quatre jetons de durée passent à **0 ms**.
- Aucune échelle, aucun déplacement, aucune animation de largeur, aucun
  battement du favori.
- Les changements d'état (survol, ouverture, fermeture, apparition de l'aperçu)
  restent, instantanés.
- Le délai d'inactivité est conservé : l'interface disparaît d'un coup après
  700 ms, elle ne s'éteint pas lentement.
- La transition d'œuvre devient un passage immédiat, sans fondu de repli animé.
- Le réglage est appliqué à la fois par le CSS et par le JavaScript qui pilote
  l'œuvre. Il est lu de façon réactive : activer ou désactiver « Réduire les
  animations » pendant que l'application tourne prend effet sans redémarrage.
- Le panneau s'ouvre et se ferme instantanément ; le reclamp du zoom s'exécute
  quand même, sans attendre un `transitionend` qui ne viendra pas.

## L'exception du diaporama

Le diaporama (F9) est hors de cette grammaire pour un seul geste : le passage
d'une œuvre à l'autre est un fondu enchaîné de 1,5 s, qu'il soit automatique ou
demandé par une flèche. Ce n'est pas un geste d'interface, c'est le temps de la
contemplation ; il est l'unique exception assumée aux quatre durées ci-dessus.
Les autres gestes de la visionneuse sont suspendus pendant le diaporama, et
`Échap` en sort avec le geste de sortie de 280 ms.

## Critère de constat

Le tour manuel qui dit « c'est cohérent et fluide » sans juger au goût :

1. **Grille puis timeline.** Survoler une vignette : le voile, la légende et le
   cœur arrivent ensemble, sans à-coup ; quitter : ils repartent plus vite.
   Même tempo dans la timeline.
2. **Plein écran.** Ouvrir une œuvre : elle se pose en 280 ms, sans rebond.
   `Échap` : elle retourne à sa vignette dans le même geste.
3. **Feuilletage.** Cliquer la flèche droite : la suivante entre par la droite
   d'un court glissement et se pose ; la gauche fait l'inverse. Même geste au
   clavier, au balayage et par l'aperçu. Enchaîner cinq pressions : rien ne
   s'empile, la scène ne se vide jamais. À la dernière, la flèche droite ne fait
   rien. Zoomé : passage immédiat. Réduire le mouvement : instantané.
4. **Bords.** Survoler le bord droit : le disque se dissout, la vignette de la
   suivante se pose vers l'intérieur, sans saut ni flottement. Quitter : elle se
   retire vivement. Cliquer : on navigue.
5. **Panneau.** `I` : le tiroir et son contenu sont un seul geste, la flèche
   droite suit le bord. `I` ou `Échap` : le contenu part, le tiroir se referme.
6. **Veille.** Ne plus bouger : les commandes s'éteignent lentement. Bouger : elles
   reviennent vite. Rester sur une commande : elles ne s'éteignent pas.
7. **Réduction du mouvement.** Activer « Réduire les animations » dans macOS et
   refaire les six gestes : tout arrive instantanément, rien ne glisse, rien ne
   bat, et l'application reste entièrement utilisable.

Si un geste dure autre chose que 120, 200, 280 ou 700 ms, ou si une courbe n'est
ni `settle` ni `leave`, la grammaire est rompue.
