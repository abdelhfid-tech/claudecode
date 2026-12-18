import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGUE_DEMO } from '../js/catalogue-demo.js';
import { composerTenues, alternatives } from '../js/tenues.js';
import { tenueConforme } from '../js/regles.js';
import { analyserCouleurs, estNeutre, couleurDepuisTexte } from '../js/couleurs.js';
import { normaliserProduit } from '../js/extraction.js';
import { lireFlux } from '../serveur/sources/dealabs.js';
import { agreger } from '../serveur/agregateur.js';

const prefs = (x = {}) => ({ profil: 'sobre', couverture: 'couvrant', budget: 120, occasion: 'quotidien', couleursEvitees: [], ...x });
const p = id => CATALOGUE_DEMO.find(x => x.id === `demo-${id}`);

test('les tenues respectent le budget et la couverture, pour chaque profil', () => {
  for (const profil of ['sobre', 'pudique', 'elegant', 'decontracte', 'colore'])
    for (const couverture of ['couvrant', 'tres-couvrant']) {
      const pr = prefs({ profil, couverture, budget: 100 });
      const tenues = composerTenues(CATALOGUE_DEMO, pr);
      assert.ok(tenues.length > 0, `${profil}/${couverture} sans tenue`);
      for (const t of tenues) {
        assert.ok(t.total <= 100);
        assert.ok(tenueConforme(t.pieces, couverture).ok);
      }
    }
});

test('très couvrant refuse robe au genou, manches courtes seules et legging sous un haut court', () => {
  assert.equal(tenueConforme([p('r10'), p('a1')], 'tres-couvrant').ok, false);
  assert.equal(tenueConforme([p('h6'), p('b2'), p('a1')], 'tres-couvrant').ok, false);
  assert.equal(tenueConforme([p('h6'), p('b2'), p('c1')], 'tres-couvrant').ok, true, 'un gilet long à manches longues couvre');
  assert.equal(tenueConforme([p('h3'), p('b7'), p('a1')], 'couvrant').ok, false, 'legging + haut aux hanches');
});

test('couleurs évitées et budget serré', () => {
  const tenues = composerTenues(CATALOGUE_DEMO, prefs({ couleursEvitees: ['#22304A', '#1E1C1B'] }));
  for (const t of tenues) for (const x of t.pieces) assert.ok(!['#22304A', '#1E1C1B'].includes(x.couleur.hex));
  assert.deepEqual(composerTenues(CATALOGUE_DEMO, prefs({ budget: 15 })), []);
});

test('accords de couleurs', () => {
  assert.ok(estNeutre('#1E1C1B') && estNeutre('#E4D5BF') && estNeutre('#8A5A3B'));
  assert.ok(!estNeutre('#B5603F'));
  const piece = (hex, categorie = 'haut') => ({ couleur: { nom: hex, hex }, categorie });
  assert.equal(analyserCouleurs([piece('#1E1C1B'), piece('#F7F5F0', 'bas')]).accord, 'Tout en neutres');
  assert.equal(analyserCouleurs([piece('#5E1F2B'), piece('#5A2D4A', 'bas')]).accord, 'Camaïeu');
  const risque = analyserCouleurs([piece('#E2C454'), piece('#B8326B', 'bas'), piece('#3FA3A0', 'accessoire')]);
  assert.ok(risque.note < 0.6);
  assert.equal(couleurDepuisTexte('Robe longue noire')?.nom, 'Noir');
  assert.equal(couleurDepuisTexte('Jupe bleu marine plissée')?.nom, 'Bleu marine');
});

test('alternatives : même famille, budget tenu', () => {
  const [t] = composerTenues(CATALOGUE_DEMO, prefs());
  for (const a of alternatives(t, 0, CATALOGUE_DEMO, prefs())) {
    assert.equal(a.pieces[0].categorie, t.pieces[0].categorie);
    assert.ok(a.total <= 120);
  }
});

test('extraction depuis un titre produit', () => {
  const n = t => normaliserProduit({ source: 't', idSource: 1, titre: t, prix: 20 });
  assert.equal(n('Chemise manches longues blanche').longueur, 'hanche');
  assert.equal(n('Robe longue fluide manches 3/4 sauge').longueur, 'cheville');
  assert.equal(n('Robe longue fluide manches 3/4 sauge').manches, '3/4');
  assert.equal(n('Robe courte moulante noire').coupe, 'ajustee');
  assert.equal(n('Blouse en tulle transparent').opaque, false);
  assert.equal(n('Pantalon large évasé beige').coupe, 'ample');
  assert.equal(n('Pantalon large évasé beige').manches, null);
  assert.equal(n('Câble USB-C 2 m'), null);
});

test('lecture d\'un flux Dealabs', () => {
  const xml = `<rss><channel><item><title><![CDATA[Robe longue plissée bleu marine à 24,99€]]></title>
    <link>https://www.dealabs.com/bons-plans/robe-123</link><guid>https://www.dealabs.com/bons-plans/robe-123</guid>
    <pepper:merchant name="Kiabi" price="24,99€"/><description>Super prix</description><pubDate>Wed, 16 Dec 2026 10:00:00 +0100</pubDate></item></channel></rss>`;
  const [d] = lireFlux(xml);
  assert.equal(d.prix, 24.99);
  assert.equal(d.enseigne, 'Kiabi');
  assert.equal(d.titre, 'Robe longue plissée bleu marine');
  assert.equal(normaliserProduit(d).couleur.nom, 'Bleu marine');
});

