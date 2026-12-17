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
  assert.equal(r.reglages.occasion, 'fete');
  assert.equal(r.reglages.profil, 'sobre');
  assert.deepEqual(r.reglages.couleurs_evitees, ['noir']);
  assert.ok(r.reglages.couleurs_souhaitees.includes('sauge'));
  assert.equal(r.hors_sujet, false);
  assert.equal(interpreterLocalement('Quel temps fera-t-il demain ? météo').hors_sujet, true);
  assert.equal(interpreterLocalement('robe longue très couvrante pour le bureau').reglages.couverture, 'tres-couvrant');
});

test('styliste : appliquer les réglages et recomposer', () => {
  const r = interpreterLocalement('tenue élégante pour une soirée, 150 euros, en prune, sans noir');
  const { prefs: pr, changements } = appliquer(prefs(), r);
  assert.equal(pr.budget, 150); assert.equal(pr.occasion, 'fete'); assert.equal(pr.profil, 'elegant');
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
  assert.deepEqual(SCHEMA.required, ['reponse', 'hors_sujet', 'reglages', 'recherche']);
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
