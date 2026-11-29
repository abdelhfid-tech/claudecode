/* Short 17 — « Combien ça a fait de vues ? » : une bande-annonce de tout le jeu (le décideur, 29 novembre : « Génère moi une
   vidéo promotionnelle avec higgsfield » ; ses choix : un short vertical de 30 s, les crédits gratuits de Higgsfield, une
   ville de verre au crépuscule, le jeu en entier).
   L'ouverture est un plan d'ambiance généré par IA (promo/shorts/plans-ia/verre.mp4, hors du dépôt : Higgsfield, Kling 4.0
   Flash, le 29 novembre ; des façades de verre, puis le ciel du crépuscule qui s'ouvre au-dessus de deux tours — ni personne,
   ni animal, ni lettre, ni lieu saint, relu image par image : D171, D243 ; on en prend la seconde moitié, à partir de 2,4 s).
   Il se dissout dans la Cité-Miroir du jeu, au même crépuscule.
   Puis, tout tiré du jeu : le vieil homme et sa réplique (dite par le jeu), les quartiers de la Cité, la Chaîne, trois
   sagas en marche, un combat, le carton final. L'accroche est la question que le jeu fait dire au vieil homme (D233) ; la
   légende « Les quartiers de la Cité » est le nom que le jeu leur donne ; les autres légendes sont celles des films livrés
   (01, 02, 09) : aucune phrase nouvelle. Le tout est une proposition, à valider par le décideur.
   Au combat, les rangées du groupe restent hors champ (D172). Le son : des percussions seules (D176).
   30 secondes avec le plan du soutien (25,1 s de film, puis 4,8 s). */