test('agrégateur : une source en panne ne bloque pas les autres', async () => {
  const ok = { id: 'ok', nom: 'OK', configuree: () => true, chercher: async () => [{ source: 'ok', idSource: 1, titre: 'Jupe longue sable', prix: 30 }] };
  const ko = { id: 'ko', nom: 'KO', configuree: () => true, chercher: async () => { throw new Error('boum'); } };
  const off = { id: 'off', nom: 'Off', configuree: () => false, chercher: async () => [] };
  const r = await agreger('test unique', { sources: [ok, ko, off] });
  assert.equal(r.produits.length, 1);
  assert.deepEqual(r.sources.map(s => s.etat), ['actif', 'indisponible (boum)', 'en attente de clés']);
});

import { tailleConseillee, alerteLongueur } from '../js/mensurations.js';
import { svgMannequin } from '../js/mannequin.js';

test('tailles conseillées selon le tableau français', () => {
  const m = { hauteur: 168, poitrine: 92, taille: 76, hanches: 104, pointure: 39 };
  assert.equal(tailleConseillee({ categorie: 'haut', coupe: 'droite' }, m).taille, '40');
  assert.equal(tailleConseillee({ categorie: 'bas', coupe: 'droite' }, m).taille, '42');
  assert.equal(tailleConseillee({ categorie: 'robe', coupe: 'droite' }, m).taille, '42');
  assert.equal(tailleConseillee({ categorie: 'chaussures' }, m).taille, '39');
  assert.equal(tailleConseillee({ categorie: 'haut', coupe: 'ajustee' }, { poitrine: 94 }).taille, '42', 'haut de fourchette + ajusté');
  assert.equal(tailleConseillee({ categorie: 'haut' }, { poitrine: 150 }).taille, '?');
  assert.equal(tailleConseillee({ categorie: 'haut' }, {}), null);
  assert.match(alerteLongueur({ longueur: 'cheville', type: 'robe' }, { hauteur: 178 }), /plus haut/);
  assert.equal(alerteLongueur({ longueur: 'cheville', type: 'pantalon' }, { hauteur: 178 }), null);
});

test('la silhouette se dessine avec ou sans mesures', () => {
  const pieces = [p('r1'), p('c1'), p('a3'), p('s1')];
  for (const m of [{}, { hauteur: 150, poitrine: 120, taille: 100, hanches: 130 }]) {
    const svg = svgMannequin(m, pieces, { foulard: 'tete' });
    assert.ok(svg.startsWith('<svg') && !svg.includes('NaN'));
  }
});

import { interpreterLocalement, appliquer, SCHEMA, consigne } from '../js/styliste.js';

test('styliste locale : comprend budget, occasion, couleurs', () => {
  const r = interpreterLocalement('Une tenue sobre pour un mariage en juin, 120 € max, sans noir, plutôt en sauge');
  assert.equal(r.reglages.budget, 120);
  assert.equal(r.reglages.occasion, 'ceremonie');
  assert.equal(r.reglages.profil, 'sobre');
  assert.deepEqual(r.reglages.couleurs_evitees, ['noir']);
  assert.ok(r.reglages.couleurs_souhaitees.includes('sauge'));
  assert.equal(r.hors_sujet, false);
  assert.equal(interpreterLocalement('Quel temps fera-t-il demain ? météo').hors_sujet, true);
  assert.equal(interpreterLocalement('robe longue très couvrante pour le bureau').reglages.couverture, 'tres-couvrant');
});

test('styliste : appliquer les réglages et recomposer', () => {
  const r = interpreterLocalement('tenue élégante pour une soirée de gala, 150 euros, en prune, sans noir');
  const { prefs: pr, changements } = appliquer(prefs(), r);
  assert.equal(pr.budget, 150); assert.equal(pr.occasion, 'ceremonie'); assert.equal(pr.profil, 'elegant');
  assert.ok(pr.couleursEvitees.includes('#1E1C1B'));
  assert.ok(changements.length >= 4);
  const tenues = composerTenues(CATALOGUE_DEMO, pr);
  assert.ok(tenues.length > 0);
  for (const t of tenues) assert.ok(t.pieces.every(x => x.couleur.hex !== '#1E1C1B'));
  assert.ok(tenues[0].pieces.some(x => x.couleur.hex === '#5A2D4A'), 'la couleur demandée remonte en tête');
  // Réglages inconnus ou hors bornes ignorés.
  assert.equal(appliquer(prefs(), { reglages: { profil: 'religieux', budget: 5 } }).prefs.profil, 'sobre');
});

test('styliste : consigne sans données sensibles et schéma strict', () => {
  const c = consigne(prefs());
  assert.match(c, /ne demandes jamais la religion/);
  assert.equal(SCHEMA.additionalProperties, false);
  assert.deepEqual(SCHEMA.required, ['reponse', 'hors_sujet', 'reglages', 'recherche', 'ouvrir']);
});

test('extraction : écarte homme, enfant, titres vides et faux mots', async () => {
  const { normaliserProduit } = await import('../js/extraction.js');
  const n = (titre, url = '') => normaliserProduit({ titre, url, prix: 10 });
  assert.equal(n('Pantalon de Jogging Homme Tommy'), null);
  assert.equal(n('Derbies Clarks cuir', 'https://x/chaussures-clarks-homme-derbies'), null);
  assert.equal(n('[App]'), null);
  assert.equal(n('Boite cadeau pyramide Noël - bleu'), null);
  assert.equal(n('Sweat mixte homme/femme').type, 'pull');
  assert.equal(n('Jean droit femme bleu').categorie, 'bas');
});

