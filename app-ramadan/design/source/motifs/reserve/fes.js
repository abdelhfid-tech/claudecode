// Fès : octogone et quatre coins, le pavage octogone-carré du zellige marocain.
// Dans la mosaïque, les coins de quatre carreaux voisins forment un petit carré posé sur la pointe.
const { corners } = require('../geom');

const K = 0.36; // coupe du coin, en fraction du côté

module.exports = {
  key: 'fes',
  nom: 'Fès',
  origine: "Octogones et petits carrés, un pavage classique du zellige, encore taillé à la main à Fès.",
  ordre: 2,
  pieces() {
    const tl = [[0, 0], [K, 0], [0, K]];
    const oct = [[K, 0], [1 - K, 0], [1, K], [1, 1 - K], [1 - K, 1], [K, 1], [0, 1 - K], [0, K]];
    return corners(tl).concat([oct]);
  },
};
