// Les comparaisons de texte sont partagées avec le processus principal, qui
// édite le vocabulaire d'un champ : l'implémentation vit dans `src/shared`.
export { compareText, normalizeText } from '../../../shared/text'
