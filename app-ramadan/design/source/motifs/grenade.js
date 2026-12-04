// Grenade : l'étoile à huit branches de deux carrés des alicatados nasrides, posée dans un carré.
// Centre : l'étoile {8/2} régulière, deux carrés égaux de côté 0,6 (pointes droites, à 90°) :
// le carré droit va de 0,2 à 0,8, le second est le même carré tourné de 45°. Ses pointes d'axe
// s'arrêtent à 0,076 du bord, si bien que les étoiles voisines ne se touchent pas.
// Coins : ce qui reste du carreau, une équerre en L dont les deux bras longent les bords sur 0,2 de
// large ; la pointe diagonale de l'étoile se loge dans son angle intérieur, et chaque bras finit
// au milieu du côté par un bout franc, pas par une pointe que le joint mangerait.
// Dans la mosaïque, les équerres de coins voisins forment un réseau continu de cadres autour des
// étoiles : chaque jour se lit comme une étoile dans son cadre, sans figure isolée entre carreaux.
const { corners, rotQ } = require('./geom');

const S = 0.3; // demi-côté des deux carrés de l'étoile
const R = S * Math.SQRT2; // rayon des pointes, environ 0,424
const A = 0.5 - S; // largeur des bras de l'équerre, 0,2 ; pointe diagonale en (A, A)
const E = 0.5 - R; // pointe d'axe en (0,5 ; E), à environ 0,076 du bord
const N = 0.5 - R + S; // creux entre pointe d'axe et pointe diagonale, en (N, A)

module.exports = {
  key: 'grenade',
  nom: 'Grenade',
  origine: "Étoile à huit pointes, d'après les mosaïques de céramique nasrides de l'Alhambra, au XIVe siècle.",
  ordre: 1,
  pieces() {
    // coin haut-gauche : angle du carreau, bord haut jusqu'au milieu, bout franc, flanc de la pointe N,
    // creux, pointe NO (angle intérieur de l'équerre), creux, flanc de la pointe O, bout franc, bord gauche
    const tl = [[0, 0], [0.5, 0], [0.5, E], [N, A], [A, A], [A, N], [E, 0.5], [0, 0.5]];
    // étoile : le quart de contour de la pointe O à la pointe N, répété par quarts de tour
    const q = [[E, 0.5], [A, N], [A, A], [N, A], [0.5, E]];
    let star = [];
    for (let k = 0; k < 4; k++) star = star.concat((k ? rotQ(q, k) : q).slice(0, -1));
    return corners(tl).concat([star]);
  },
};