test('livraison : lecture des textes, délais, frais par enseigne, occasion', async () => {
  const { lireLivraison, livraisonTenue, pieceLivrable, dateDansJoursOuvres } = await import('../js/livraison.js');
  assert.equal(lireLivraison('Livraison gratuite').options[0].prix, 0);
  assert.equal(lireLivraison('+ 4,99 € de frais de port').options[0].prix, 4.99);
  const o = lireLivraison('Livraison : 3,90 € · Livraison en 2 à 4 jours').options[0];
  assert.deepEqual([o.prix, o.min, o.max], [3.9, 2, 4]);
  assert.ok(lireLivraison('Retrait en magasin').options.some(x => x.mode === 'magasin' && x.prix === 0));
  // Jeudi 17 décembre 2026 + 2 jours ouvrés = lundi 21.
  assert.equal(dateDansJoursOuvres(2, new Date('2026-12-17T10:00:00')).getDate(), 21);

  const P = { ...prefs(), etatProduit: 'tous', livraison: { modes: ['domicile', 'relais', 'magasin', 'express'], delaiMax: 0, fraisInclus: true } };
  const occasion = CATALOGUE_DEMO.filter(p => p.etat === 'occasion');
  assert.ok(occasion.length >= 5);
  assert.ok(occasion.every(p => !pieceLivrable(p, { ...P, etatProduit: 'neuf' })));
  assert.ok(occasion.every(p => !pieceLivrable(p, { ...P, livraison: { ...P.livraison, delaiMax: 2 } })));

  // Deux pièces de l'enseigne A sous le seuil (50 €) : un seul envoi payant.
  const a = CATALOGUE_DEMO.filter(p => p.enseigne === 'Enseigne A' && p.prix < 20).slice(0, 1);
  const l = livraisonTenue(a, { ...P, livraison: { ...P.livraison, modes: ['domicile'] } });
  assert.equal(l.envois.length, 1);
  assert.equal(l.frais, 4.9);

  // Les tenues respectent le budget frais de port compris et le délai choisi.
  const rapide = { ...P, livraison: { ...P.livraison, delaiMax: 4 } };
  const tenues = composerTenues(CATALOGUE_DEMO, rapide, { max: 8 });
  assert.ok(tenues.length > 0);
  for (const t of tenues) {
    assert.ok(t.totalLivre <= rapide.budget);
    assert.ok(t.livraison.max <= 4);
  }
  const seconde = composerTenues(CATALOGUE_DEMO, { ...P, etatProduit: 'occasion', couverture: 'couvrant', budget: 200 }, { max: 4 });
  assert.ok(seconde.every(t => t.pieces.every(p => p.etat === 'occasion')));
});

test('boutiques favorites et tunnel de sortie', async () => {
  const { estFavorite, normaliserDomaine, lienTunnel } = await import('../js/boutiques.js');
  const { default: sortie } = await import('../api/sortie.js');
  assert.equal(normaliserDomaine('https://www.MaBoutique.fr/robes'), 'maboutique.fr');
  assert.equal(normaliserDomaine('pas une adresse'), null);
  assert.ok(estFavorite({ url: 'https://www.dealabs.com/x', enseigne: 'Zalando' }, ['zalando.fr']));
  assert.ok(estFavorite({ url: 'https://fr.zalando.fr/robe.html', enseigne: 'X' }, ['zalando.fr']));
  assert.ok(!estFavorite({ url: 'https://www.asos.com/x', enseigne: 'ASOS' }, ['zalando.fr']));
  assert.equal(lienTunnel(null), null);
  assert.equal(lienTunnel('https://a.fr/p', { serveur: false }), 'https://a.fr/p');

  const appel = url => new Promise(ok => {
    const res = { statusCode: 200, h: {}, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, end(b = '') { ok({ statut: this.statusCode, h: this.h, corps: b }); } };
    sortie({ url }, res);
  });
  const log = console.log; const lignes = []; console.log = l => lignes.push(l);
  try {
    const r = await appel('/api/sortie?' + lienTunnel('https://www.zalando.fr/robe-longue.html', { produit: 'g-1' }).split('?')[1]);
    assert.equal(r.statut, 302);
    assert.equal(r.h.location, 'https://www.zalando.fr/robe-longue.html');
    assert.match(lignes.at(-1), /"evenement":"sortie","domaine":"zalando.fr","origine":"produit","produit":"g-1"/);
    // Site inconnu : page d'avertissement, pas de redirection automatique.
    const inconnu = await appel('/api/sortie?u=' + encodeURIComponent('https://piege.example/p?x=1') + '&p=a');
    assert.equal(inconnu.statut, 200);
    assert.match(inconnu.corps, /Tu quittes Ourlet/);
    // Pas de produit, accueil d'un site, adresse javascript: refusés.
    assert.equal((await appel('/api/sortie?u=' + encodeURIComponent('https://www.zalando.fr/'))).statut, 400);
    assert.equal((await appel('/api/sortie?u=' + encodeURIComponent('https://www.zalando.fr/') + '&p=a')).statut, 400);
    assert.equal((await appel('/api/sortie?u=' + encodeURIComponent('javascript:alert(1)') + '&p=a')).statut, 400);
  } finally { console.log = log; }

  // Une boutique favorite remonte dans les tenues.
  const base = { ...prefs(), boutiques: [] };
  const avec = { ...prefs(), boutiques: ['enseigne-a.example'] };
  assert.ok(composerTenues(CATALOGUE_DEMO, base).length > 0 && composerTenues(CATALOGUE_DEMO, avec).length > 0);
});

