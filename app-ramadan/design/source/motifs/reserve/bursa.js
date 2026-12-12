// Bursa : le treillis ogival des soieries ottomanes tissées à Bursa aux XVIe et XVIIe siècles
// (velours çatma, lampas kemha). Sur ces soieries, des couronnes nouent le treillis et des fleurs
// emplissent les ogives ; ici on ne garde que le treillis nu (couronnes et fleurs disparaîtraient
// dans le joint à 24 px). Le schéma ogival n'est pas propre à Bursa (soieries mameloukes et chinoises,
// velours italiens), d'où le « comme sur » de l'origine.
// Ligne de contexte proposée pour l'écran de choix du motif :
//   « Sur ces soieries, des couronnes nouent le treillis et des fleurs emplissent les ogives. »
//
// Géométrie. Le centre est un médaillon ogival debout. Chacun de ses quatre flancs est une doucine
// (courbe en S) qui va du milieu d'un bord au milieu du bord voisin, par exemple de (0.5,0) à (0,0.5).
// La doucine est une courbe « à sinus » : l'angle de sa tangente avec la verticale oscille comme un
// cosinus le long de la courbe, de A aux deux bouts à 90° - A au milieu (point d'inflexion).
// Sa courbure est nulle aux deux bouts : elle y est presque droite, ce qui permet d'y poser des
// sommets assez loin des pointes sans trahir la courbe (voir plus bas, le joint).
// Elle est symétrique par rapport à son milieu : chaque coin vaut 1/8 du carreau, le médaillon 1/2.
// Les coins s'obtiennent par miroirs (et non par quarts de tour) : tous les médaillons restent debout,
// la mosaïque n'a ni sens de rotation ni moulinet.
// Avec A = 30° : pointes du médaillon 60°, épaules 120°, pointe d'un coin au milieu d'un côté 30°.
// Cette courbe reprend à 0,3 px près (à 136 px) la doucine de Bézier de la version précédente
// (tangentes à 28°, poignées 0,33).
//
// Bornes vérifiées (ne pas en sortir) : A entre 30° et 32°, ce qui couvre les doucines de Bézier
// jugées justes en revue (tangentes de 27° à 30°, poignées de 0,30 à 0,35). En dessous (essai à 28°),
// les pointes se pincent, le médaillon devient un bulbe et sa moitié haute évoque une coupole ;
// les queues des coins s'amincissent sous le joint. Au-dessus, les épaules deviennent des pointes et
// l'ogive se perd en losange. Garder les deux bouts identiques (pas de pointes à 28° et d'arrivée à 34°) : le médaillon
// du jour et le médaillon formé par quatre coins voisins doivent rester de même forme, sinon le
// treillis n'est plus un treillis. Pas de fleuron ni de bouton aux pointes.
//
// Le joint. Le rendu rentre chaque pièce d'un demi-joint, sommet par sommet. Près d'une pointe aiguë,
// un sommet trop proche de la pointe fait replier le contour, et la pointe repart en aiguille dans le
// joint (c'était le défaut de la version précédente, échantillonnée en 20 pas réguliers). On place donc
// le premier sommet à DA du milieu du bord haut (pointe du médaillon, 60°) et le dernier à DB du milieu
// du côté (queue du coin, 30°), puis des pas réguliers entre les deux. Vérifié de 18 à 200 px, joint x1
// et x1.1 : aucun contour replié, aucune pièce hors du carreau ; écart à la courbe < 0,2 px à 150 px.
//
// Dans la mosaïque. En contours (jours à venir, fond Nuit), les quatre coins de quatre carreaux voisins
// forment une ogive de même forme, décalée d'un demi-carreau : le treillis des soieries apparaît en entier
// dans la grille vide. En couleurs, chaque jour se lit comme un médaillon ogival, et le mois en rangs de
// médaillons ; l'ogive secondaire, coupée en quatre couleurs, s'efface.

const A = (30 * Math.PI) / 180; // angle de la tangente aux deux bouts, depuis la verticale
const N = 24; // pas réguliers entre le premier et le dernier sommet de chaque flanc
const DA = 0.07; // premier sommet : distance (le long de la courbe) au milieu du bord haut
const DB = 0.1; // dernier sommet : distance au milieu du côté (queue du coin, la pointe la plus aiguë)

// angle de la tangente à l'abscisse curviligne relative u (0 à 1) : π/4 - (π/4 - A)·cos(2πu)
const theta = (u) => Math.PI / 4 - (Math.PI / 4 - A) * Math.cos(2 * Math.PI * u);

// flanc haut-gauche, du milieu du bord haut (0.5,0) au milieu du bord gauche (0,0.5)
function flanc() {
  // longueur S : le déplacement vertical total doit valoir 0.5 (l'horizontal vaut alors 0.5 par symétrie)
  const M = 4096;
  let cy = 0;
  for (let i = 0; i < M; i++) cy += Math.cos(theta((i + 0.5) / M)) / M;
  const S = 0.5 / cy;
  // position à l'abscisse s, par la méthode de Simpson
  const pos = (s) => {
    if (s <= 0) return [0.5, 0];
    const n = 400, hstep = s / n;
    let ix = 0, iy = 0;
    for (let i = 0; i <= n; i++) {
      const w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2;
      const th = theta((i * hstep) / S);
      ix += w * Math.sin(th); iy += w * Math.cos(th);
    }
    return [0.5 - (ix * hstep) / 3, (iy * hstep) / 3];
  };
  const out = [[0.5, 0]];
  for (let i = 0; i <= N; i++) out.push(pos(DA + ((S - DA - DB) * i) / N));
  out.push([0, 0.5]);
  return out;
}

const mx = (pts) => pts.map(([x, y]) => [1 - x, y]);
const my = (pts) => pts.map(([x, y]) => [x, 1 - y]);

module.exports = {
  key: 'bursa',
  nom: 'Bursa',
  origine: "Treillis ogival, comme sur les velours et brocarts ottomans tissés à Bursa aux XVIe et XVIIe siècles.",
  ordre: 4,
  joint: 1, // même grain de joint que Fès ; un joint plus large rongeait les queues des coins
  pieces() {
    const s = flanc();
    const tl = [[0, 0]].concat(s);
    const tr = mx(tl).reverse();
    const br = mx(my(tl));
    const bl = my(tl).reverse();
    // médaillon : flanc haut-droit, bas-droit, bas-gauche, haut-gauche (sens horaire depuis la pointe haute)
    const centre = mx(s).concat(mx(my(s)).reverse().slice(1), my(s).slice(1), s.slice().reverse().slice(1, -1));
    return [tl, tr, br, bl, centre];
  },
};
