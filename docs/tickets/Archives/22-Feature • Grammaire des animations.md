---
status: Livrée
top_prio: false
depends_on:
  - "[[16-Feature • Entrer et sortir de l'œuvre]]"
epic:
---

# 22-Feature • Grammaire des animations

**Valeur.** Sentir que toute l'interface bouge d'une seule main : chaque
apparition, chaque effacement et chaque déplacement obéit au même petit
vocabulaire, sans à-coup ni effet, pour que le regard reste sur l'œuvre et
jamais sur le mécanisme.

La référence est [[docs/grammaire-animations.md|la grammaire des animations]].
Elle fixe trois durées de geste (120, 200, 280 ms), une veille à 700 ms et deux
courbes (`settle`, `leave`). Ce ticket applique cette grammaire au reste de
l'application et remplace les durées dispersées héritées des tickets précédents.
L'aperçu de la voisine n'est pas ici : il appartient à F14 S2, rouverte pour le
lot 1.

Hors périmètre : nouvelle dépendance, bibliothèque d'animation, rebond, ombre,
mouvement décoratif, rotation. Le tiroir qui rétrécit l'image reste : on ne le
remplace pas par un panneau en surimpression. Le diaporama (F9) héritera de la
grammaire quand il sera ouvert.

## S1 — Un survol répond avec la même douceur partout

**En tant qu'**amateur, **quand** je parcours la grille, la timeline ou la barre
du haut, **je veux** que chaque survol arrive et reparte au même rythme, **afin
de** ne jamais sentir deux applications différentes sous la main.

**Particularités.**
- Le voile et la légende d'une vignette arrivent en 200 ms `settle` et repartent
  en 120 ms `leave`. Même valeurs en grille et en timeline.
- Le cœur, les boutons de barre du haut et les commandes courantes répondent en
  120 ms `settle`, dans les deux sens.
- Aucune vignette ne se déplace, ne grandit ni ne s'ombre au survol : seule
  l'opacité et la couleur changent.
- Les durées sont des jetons partagés, jamais des valeurs recopiées par
  composant.
- `prefers-reduced-motion` : états instantanés, aucun fondu (voir S3).

**Critère observable.** Je survole une vignette de la grille, puis une vignette
de la timeline, puis un bouton de la barre du haut : les trois répondent avec la
même famille de gestes, sans à-coup. Je quitte : tout repart plus vite qu'il
n'est venu.