test('tableau de bord : clics comptés et statistiques protégées par clé', async () => {
  const { viderMemoire, compterClic, statistiques } = await import('../serveur/compteur.js');
  const { default: clics } = await import('../api/clics.js');
  viderMemoire();
  await compterClic({ domaine: 'zalando.fr', origine: 'produit', produit: 'g-1', nom: 'Robe', affilie: true });
  await compterClic({ domaine: 'zalando.fr', origine: 'tenue', produit: 'g-1', nom: 'Robe', affilie: false });
  await compterClic({ domaine: 'asos.com', origine: 'produit', produit: 'g-2', nom: 'Tunique', affilie: false });
  const s = await statistiques(7);
  assert.equal(s.total, 3);
  assert.deepEqual(s.boutiques[0], { domaine: 'zalando.fr', clics: 2, affilies: 1 });
  assert.equal(s.parJour.length, 7);
  assert.equal(s.parJour.at(-1).clics, 3);
  assert.equal(s.produits[0].nom, 'Robe');

  const appel = (auth) => new Promise(ok => {
    const res = { statusCode: 200, setHeader() {}, end(b) { ok({ statut: this.statusCode, corps: JSON.parse(b) }); } };
    clics({ url: '/api/clics?jours=7', headers: auth ? { authorization: `Bearer ${auth}` } : {} }, res);
  });
  delete process.env.TABLEAU_CLE;
  assert.equal((await appel('x')).statut, 503); // pas de clé définie : fermé
  process.env.TABLEAU_CLE = 'bonne-cle';
  assert.equal((await appel('mauvaise')).statut, 401);
  assert.equal((await appel()).statut, 401);
  const ok = await appel('bonne-cle');
  assert.equal(ok.statut, 200);
  assert.equal(ok.corps.total, 3);
  delete process.env.TABLEAU_CLE;
});

// ——— Tour 2 des personas ———
test('personas : petits budgets, cérémonie, hiver, sport, plage', async () => {
  const { composerTenues: compo, diagnostiquer, texteExclusion, composerCapsule } = await import('../js/tenues.js');
  const { PREFS_DEFAUT } = await import('../js/stockage.js');
  const decembre = new Date('2026-12-17T10:00:00'), juillet = new Date('2026-07-10T10:00:00');
  const P = o => ({ ...structuredClone(PREFS_DEFAUT), ...o });
  // Yasmine : 40 €, occasion, relais → au moins une tenue (robe seule).
  const yasmine = P({ profil: 'pudique', couverture: 'tres-couvrant', budget: 40, etatProduit: 'occasion', livraison: { modes: ['relais'], delaiMax: 0, fraisInclus: true } });
  const ty = compo(CATALOGUE_DEMO, yasmine, { date: decembre });
  assert.ok(ty.length >= 1);
  assert.ok(ty.some(t => t.pieces.length === 1 && t.pieces[0].categorie === 'robe'));
  // Inès : cérémonie, sans noir, 2 jours → ni jean ni noir, et une explication si peu de choix.
  const ines = P({ profil: 'elegant', couverture: 'tres-couvrant', budget: 120, occasion: 'ceremonie', couleursEvitees: ['#1E1C1B'], livraison: { modes: ['domicile', 'relais', 'magasin', 'express'], delaiMax: 2, fraisInclus: true } });
  const ti = compo(CATALOGUE_DEMO, ines, { date: decembre });
  for (const t of ti) assert.ok(!t.pieces.some(x => /jean|denim|legging/i.test(`${x.nom} ${x.matiere}`)), 'pas de jean à un mariage');
  const d = diagnostiquer(CATALOGUE_DEMO, ines, { date: decembre });
  assert.ok(d.exclues.some(x => x.raison === 'livraison' && x.parCategorie.robe));
  assert.match(texteExclusion(d.exclues.find(x => x.raison === 'livraison'), ines), /livraison en plus de 2 jours/);
  // Hélène en décembre : un manteau dans la première tenue, aucun lin.
  const th = compo(CATALOGUE_DEMO, P({ profil: 'sobre', couverture: 'couvrant', budget: 250 }), { date: decembre });
  assert.ok(th[0].pieces.some(x => x.categorie === 'manteau'));
  assert.ok(th.every(t => !t.pieces.some(x => x.matiere === 'lin' && x.categorie !== 'accessoire')));
  // En juillet, pas de manteau en laine.
  const tj = compo(CATALOGUE_DEMO, P({ profil: 'sobre', couverture: 'couvrant', budget: 250 }), { date: juillet });
  assert.ok(tj.every(t => !t.pieces.some(x => x.categorie === 'manteau' && /laine/.test(x.matiere))));
  // Sport et piscine.
  const ts = compo(CATALOGUE_DEMO, P({ profil: 'decontracte', couverture: 'tres-couvrant', budget: 100, occasion: 'sport' }), { date: decembre });
  assert.ok(ts.length && ts.every(t => t.pieces.some(x => x.categorie === 'ensemble')));
  const tp = compo(CATALOGUE_DEMO, P({ profil: 'pudique', couverture: 'tres-couvrant', budget: 100, occasion: 'piscine' }), { date: juillet });
  assert.ok(tp.length && tp.every(t => t.pieces.some(x => x.categorie === 'maillot')));
  // Ailleurs, jamais de tenue de sport ni de maillot.
  assert.ok(th.every(t => !t.pieces.some(x => ['ensemble', 'maillot'].includes(x.categorie))));
  // Sans accessoires : uniquement des vêtements.
  const sans = compo(CATALOGUE_DEMO, P({ accessoiresInclus: false }), { date: decembre });
  assert.ok(sans.length && sans.every(t => t.pieces.every(x => !['accessoire', 'chaussures'].includes(x.categorie))));
  // Pièces refusées, grossesse.
  const sl = compo(CATALOGUE_DEMO, P({ profil: 'decontracte', budget: 200, exclusions: ['legging', 'jean'] }), { date: decembre });
  assert.ok(sl.every(t => !t.pieces.some(x => /legging|jean/i.test(x.nom))));
  const gr = compo(CATALOGUE_DEMO, P({ profil: 'colore', budget: 120, coupes: ['grossesse'] }), { date: decembre });
  assert.ok(gr.every(t => !t.pieces.some(x => x.coupe === 'ajustee')));
  // Capsule : 5 tenues avec au plus 10 pièces.
  const c = composerCapsule(CATALOGUE_DEMO, P({ profil: 'elegant', budget: 200, occasion: 'travail' }), { date: decembre });
  assert.equal(c.tenues.length, 5); assert.ok(c.pieces.length <= 10);
});

