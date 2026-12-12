// Cordoue : l'arc outrepassé (en fer à cheval) dans son alfiz, la forme des portes de la grande
// mosquée de Cordoue (Bab al-Wuzara en 855, puis les portes d'al-Hakam II et d'al-Mansur au Xe
// siècle). Le carré du carreau tient lieu d'alfiz ; le centre est l'ouverture de l'arc, la nuit
// vue sous l'arc.
// L'intrados est un cercle prolongé sous son diamètre jusqu'au demi-rayon : c'est le retour de
// l'arc califal (l'arc wisigoth et les premières arcades de la salle s'arrêtent au tiers du rayon).
// À la naissance, l'arc repose sur deux impostes qui avancent un peu dans l'ouverture ; sous elles,
// les jambages sont légèrement en retrait, si bien que le corps de l'ouverture est presque aussi
// large que l'arc. Cette encoche d'imposte casse le profil lisse du fer à cheval sur jambages
// droits, qui se lisait comme une tranche de pain, et rend le pincement de l'arc lisible dès 46 px.
// Le joint entre écoinçon et piédroit part du point le plus large de l'intrados et descend un peu
// vers le bord du carreau. Au-dessus, les deux écoinçons (haut-gauche et haut-droit), réunis par
// un bandeau au-dessus de la clé ; au-dessous, les deux piédroits, qui reçoivent le retour du fer
// à cheval et l'imposte. En mosaïque, deux écoinçons voisins forment un coin qui descend entre deux
// arcs, et deux piédroits voisins un appui en V qui le reçoit : chaque rangée se lit comme une
// arcade. Le carreau n'a qu'une symétrie gauche-droite ; aucun de ses angles ne fait moins de 78
// degrés.
const g = require('../geom');

const T = 0.14; // bandeau au-dessus de la clé
const R = 0.26; // rayon de l'intrados
const K = 0.5; // retour : la naissance de l'arc est à K·R sous la ligne des centres (arc califal)
const IMP_E = 0.03; // saillie de l'imposte dans l'ouverture
const IMP_H = 0.045; // hauteur de l'imposte
const RETRAIT = 0.02; // retrait du jambage sous l'imposte
const PENTE = 0.05; // descente du joint écoinçon / piédroit, du point le plus large au bord

module.exports = {
  key: 'cordoue',
  nom: 'Cordoue',
  origine: 'Arc outrepassé califal dans son alfiz, comme aux portes de la grande mosquée de Cordoue, au Xe siècle.',
  ordre: 3,
  // Proposition pour lib.js, qui ne lit pas encore ce champ : pas de reflet de glaçure sur le centre,
  // dont la copie réduite dessinerait un second arc, comme une serrure, dans l'arc.
  reflet: [true, true, true, true, false],
  pieces() {
    const cx = 0.5, cy = T + R;
    const a = Math.asin(K);
    const w = R * Math.cos(a); // demi-largeur de l'arc à la naissance
    const xs = cx - w, ys = cy + K * R; // naissance gauche
    const xj = xs - RETRAIT; // jambage gauche, sous l'imposte
    // intrados, moitié gauche : de la naissance au point le plus large (retour), puis jusqu'à la clé
    const retour = g.arc(cx, cy, R, Math.PI - a, Math.PI, 10);
    const quart = g.arc(cx, cy, R, Math.PI, 1.5 * Math.PI, 24);
    // jambage gauche, de la naissance vers le bas : imposte saillante, puis retrait
    const jambage = [[xs, ys], [xs + IMP_E, ys], [xs + IMP_E, ys + IMP_H], [xj, ys + IMP_H], [xj, 1]];
    const large = [cx - R, cy]; // point le plus large de l'intrados
    const bord = [0, cy + PENTE]; // arrivée du joint sur le bord gauche
    const tl = [[0, 0], [0.5, 0], ...quart.slice().reverse(), bord];
    const bl = [bord, large, ...retour.slice().reverse().slice(1), ...jambage.slice(1), [0, 1]];
    const gauche = [...jambage.slice().reverse(), ...retour.slice(1), ...quart.slice(1)];
    const miroir = (pts) => pts.map(([x, y]) => [1 - x, y]).reverse();
    const centre = gauche.concat(miroir(gauche).slice(1));
    return [tl, miroir(tl), miroir(bl), bl, centre];
  },
};
