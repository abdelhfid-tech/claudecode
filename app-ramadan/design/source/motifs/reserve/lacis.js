// Tolède : octogones et étoiles à quatre pointes, deux figures du décor géométrique d'al-Andalus.
// Le nom est un hommage, pas une provenance : ce réseau précis n'est pas documenté sur un monument
// de Tolède, dont les plafonds à décor géométrique reposent surtout sur l'étoile à huit pointes
// (Nuere, Franco et Fernández Cabo, Informes de la Construcción, 2019). L'étoile à quatre pointes
// à 45° est attestée à la grande mosquée de Cordoue et à l'Alhambra (Bourgoin, pl. 42).
// (La clé « lacis » est un identifiant interne, gardé pour ne pas casser le registre.)
//
// Géométrie : quatre cerfs-volants de coin (sommet du carreau, milieux des deux côtés, et un sommet
// intérieur en (T, T) sur la diagonale) et, au centre, l'étoile à quatre pointes qui reste.
// T = √2/4 place ce sommet intérieur sur l'octogone régulier de rayon 1/2 centré au coin du carreau :
// dans la mosaïque, les coins de quatre carreaux voisins forment cet octogone, et les octogones
// voisins se touchent pointe à pointe au milieu de chaque côté, autour des étoiles.
// Tous les bords suivent la trame à huit directions (multiples de 22,5°) : pointes de l'étoile à
// 45°, angles des coins à 90°, 67,5°, 67,5° et 135°. Rien d'effilé que le joint mange.
// Ne pas déformer T : en dessous, l'octogone s'aplatit vers un « + » ; au-dessus, il se pince en
// « × » et l'étoile devient une étincelle fine. Ne pas mettre d'étoile à huit au centre : sur cette
// grille, ses coins en L formeraient une croix à chaque sommet de la mosaïque.
//
// Joint 1,3 : un peu plus large que le joint ordinaire, pour que le contour des octogones se lise
// comme un réseau de bandes, sans détacher l'étoile de ses coins ni manger la couleur aux petites
// tailles (30 % de joint à 24 px et 22 % dès 46 px, contre 44 % et 32 % avec un joint double).
const { corners } = require('../geom');

const T = Math.SQRT2 / 4; // environ 0,354 : sommet intérieur du coin, sur la diagonale

module.exports = {
  key: 'lacis',
  nom: 'Tolède',
  origine: "Octogones et étoiles à quatre pointes, figures du décor géométrique d'al-Andalus, en hommage à Tolède.",
  ordre: 6,
  joint: 1.3,
  pieces() {
    // coin haut-gauche : sommet du carreau, milieu du bord haut, sommet intérieur, milieu du bord gauche
    const tl = [[0, 0], [0.5, 0], [T, T], [0, 0.5]];
    // étoile : pointes aux milieux des côtés, creux sur les diagonales (sens horaire depuis le haut)
    const star = [[0.5, 0], [1 - T, T], [1, 0.5], [1 - T, 1 - T], [0.5, 1], [T, 1 - T], [0, 0.5], [T, T]];
    return corners(tl).concat([star]);
  },
};