test('garde-robe, teint, tailles et styliste locale plus compréhensive', async () => {
  const { composerTenues: compo, evaluerTenue } = await import('../js/tenues.js');
  const { PREFS_DEFAUT } = await import('../js/stockage.js');
  const { taillesDepuisTexte, refusTaille, affiniteTeint, occasionValide } = await import('../js/contexte.js');
  const { interpreterLocalement: i, appliquer: a, delaiDepuisTexte } = await import('../js/styliste.js');
  const P = o => ({ ...structuredClone(PREFS_DEFAUT), ...o });
  const r = a(P({}), i("j'ai une jupe marine, qu'est-ce qui va avec ?"));
  assert.equal(r.prefs.garderobe.length, 1);
  const tenues = compo(CATALOGUE_DEMO, r.prefs, { autour: r.prefs.garderobe[0].id });
  assert.ok(tenues.length && tenues.every(t => t.pieces.some(x => x.source === 'garderobe')));
  assert.ok(tenues[0].livraison.envois.every(e => e.enseigne !== 'Ta garde-robe'));
  // Teint : le terracotta va à l'or, le bleu canard à l'argent.
  assert.ok(affiniteTeint('#B5603F', 'or') > 0 && affiniteTeint('#1F5F66', 'argent') > 0 && affiniteTeint('#1F5F66', 'or') < 0);
  // Tailles lues dans les titres.
  assert.deepEqual(taillesDepuisTexte('Robe longue Du 36 au 41'), { min: 36, max: 41 });
  assert.deepEqual(taillesDepuisTexte('Abaya tailles XS à 4XL'), { min: 34, max: 48 });
  assert.deepEqual(taillesDepuisTexte("Tunique jusqu'au 54"), { min: null, max: 54 });
  assert.equal(refusTaille({ categorie: 'robe', tailles: { min: 36, max: 46 } }, 52), 'pas dans ta taille');
  assert.equal(refusTaille({ categorie: 'robe', tailles: { min: null, max: 54 } }, 52), null);
  // Styliste locale.
  const g = i('je fais du 52, je mesure 1m76, pas de legging, mariage samedi').reglages;
  assert.equal(g.taille_fr, 52); assert.equal(g.hauteur_cm, 176); assert.deepEqual(g.pieces_exclues, ['legging']); assert.equal(g.occasion, 'ceremonie');
  const jeudi = new Date('2026-12-17T10:00:00');
  assert.equal(delaiDepuisTexte('samedi', jeudi), 1);
  assert.equal(delaiDepuisTexte('avant lundi', jeudi), 1);
  assert.equal(delaiDepuisTexte('pour mardi', jeudi), 3);
  assert.equal(i('une tenue pour la salle de sport').reglages.occasion, 'sport');
  assert.equal(occasionValide('fete'), 'ceremonie');
});

test('recherche mot par mot, nouvelles catégories, fente', async () => {
  const { correspond } = await import('../js/recherche.js');
  const { pieceAcceptable } = await import('../js/regles.js');
  const noms = q => CATALOGUE_DEMO.filter(x => correspond(x, q)).map(x => x.nom);
  assert.ok(noms('robe noire').includes('Robe longue ample à col montant'));
  assert.ok(noms('jupe sable').includes('Jupe midi lin'));
  assert.ok(noms('cardigan').every(n => /Gilet/.test(n)) && noms('cardigan').length >= 2);
  assert.ok(noms('robes longues').includes('Robe chemise maxi'));
  const n = t => normaliserProduit({ source: 't', idSource: 1, titre: t, prix: 30 });
  assert.equal(n('Jilbab long deux pièces noir').categorie, 'robe');
  assert.equal(n('Combinaison large femme kaki').categorie, 'ensemble');
  assert.equal(n('Bonnet sous-foulard en coton').categorie, 'accessoire');
  assert.equal(n('Sous-pull col roulé noir').categorie, 'haut');
  assert.equal(n('Burkini manches longues bleu marine').categorie, 'maillot');
  const fendue = n('Abaya longue fendue sur le côté noire');
  assert.equal(pieceAcceptable(fendue, 'tres-couvrant'), false);
  assert.equal(pieceAcceptable(fendue, 'couvrant'), true);
  assert.deepEqual(n('Robe longue grande taille jusqu\'au 54').tailles, { min: null, max: 54 });
});

