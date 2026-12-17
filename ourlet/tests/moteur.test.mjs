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