**Dépend de.** [[16-Feature • Entrer et sortir de l'œuvre]].

## S2 — Le panneau et la visionneuse respirent au même rythme

**En tant qu'**amateur, **quand** j'ouvre le panneau, j'entre ou je sors d'une
œuvre, ou je laisse l'interface s'endormir, **je veux** retrouver les mêmes
durées et les mêmes courbes, **afin de** que la contemplation garde un tempo
unique.

**Particularités.**
- Largeur du panneau et décalage de la flèche droite : 280 ms `settle`, dans les
  deux sens, exactement le même tempo pour que la flèche reste collée à l'image.
- Le tiroir rétrécit la scène, il ne la recouvre pas. La largeur reste donc une
  animation de layout. Le reclamp du zoom après ouverture ne dépend pas
  uniquement d'un `transitionend` : si la transition est interrompue, ou
  supprimée par la réduction de mouvement, l'état final est corrigé quand même.
- Contenu du panneau : 200 ms `settle` à l'ouverture, **sans délai** ; 120 ms
  `leave` à la fermeture. Le contenu part avant le tiroir.
- Transition d'œuvre : 280 ms `settle` à l'entrée comme à la sortie, sans rebond.
  Le fondu de repli dure 200 ms.
- Passage de la vignette à la pleine résolution : fondu de 120 ms `settle` sur
  l'image pleine, sans déplacement ni échelle, la vignette restant dessous. Pas
  de fondu croisé large.
- Commandes et repère de période : retour en 200 ms `settle`, effacement à
  l'inactivité en 700 ms `leave`. Le survol d'une commande suspend l'effacement ;
  le quitter relance le minuteur.
- Battement du favori : 560 ms (2 × 280), montée `settle`, retombée `leave`,
  opacité seule, sans échelle.
- Le code JavaScript qui anime l'œuvre lit les mêmes jetons que le CSS ; aucune
  durée magique ne subsiste dans un composant.
- `prefers-reduced-motion` : panneau instantané, œuvre instantanée, aucun
  battement (voir S3).

**Critère observable.** J'ouvre et ferme le panneau : le tiroir, son contenu et
la flèche forment un seul geste ; l'image ne déborde jamais. J'entre et sors
d'une œuvre : même durée, même courbe. L'image pleine arrive sans à-coup de
netteté. Je laisse l'interface s'endormir : elle s'éteint lentement ; je bouge :
elle revient vite. Sur une commande, elle ne s'éteint pas.

**Dépend de.** [[16-Feature • Entrer et sortir de l'œuvre]].

## S3 — Le mouvement s'efface pour qui le demande

**En tant qu'**amateur sensible au mouvement, **quand** j'ai activé « Réduire les
animations » dans mon système, **je veux** que l'application cesse de glisser,
de grandir et de battre, **afin de** contempler sans inconfort, sans perdre
aucune fonction.

**Particularités.**
- Les quatre durées passent à 0 ms : aucun fondu, aucun déplacement, aucune
  animation de largeur, aucun battement.
- Aucune échelle, aucun transform animé. Les états changent instantanément.
- Le délai d'inactivité est conservé : l'interface disparaît d'un coup après
  700 ms, elle ne s'éteint pas lentement.
- La transition d'œuvre devient un passage immédiat ; le fondu de repli n'est pas
  animé.
- Le réglage est appliqué par le CSS et par le JavaScript qui pilote l'œuvre. Il
  est lu de façon réactive : l'activer ou le désactiver pendant que
  l'application tourne prend effet sans redémarrage.
- Le panneau s'ouvre et se ferme instantanément ; le reclamp du zoom s'exécute
  quand même, sans attendre un `transitionend` qui ne viendra pas.
- L'aperçu de la voisine (F14 S2) suit la même règle : apparition instantanée,
  sans échelle.

**Critère observable.** J'active « Réduire les animations » dans macOS, sans
quitter l'application, et je refais le tour : rien ne glisse, rien ne grandit,
rien ne bat ; le panneau, l'aperçu, la navigation et le favori fonctionnent
toujours, et l'image reste dans la scène quand j'ouvre le panneau.

**Dépend de.** [[16-Feature • Entrer et sortir de l'œuvre]] ; S1 et S2 pour le tour complet.

## Synthèse de session

- **État (2026-12-09).** F20 livré sur `main` (`fbe65ef`) ; implémentation en quatre commits (`f9ba865`, `1778c65`, `b21fa6f`, `bfaaba3`) plus le test `bee42e3`, docs `38ad383`. 291 tests verts, `tsc` et build OK ; constat utilisateur « parfait ».
- **Tranché.** La doctrine de `docs/grammaire-animations.md` fait foi : 120/200/280 ms, veille 700 ms, `settle`/`leave`, réduction de mouvement réactive à zéro.
- **Tranché.** `motion.ts` porte les durées, courbes et la lecture réactive ; `global.css` les duplique en jetons verrouillés par un test de parité.
- **Tranché.** Survols grille/timeline/barre à 120/200 ; panneau 280 et contenu 200/120 sans délai ; commandes 200/700 ; transition d'œuvre 280/280 et fondu 200 ; battement 560 en opacité seule.
- **Tranché.** Le reclamp du zoom est planifié après la largeur (`motionDuration(DUR_MOVE_MS)`) et ne dépend plus seul du `transitionend` ; `prefers-reduced-motion` annule durées, battement et échelle.
- **Ouvert.** La revue de code reste groupée avec F14 et F17 avant la fusion sur `main` ; aucune correction d'implémentation identifiée à ce jour.
- **Écart.** F14 et F17 restent `À vérifier` ; F21 « Naviguer d'un balayage horizontal » est `En cours`, débloquée par la clôture de F20.
- **Écart (2026-12-09).** Le passage d'une œuvre à l'autre, demandé pour F21, est cadré dans [[25-Feature • Feuilleter d'une œuvre à l'autre]] : la grammaire gagne une ligne et une section, F20 n'est pas rouvert.
- **Ensuite.** Aucune ; F22 a repris la grammaire pour le feuilletage.