const T = 0.3;                                                       // un demi-temps à 100 à la noire : neuf images
const pas = (m, n) => m.repeat(Math.ceil(n / m.length)).slice(0, n);  // un motif, tenu pendant n pas (un pas : un quart de temps)
const PASSE = 0.45;                                                  // un passage d'un lieu à l'autre, en secondes
const Z = 1.5;                                                       // l'image d'un lieu, agrandie comme sur un téléphone
const LE = { 'Véracité': 'la', 'Justice': 'la', 'Courage': 'le', 'Miséricorde': 'la', 'Savoir': 'le' };
// trois sagas en marche — [récit, chapitre, point de passage, touche tenue pour marcher] (les points du short 02)
const SAGAS = [
  ['abubakr', 0, { obj: 1 }, 'ArrowUp'],
  ['khalid', 0, { obj: 4 }, 'ArrowRight'],
  ['uthman', 1, { obj: 2, carte: 'navire', opts: {} }, 'ArrowLeft']
];
module.exports = {
  titre: '« Combien ça a fait de vues ? »', bpm: 100, graine: 2084,
  // percussions seules, une section par plan — D dum, T tek, t tek léger, r cymbalettes, b grand tambour
  rythme: [
    { a: 'b.T.T...b...T.T.' },                                                               // 1 · l'accroche, sur la ville de verre (8 T)
    { a: 'b.......t.......D...t...T.T.' },                                                   // 2 · 2084, le vieil homme (14 T)
    { a: 'b.....t.D...t...', b: '....r.......r...' },                                        // 3 · les quartiers (8 T)
    { a: 'b.T...T.D...T...', b: pas('r...', 16) },                                           // 4 · la Chaîne (8 T)
    { a: 'b' + pas('.T...T.D...T...D', 15), b: pas('r...r...r...r...', 16) },                // 5 · Abû Bakr (8 T)
    { a: 'b' + pas('.T...T.D...T.T.D', 15), b: pas('r.r.', 16) },                            // 6 · Khâlid (8 T)
    { a: 'b' + pas('.T.t.T.D.t.T.T.D', 15), b: pas('r.', 16) },                              // 7 · 'Uthmân (8 T)
    { a: pas('D.TtD.T.D.TtT.T.', 20), b: pas('r.r.', 20) },                                  // 8 · le combat (10 T)
    { a: 'b.......D' + '.'.repeat(15), b: 'r' + '.'.repeat(23) }                              // 9 · le carton final (12 T)
  ],
  async film(s) {
    // la fin d'un plan : il est filmé jusqu'au passage, puis la lueur monte (et l'image plonge, dans un lieu)
    const jusquauPassage = async (sec, z) => { await s.tourner(sec - PASSE); await s.passage(PASSE, z === undefined ? 2.6 : z); };

    /* 1 — l'accroche, sur le plan d'ambiance (une ville de verre au crépuscule) ; dessous, la Cité-Miroir du jeu est déjà
       en place, au même crépuscule, et le plan s'y dissout */
    await s.chapitre('idris', 0, { lieu: ['ruelle', -4, 1], obj: 1 });
    await s.cadre('carre'); await s.propre({ cible: false }); await s.zoom(Z);
    const ia = await s.plan('verre', 8 * T, { fondu: 0.4, de: 2.4 });
    // l'accroche entière dès l'image 1 : sur le plan d'ambiance ; sans lui, au milieu d'un passage, sur la ruelle de 2084
    await s.ouverture('Combien ça a fait<br>de vues ?', ia ? { lueur: 0, duree: 8 * T - 0.1, legende: { y: 214, taille: 36 } } : { z: Z, duree: 8 * T - 0.1, legende: { y: 150, taille: 36 } });
    await s.tourner(8 * T);

    /* 2 — 2084 : le vieil homme le dit, dans une ruelle de la Cité-Miroir (la réplique est celle du jeu, dite par le jeu) */
    s.marque('2084');
    await s.legende('2084 · la Cité-Miroir', { zone: 'sur', style: 'titre', duree: 2, dans: 0.05 });
    // la réplique s'écrit, puis un toucher l'écrit d'un coup (comme au doigt : « un toucher écrit la page ») — la question
    // entière est lisible avant le passage
    await s.toucherPnj('vieux'); await s.zoom(1.9, 4);
    await s.tourner(0.9); await s.touche('Enter');
    await jusquauPassage(14 * T - 0.9);

    /* 3 — les quartiers de la Cité : le parc, la grande roue, les manèges ; Idris y passe */
    s.marque('quartiers');
    await s.chapitre('idris', 0, { carte: 'quartiers', lieu: ['parc', 4, -1], obj: 2 }); await s.cadre('carre'); await s.propre({ cible: false });
    await s.arrivee(Z, 0.5);
    await s.legende('Les quartiers de la Cité', { style: 'titre', duree: 8 * T - PASSE - 0.1, dans: 0.15 });
    await s.tenir('ArrowLeft'); await jusquauPassage(8 * T, 0); await s.lacher('ArrowLeft');

    /* 4 — la Chaîne : ses maillons défilent — tous ouverts, comme dans le jeu une fois le prologue joué (D240) ; l'interrupteur
       de test du jeu (I.debug.all), posé dans cette page du film seulement, comme dans les shorts 02 et 09 */
    s.marque('chaine');
    await s.neuf(); await s.cadre('ecran'); await s.ev(() => { window.ISNAD.debug.all = true; window.ISNAD.ui.showChain(); }); await s.avancer(700); await s.ev(() => { document.querySelector('#chain').scrollTop = 250; });
    await s.arrivee(0, 0.4);
    await s.defiler('#chain', 1120, 8 * T);
    await jusquauPassage(8 * T, 0);

    /* 5 à 7 — trois sagas, trois Compagnons en marche ; les noms, les Lumières et les années sont lus dans les données du jeu */
    for (const [recit, ci, cp, touche] of SAGAS) {
      s.marque(recit);
      await s.chapitre(recit, ci, cp); await s.cadre('carre'); await s.propre({ cible: false }); await s.zoom(Z);
      await s.arrivee(Z, 0.5);
      const r = await s.recit(recit);
      await s.legende(r.nom, { style: 'titre', duree: 8 * T - PASSE - 0.1, dans: 0.1 });
      await s.legende((LE[r.lumiere] || 'la') + ' ' + r.lumiere + ' · ' + r.annees.split(' · ').pop(), { marge: 58, duree: 8 * T - PASSE - 0.25, dans: 0.25 });
      await s.tenir(touche); await jusquauPassage(8 * T); await s.lacher(touche);
    }

    /* 8 — le combat, au tour par tour (le combat du short 09) : les rangées du groupe hors champ (D172) */
    s.marque('combat');
    await s.chapitre('khalid', 2, { obj: 0 }); await s.cadre('carre'); await s.propre({ cible: false });
    await s.combat(['echo', 'echo'], { fond: 'romaine', attente: 500 });
    await s.arrivee(0, 0.5);
    await s.legende('On n’y combat jamais<br>des personnes.', { y: 286, style: 'titre', taille: 21, duree: 10 * T - PASSE - 0.2, dans: 0.25 });
    await s.tourParTour(10 * T);   // (pas de lueur ici : le carton s'ouvre sur son propre noir)

    /* 9 — le carton final : l'écran-titre, la devise, l'adresse, la réserve (v2/tools/promotion.js) */
    s.marque('carton');
    await s.carton(12 * T - 0.45);   // (30 secondes en tout, plan du soutien compris)
  }
};
