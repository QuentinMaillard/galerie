---
type:
order:
depends_on:
epic:
spec:
branch:
status: À affiner
---
Chaque onglet (timeline, moodboard, galerie, réseau, etc) sont des onglets présents par défaut (désactivables en tant que modules dans les réglages)
Chaque onglet a la possibilité de créer des vues spéciales (comme feature de notion avec une database qui peut avoir plusieurs vues et des filtres/tri sauvegardés pour cette vue)
Les vues sont accessibles via un petit menu qui liste vues sauvegardées existantes
Créer une vue se fait au niveau de la barre de filtre/tri : on a un petit bouton sauvegarder qui prompt une demande de nom et à la validation save la vue ça s'ajoute à la liste
Chaque vue sauvegardée est comme dans obsidian un fichier json avec les paramètres (voir si on peut réutiliser le format open source d'obsidian pour ça)
Possibilité de créer autant de vue que l'on veut pour chaque module/onglet
Pour chaque onglet, on peut revenir à la vue "neutre" de base, qui est comme une sandbox. Les paramètres ne sont pas persistants dans cette sandbox, ils se reset à la fermeture de l'application.


- onglet galerie inamovible
- onglet timeline
	- choix de vues avec choix classiques de tri + choix de périodicité
- onglet moodboard
	- une vue = un moodboard
	- un moodboard = un canva sur lequel sont listés des oeuvres en fonction de paramètres