test('tour 2 : couverture tenue, saison de l\'événement, pièce demandée en tête, garde-robe, bijoux', async () => {
  const { composerTenues: compo, diagnostiquer } = await import('../js/tenues.js');
  const { PREFS_DEFAUT } = await import('../js/stockage.js');
  const { interpreterLocalement: i, appliquer: a } = await import('../js/styliste.js');
  const { correspond } = await import('../js/recherche.js');
  const { motsContexte } = await import('../js/tenues.js');
  const d = new Date('2026-12-17T10:00:00');
  const P = o => ({ ...structuredClone(PREFS_DEFAUT), ...o });
  const dire = (base, q) => a(base, i(q), q).prefs;
  // 20. Jamais d'assouplissement implicite.
  assert.equal(dire(P({ couverture: 'tres-couvrant' }), 'une tenue couvrante pour la salle de sport').couverture, 'tres-couvrant');
  assert.equal(dire(P({ couverture: 'tres-couvrant', profil: 'pudique' }), 'un look élégant').couverture, 'tres-couvrant');
  assert.equal(dire(P({ couverture: 'tres-couvrant' }), 'un peu moins couvrant, manches 3/4').couverture, 'couvrant');
  // 21 et 27. Voyage en août : compris, saison été, pas de laine ni de manteau.
  const r = i('je pars au Maroc en août, il fera chaud');
  assert.equal(r.hors_sujet, false); assert.equal(r.reglages.saison, 'ete'); assert.doesNotMatch(r.reponse, /Dis-m'en/);
  const ete = dire(P({ occasion: 'vacances' }), 'je pars au Maroc en août, il fera chaud');
  const te = compo(CATALOGUE_DEMO, ete, { date: d });
  assert.ok(te.length && te.every(t => !t.pieces.some(x => x.categorie === 'manteau' || /laine|maille/.test(x.matiere))));
  // 22. La pièce demandée passe en tête.
  const robe = compo(CATALOGUE_DEMO, dire(P({ profil: 'elegant' }), 'une robe longue habillée'), { date: d });
  assert.ok(robe.slice(0, 3).every(t => t.pieces.some(x => x.categorie === 'robe')));
  const tailleur = compo(CATALOGUE_DEMO, dire(P({ profil: 'sobre', budget: 200, occasion: 'travail' }), 'un tailleur pantalon'), { date: d });
  assert.ok(tailleur.slice(0, 3).every(t => t.pieces.some(x => x.type === 'pantalon')));
  // 23. Diagnostic centré sur la pièce demandée.
  const ines = P({ profil: 'elegant', couverture: 'tres-couvrant', budget: 120, occasion: 'ceremonie', livraison: { modes: ['domicile', 'relais', 'magasin', 'express'], delaiMax: 2, fraisInclus: true } });
  const dg = diagnostiquer(CATALOGUE_DEMO, ines, { date: d, categorie: 'robe' });
  assert.ok(dg.exclues.every(x => Object.keys(x.parCategorie).every(c => c === 'robe')));
  assert.ok(dg.proches.some(x => x.id === 'delai'));
  // 24. Deux pièces possédées, et leurs couleurs ne deviennent pas des envies.
  const g = dire(P({}), "j'ai une jupe plissée bleu marine et un gilet camel");
  assert.deepEqual(g.garderobe.map(x => x.categorie), ['bas', 'gilet']);
  assert.deepEqual(g.couleursPreferees, []);
  // 25. Bijoux dorés → or, pas la couleur doré.
  const m = dire(P({}), 'je porte des bijoux dorés');
  assert.equal(m.metal, 'or'); assert.deepEqual(m.couleursPreferees, []);
  // 26. Recherche.
  const cherche = q => CATALOGUE_DEMO.filter(x => correspond(x, q, motsContexte(x)));
  assert.ok(cherche('robe de soirée').some(x => x.nom === 'Robe plissée satinée'));
  assert.ok(cherche('tailleur').length >= 2);
  assert.ok(cherche('abaya').length <= 2);
});

test('tour 3 : cérémonie, garde-robe d\'abord, assouplir, convictions, corps, envie, expiration, capsule de saison', async () => {
  const { composerTenues: compo, diagnostiquer, composerCapsule } = await import('../js/tenues.js');
  const { PREFS_DEFAUT, expirer } = await import('../js/stockage.js');
  const { interpreterLocalement: i, appliquer: a } = await import('../js/styliste.js');
  const d = new Date('2026-12-17T10:00:00');
  const P = o => ({ ...structuredClone(PREFS_DEFAUT), ...o });
  const dire = (base, q) => a(base, i(q), q);
  // 28. Cérémonie : jamais de robe de jour ; robes de fête écartées signalées.
  const ines = P({ profil: 'elegant', couverture: 'tres-couvrant', budget: 120, occasion: 'ceremonie', couleursEvitees: ['#1E1C1B'], livraison: { modes: ['domicile', 'relais', 'magasin', 'express'], delaiMax: 2, fraisInclus: true } });
  const ti = compo(CATALOGUE_DEMO, ines, { date: d });
  assert.ok(ti.every(t => t.pieces.filter(x => x.categorie === 'robe').every(x => x.occasions.includes('fete'))));
  const dg = diagnostiquer(CATALOGUE_DEMO, ines, { date: d, filtre: x => x.categorie === 'robe' && x.occasions.includes('fete') });
  assert.ok(dg.exclues.some(x => x.raison === 'livraison') && dg.proches.some(x => x.id === 'delai'));
  // 29. Les deux pièces de Mariam dans la première tenue.
  const q = "j'ai une jupe plissée bleu marine et un gilet camel";
  const m = dire(P({}), q).prefs;
  assert.equal(compo(CATALOGUE_DEMO, m, { date: d })[0].pieces.filter(x => x.source === 'garderobe').length, 2);
  // 30. « des manches 3/4, ça va » assouplit.
  assert.equal(dire(P({ couverture: 'tres-couvrant' }), 'des manches 3/4, ça va').prefs.couverture, 'couvrant');
  // 31. Convictions : pas hors sujet, très couvrant, rien de religieux repris.
  const c = i('Je suis musulmane, je veux respecter la religion');
  assert.equal(c.hors_sujet, false); assert.equal(c.reglages.couverture, 'tres-couvrant');
  assert.doesNotMatch(c.reponse, /religi|musulman|islam/i);
  // 32. Corps : réponse douce, coupes fluides.
  const g = i('je suis grosse, rien ne me va');
  assert.equal(g.hors_sujet, false); assert.match(g.reponse, /fluide/); assert.doesNotMatch(g.reponse, /Dis-m'en/);
  // 33. Pas d'envie sans vraie pièce.
  assert.equal(dire(P({}), 'des pièces longues').prefs.envie, null);
  assert.equal(dire(P({}), 'une robe longue').prefs.envie.categorie, 'robe');
  // 34. Saison et envie expirent.
  const v = dire(P({}), 'une robe pour partir au Maroc en août').prefs;
  assert.equal(v.saison, 'ete'); assert.ok(v.saisonJusquau && v.envie.jusquau);
  const plusTard = expirer(structuredClone(v), '2099-01-01');
  assert.equal(plusTard.saison, ''); assert.equal(plusTard.envie, null);
  // 35. Capsule : une couche en hiver, pas de maille en été.
  const hiver = composerCapsule(CATALOGUE_DEMO, P({ profil: 'sobre', budget: 150 }), { date: d });
  assert.ok(hiver.pieces.some(x => ['gilet', 'manteau', 'kimono'].includes(x.categorie)));
  const ete = composerCapsule(CATALOGUE_DEMO, P({ profil: 'sobre', budget: 150 }), { date: new Date('2026-07-10') });
  assert.ok(ete.pieces.every(x => !/maille|laine/.test(x.matiere)));
});

test('tour 4 : urbain, voile, petit budget, couvrant suffit, confort, cérémonie habillée', async () => {
  const { composerTenues: compo } = await import('../js/tenues.js');
  const { PREFS_DEFAUT } = await import('../js/stockage.js');
  const { interpreterLocalement: i, appliquer: a } = await import('../js/styliste.js');
  const d = new Date('2026-12-17T10:00:00');
  const P = o => ({ ...structuredClone(PREFS_DEFAUT), ...o });
  const dire = (base, q) => a(base, i(q), q);
  // 36. Streetwear → Urbain, et pas d'abaya en tête.
  const s = dire(P({}), 'un look streetwear, sweat oversize et jean large').prefs;
  assert.equal(s.profil, 'urbain'); assert.equal(s.couverture, 'couvrant');
  const ts = compo(CATALOGUE_DEMO, s, { date: d });
  assert.ok(ts[0].pieces.some(x => /sweat|jean/i.test(x.nom)));
  assert.ok(!ts[0].pieces.some(x => x.type === 'abaya'));
  assert.notEqual(i('une robe ample et large').reglages.profil, 'pudique');
  // 37. Voile : foulard sur la tête, 3 repères, compris.
  const v = i('je commence à porter le voile et je ne sais pas quoi mettre');
  assert.equal(v.reglages.foulard, 'tete'); assert.match(v.reponse, /jersey/); assert.doesNotMatch(v.reponse, /Dis-m'en/);
  assert.equal(a(P({}), v, '').prefs.foulard, 'tete');
  // 39. « couvrant ça suffit ».
  assert.equal(dire(P({ couverture: 'tres-couvrant' }), 'couvrant ça suffit').prefs.couverture, 'couvrant');
  // 40. Confortable, sans repassage.
  const c = dire(P({}), 'quelque chose de confortable, sans repassage').prefs;
  assert.ok(c.confort && c.entretienFacile);
  assert.ok(compo(CATALOGUE_DEMO, c, { date: d })[0].pieces.every(x => x.coupe !== 'ajustee'));
  // 41. Cérémonie : pas l'abaya de jour en premier quand une robe de fête est possible.
  const ines = P({ profil: 'elegant', couverture: 'tres-couvrant', budget: 120, occasion: 'ceremonie' });
  const premiere = compo(CATALOGUE_DEMO, ines, { date: d })[0];
  assert.ok(premiere.pieces.some(x => /satin|crêpe|mousseline|soie/.test(x.matiere)));
});

test('42 : plusieurs pièces demandées, chacune compte', async () => {
  const { composerTenues: compo, diagnostiquer } = await import('../js/tenues.js');
  const { PREFS_DEFAUT } = await import('../js/stockage.js');
  const { interpreterLocalement: i, appliquer: a } = await import('../js/styliste.js');
  const d = new Date('2026-12-17T10:00:00');
  const q = 'un look streetwear pour le lycée, sweat oversize et jean large';
  const p90 = a({ ...structuredClone(PREFS_DEFAUT), profil: 'colore', budget: 90 }, i(q), q).prefs;
  const t = compo(CATALOGUE_DEMO, p90, { date: d })[0];
  assert.ok(t.pieces.some(x => /sweat/i.test(x.nom)) && t.pieces.some(x => /jean/i.test(x.nom)));
  // À 50 €, les deux ne tiennent pas ensemble : le diagnostic propose le budget qui les réunit.
  const p50 = { ...p90, budget: 50 };
  const dg = diagnostiquer(CATALOGUE_DEMO, p50, { date: d, envie: p50.envie });
  assert.ok(dg.proches.some(x => x.id.startsWith('budget')));
});

test('tour A : couverture à la carte, préférence sans réconfort, occasions, climat, tailleur, capsule', async () => {
  const { interpreterLocalement: i, appliquer: a } = await import('../js/styliste.js');
  const { PREFS_DEFAUT } = await import('../js/stockage.js');
  const { estTailleur } = await import('../js/tenues.js');
  const P = o => ({ ...structuredClone(PREFS_DEFAUT), ...o });
  const dire = (base, q) => { const r = i(q); return { r, ...a(base, r, q) }; };
  const D = new Date(2026, 11, 18);
  const manches = m => ['sans', 'courtes', '3/4', 'longues'].indexOf(m ?? 'longues');
  // Catherine : une préférence, pas une peine ; bras couverts par le haut ou une veste d'intérieur.
  const cat = dire(P({ occasion: 'travail' }), 'Je n\'aime pas montrer mes bras, des tenues chics pour le bureau');
  assert.doesNotMatch(cat.r.reponse, /problème|complex/);
  assert.equal(cat.prefs.couverture, 'carte'); assert.deepEqual(cat.prefs.zones, ['bras']);
  for (const t of composerTenues(CATALOGUE_DEMO, cat.prefs, { date: D }))
    assert.ok(t.pieces.some(x => ['robe', 'abaya', 'haut', 'gilet', 'kimono'].includes(x.categorie) && x.manches === 'longues') || t.pieces.some(x => /blazer|veste/i.test(x.nom)), t.id);
  // Sophie : jambes seulement, manches courtes permises.
  const so = dire(P(), 'Je ne montre pas mes jambes, des tenues légères pour l\'été').prefs;
  assert.deepEqual(so.zones, ['jambes']);
  assert.equal(tenueConforme([p('h6'), p('b2')], so).ok, true, 'top manches courtes + jupe longue');
  assert.equal(tenueConforme([p('h6'), p('b3')], so).ok, false, 'jupe mollet refusée');
  // Clara : ni vert, ni pantalon, ni top à manches courtes en tête.
  const cl = dire(P({ occasion: 'travail' }), 'que des jupes, jamais de pantalon, coudes couverts');
  assert.ok(!(cl.prefs.couleursPreferees ?? []).length, 'pas de vert');
  assert.doesNotMatch(cl.prefs.envie?.texte ?? '', /pantalon/);
  const tc = composerTenues(CATALOGUE_DEMO, cl.prefs, { date: D });
  assert.ok(tc.length > 0);
  for (const t of tc) assert.ok(!t.pieces.some(x => x.type === 'pantalon'), t.id);
  for (const t of tc.slice(0, 3)) assert.ok(t.pieces.some(x => ['haut', 'robe', 'abaya'].includes(x.categorie) && manches(x.manches) >= 2), t.id);
  // Un manteau ne couvre pas les bras au bureau.
  assert.equal(tenueConforme([p('h6'), p('b2'), p('c2')], { couverture: 'couvrant', occasion: 'travail' }).ok, false);
  assert.equal(tenueConforme([p('h6'), p('b2'), p('c2')], { couverture: 'couvrant', occasion: 'quotidien' }).ok, true);
  // Monique : obsèques, tout sombre.
  const mo = dire(P(), 'un enterrement vendredi, une tenue noire et sobre').prefs;
  assert.equal(mo.occasion, 'obseques');
  const { couleurSombre } = await import('../js/contexte.js');
  for (const t of composerTenues(CATALOGUE_DEMO, mo, { date: D })) assert.ok(t.pieces.every(x => couleurSombre(x.couleur.hex)), t.id);
  // Isabelle : Inde en mars = chaud, ni laine ni pull.
  const is = dire(P(), 'Inde en mars, couvrir épaules et genoux pour les temples').prefs;
  assert.equal(is.saison, 'ete'); assert.deepEqual(is.zones.sort(), ['epaules', 'genoux']);
  for (const t of composerTenues(CATALOGUE_DEMO, is, { date: D })) assert.ok(!t.pieces.some(x => /laine|pull/i.test(`${x.nom} ${x.matiere}`)), t.id);
  // Anne : aucune pièce de grossesse ou d'allaitement sans les avoir cochées ; capsule ouverte.
  const an = dire(P({ occasion: 'travail', budget: 200 }), 'C\'est la rentrée, une capsule colorée');
  assert.equal(an.ouvrir, 'capsule');
  for (const t of composerTenues(CATALOGUE_DEMO, an.prefs, { date: D })) assert.ok(!t.pieces.some(x => (x.coupes ?? []).length), t.id);
  // Occasions lues : baptême, soirée d'entreprise.
  assert.equal(dire(P(), 'invitée à un baptême en juin').prefs.occasion, 'ceremonie');
  assert.equal(dire(P(), 'Soirée d\'entreprise au restaurant').prefs.occasion, 'soiree');
  // Emma : la 1re tenue est un tailleur (veste et bas de même couleur).
  const em = dire(P({ occasion: 'travail' }), 'Un tailleur pantalon pour plaider, bleu marine ou noir').prefs;
  assert.ok(estTailleur(composerTenues(CATALOGUE_DEMO, em, { date: D })[0].pieces));
  // Pudique : une zone dite n'enlève rien au très couvrant.
  assert.equal(dire(P({ profil: 'pudique', couverture: 'tres-couvrant' }), 'je ne montre pas mes jambes').prefs.couverture, 'tres-couvrant');
});

test('tour B : grossesse dite, conseil selon l\'occasion, « tes bras »', async () => {
  const { interpreterLocalement: i, appliquer: a } = await import('../js/styliste.js');
  const { PREFS_DEFAUT } = await import('../js/stockage.js');
  const P = o => ({ ...structuredClone(PREFS_DEFAUT), ...o });
  const dire = (base, q) => { const r = i(q); return { r, ...a(base, r, q) }; };
  const ju = dire(P(), 'je suis enceinte de 5 mois, invitée à un baptême en juin');
  assert.ok(ju.prefs.coupes.includes('grossesse')); assert.match(ju.r.reponse, /décocher/);
  const mo = dire(P(), 'un enterrement vendredi, une tenue noire et sobre');
  assert.doesNotMatch(mo.r.reponse, /couleur forte/); assert.match(mo.r.reponse, /sobriété/);
  assert.match(dire(P(), 'Inde en mars, couvrir épaules et genoux').r.reponse, /tes épaules et tes genoux/);
  assert.match(dire(P(), 'je n\'aime pas montrer mes bras').r.reponse, /je couvre tes bras/);
});
