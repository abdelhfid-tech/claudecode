// Interface d'Ourlet : vues accueil, chercher, fiche tenue, favoris et profil.
import { chargerProduits } from './sources.js';
import { composerTenues, evaluerTenue, alternatives, economie, diagnostiquer, texteExclusion, composerCapsule, tailleDeReference, raisonRefus, motsContexte, affiniteEnvie, piecesEnvie } from './tenues.js';
import { COUPES, SAISONS, saisonPour, refusTaille } from './contexte.js';
import { NUANCIER } from './couleurs.js';
import { correspond } from './recherche.js';
import { analyserCouleurs } from './couleurs.js';
import { PROFILS, COUVERTURES, OCCASIONS, ZONES, ZONES_NIVEAU, zonesDe, libelleCouverture, pieceAcceptable } from './regles.js';
import { svgPiece } from './formes.js';
import { lienSortant } from './affiliation.js';
import { BOUTIQUES, boutiqueDe, estFavorite, normaliserDomaine, lienTunnel } from './boutiques.js';
import * as stockage from './stockage.js';
import { CHAMPS, tailleConseillee, alerteLongueur, mesuresCompletes } from './mensurations.js';
import { svgMannequin } from './mannequin.js';
import { demander, appliquer, pieceGarderobe } from './styliste.js';
import { MODES, DELAIS, ETATS, nomMode, meilleureOption, pieceLivrable, texteDelai } from './livraison.js';

const $ = s => document.querySelector(s);
const vue = $('#vue');
const feuille = $('#feuille');
const claude = window.claude?.hot; // présent seulement quand la page est vue dans Claude

const etat = {
  prefs: stockage.lire(),
  produits: [],
  sources: [],
  mode: 'demo',
  serveur: false,
  tenues: [],
  tenueOuverte: null,
  recherche: { q: '', categorie: '', promo: false, max: 0 },
  chat: [],        // conversation avec la styliste, en mémoire seulement
  chatOccupe: false,
};

// ——— Outils d'affichage ———
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const euros = n => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const pct = p => (p.prixAvant ? Math.round((1 - p.prix / p.prixAvant) * 100) : 0);
const visuel = (p, l = 60) => p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : svgPiece(p, l);
const COEUR = plein => `<svg width="22" height="22" viewBox="0 0 24 24" fill="${plein ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>`;
const ETIQ_CAT = { robe: 'Robes', haut: 'Hauts', bas: 'Bas', gilet: 'Gilets', manteau: 'Manteaux', kimono: 'Kimonos', accessoire: 'Accessoires', chaussures: 'Chaussures', ensemble: 'Sport', maillot: 'Maillots' };
const libelleProfil = () => PROFILS.find(p => p.id === etat.prefs.profil)?.nom ?? '';
const favTenue = id => etat.prefs.favoris.tenues.some(t => t.id === id);
const favProduit = id => etat.prefs.favoris.produits.includes(id);
function garderCopies(pieces) {
  const copies = { ...(etat.prefs.favoris.copies ?? {}) };
  for (const x of pieces) if (x.source !== 'garderobe' && !x.epuisee && !copies[x.id]) copies[x.id] = copiePiece(x);
  // On ne garde que les copies encore utiles.
  const utiles = new Set([...etat.prefs.favoris.produits, ...etat.prefs.favoris.tenues.flatMap(f => f.ids)]);
  etat.prefs.favoris.copies = Object.fromEntries(Object.entries(copies).filter(([id]) => utiles.has(id)));
}

function attributs(p) {
  const l = [];
  if (p.longueur) l.push({ cheville: 'Chevilles', mollet: 'Mollet', genou: 'Genou', cuisse: 'Mi-cuisse', hanche: 'Hanches' }[p.longueur]);
  if (p.manches) l.push(`manches ${p.manches}`);
  if (p.coupe) l.push({ ample: 'ample', droite: 'droite', ajustee: 'ajustée' }[p.coupe]);
  if (p.matiere) l.push(p.matiere);
  return l.join(' · ') || 'Accessoire';
}

// Avec une coupe grossesse, le tour de taille ne compte pas pour la taille conseillée.
const mesuresUtiles = () => (etat.prefs.coupes ?? []).includes('grossesse') ? { ...etat.prefs.mesures, taille: null } : etat.prefs.mesures;
function tailleTexte(p) {
  const t = tailleConseillee(p, mesuresUtiles());
  if (t) return t.taille;
  if (etat.prefs.tailleFr && !['accessoire', 'chaussures'].includes(p.categorie)) return String(etat.prefs.tailleFr);
  return null;
}
const plageTailles = p => p.tailles ? (p.tailles.min ? `du ${p.tailles.min} au ${p.tailles.max}` : `jusqu'au ${p.tailles.max}`) : '';

function blocTaille(p) {
  const t = tailleConseillee(p, mesuresUtiles()) ?? (etat.prefs.tailleFr && !['accessoire', 'chaussures'].includes(p.categorie) ? { taille: String(etat.prefs.tailleFr), detail: 'la taille que tu portes', alertes: [] } : null);
  const l = alerteLongueur(p, etat.prefs.mesures);
  if (!t && !l) return '';
  return `${t ? `<span class="taille">Taille conseillée : <strong>${esc(t.taille)}</strong> <span class="meta">(${esc(t.detail)})</span></span>` : ''}
    ${[...(t?.alertes ?? []), ...(l ? [l] : [])].map(a => `<span class="alerte">${esc(a)}</span>`).join('')}`;
}

// Livraison : texte court pour une pièce, et bloc complet pour une tenue.
function livraisonCourte(p) {
  const o = meilleureOption(p, etat.prefs);
  if (!o || o.inconnu || (o.prix == null && !o.max)) return 'Livraison : voir sur le site';
  const prix = o.prix == null ? '' : o.prix === 0 ? 'offerte' : euros(o.prix);
  return `${nomMode(o.mode)}${prix ? ` ${prix}` : ''}${o.max ? ` · ${o.min && o.min !== o.max ? `${o.min}-${o.max}` : o.max} j` : ''}`;
}
const fraisTexte = l => (l.frais ? `+ ${euros(l.frais)} de port` : l.inconnus ? 'port à vérifier' : 'livraison offerte');

function sauver() { stockage.ecrire(etat.prefs); }
function recalculer() {
  etat.tenues = composerTenues(etat.produits, etat.prefs, { max: 12 });
  const envie = etat.prefs.envie;
  // La pièce demandée n'apparaît dans aucune tenue : on dit pourquoi, même s'il y a d'autres tenues.
  const plusieurs = piecesEnvie(envie).length > 1;
  etat.manque = (envie?.categorie || envie?.texte) && !etat.tenues.some(t => affiniteEnvie(plusieurs ? t.pieces : t.pieces.filter(p => !envie.categorie || p.categorie === envie.categorie), envie) >= 0.99) ? envie : null;
  // Cérémonie ou fête : si des robes de fête sont écartées (délai, couleur, budget), on le dit et on propose le réglage proche.
  const robeFete = p => ['robe', 'abaya'].includes(p.categorie) && (p.occasions ?? []).includes('fete');
  if (!etat.manque && ['ceremonie', 'famille'].includes(etat.prefs.occasion)) {
    const d = diagnostiquer(etat.produits, etat.prefs, { filtre: robeFete });
    if (d.exclues.length && d.proches.length) { etat.manque = { texte: 'robe de fête', filtre: robeFete, aussi: etat.tenues.some(t => t.pieces.some(robeFete)) }; etat.diagnostic = d; return; }
  }
  etat.diagnostic = etat.manque?.filtre ? diagnostiquer(etat.produits, etat.prefs, { filtre: etat.manque.filtre })
    : etat.manque ? diagnostiquer(etat.produits, etat.prefs, { categorie: plusieurs ? null : envie.categorie || null, envie: envie.texte ? envie : null })
    : etat.tenues.length < 3 ? diagnostiquer(etat.produits, etat.prefs) : null;
}

function toast(texte) {
  document.querySelector('.toast')?.remove();
  const t = Object.assign(document.createElement('div'), { className: 'toast', role: 'status', textContent: texte });
  document.body.append(t);
  setTimeout(() => t.remove(), 3500);
}

// ——— Composants ———
function carteTenue(t, grande = false) {
  return `<button class="carte" data-action="ouvrir-tenue" data-id="${esc(t.id)}">
    <div class="scene">${t.pieces.map(p => visuel(p, grande ? 90 : 64)).join('')}</div>
    <div class="ligne">
      <div><h3 class="nom-tenue">${esc(t.nom)}</h3><p class="meta">${esc(t.pieces.map(p => p.nom).join(', '))}</p></div>
      <p class="prix">${euros(t.total)}</p>
    </div>
    <div class="ligne" style="align-items:center;flex-wrap:wrap">
      <div class="pastilles">${t.couleurs.repartition.map(c => `<span class="pastille" style="background:${esc(c.hex)}" title="${esc(c.nom)}"></span>`).join('')}<span>${esc(t.couleurs.accord)}</span></div>
      ${t.economie ? `<span class="eco">−${euros(t.economie)} de promos</span>` : ''}
    </div>
    ${t.livraison ? `<p class="meta livraison-ligne">${esc(fraisTexte(t.livraison))} · arrivée ${esc(texteDelai(t.livraison.min, t.livraison.max))}</p>` : ''}
  </button>`;
}

const NOMS_SOURCES = { dealabs: 'Dealabs', 'google-shopping': 'Google Shopping', amazon: 'Amazon', aliexpress: 'AliExpress' };
const estReel = x => x.source && x.source !== 'demo';
const favorite = x => estFavorite(x, etat.prefs.boutiques);
// Sortie vers le site : toujours un produit précis, toujours par le tunnel, dans un nouvel onglet.
const lienProduit = (p, origine) => lienTunnel(p.url, { produit: p.id, nom: p.nom, origine, serveur: etat.serveur });

function carteProduit(p) {
  const r = pct(p);
  return `<div class="produit">
    <div class="vignette">${visuel(p, 56)}${r ? `<span class="badge">−${r} %</span>` : ''}${p.etat === 'occasion' ? '<span class="badge occasion">Occasion</span>' : ''}${p.epuisee ? '<span class="badge epuisee">Épuisée</span>' : baisse(p) ? `<span class="badge baisse">−${euros(baisse(p))}</span>` : ''}${p.tailles?.max ? `<span class="badge tailles">${esc(plageTailles(p))}</span>` : ''}
      <button class="coeur" data-action="fav-produit" data-id="${esc(p.id)}" aria-label="${favProduit(p.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}" aria-pressed="${favProduit(p.id)}">${COEUR(favProduit(p.id))}</button>
    </div>
    <button class="lien" style="padding:0;text-align:left;text-decoration:none;color:inherit" data-action="produit" data-id="${esc(p.id)}">${esc(p.nom)}</button>
    <span><strong>${euros(p.prix)}</strong>${p.prixAvant ? `<span class="barre">${euros(p.prixAvant)}</span>` : ''}</span>
    <span class="meta">${favorite(p) ? '<span class="fav-boutique" title="Une de tes boutiques">✦</span> ' : ''}${esc(p.enseigne)}${p.source && p.source !== 'demo' ? ` · via ${esc(NOMS_SOURCES[p.source] ?? p.source)}` : ''}</span>
    <span class="meta">${esc(livraisonCourte(p))}</span>
  </div>`;
}

// ——— Vues ———
function vueAccueil() {
  const [une, ...autres] = etat.tenues;
  const p = etat.prefs;
  const promos = etat.produits
    .filter(x => x.prixAvant && !raisonRefus(x, p) && x.styles?.includes(p.profil))
    .sort((a, b) => (favorite(b) - favorite(a)) || pct(b) - pct(a)).slice(0, 8);
  const reels = etat.produits
    .filter(x => estReel(x) && !raisonRefus(x, p))
    .sort((a, b) => (favorite(b) - favorite(a)) || String(b.majLe ?? '').localeCompare(String(a.majLe ?? ''))).slice(0, 8);
  const bonjour = p.prenom ? `Bonjour ${esc(p.prenom)} · ` : '';
  const garde = (p.garderobe ?? []).map(g => ({ g, t: composerTenues(etat.produits, p, { max: 2, autour: g.id })[0] })).filter(x => x.t).slice(0, 2);
  return `
  <section class="une">
    <div class="colonne">
      <p class="sous-titre">${bonjour}profil ${esc(libelleProfil())} · ${esc(p.couverture === 'carte' ? `tu couvres : ${libelleCouverture(p)}` : libelleCouverture(p))} · ${euros(p.budget)} · ${esc(SAISONS[saisonPour(p)].toLowerCase())}</p>
      <h1>Ta tenue du jour</h1>
      <div class="puces defile" role="group" aria-label="Occasion">${OCCASIONS.map(o => `<button class="puce" data-action="occasion" data-id="${o.id}" aria-pressed="${p.occasion === o.id}">${esc(o.nom)}</button>`).join('')}</div>
      ${p.saison ? `<p class="envie">Saison : <strong>${esc(SAISONS[p.saison])}</strong>${p.saisonJusquau ? ` jusqu'au ${esc(new Date(p.saisonJusquau).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }))}` : ''} <button class="lien" data-action="oublier-saison">Retirer</button></p>` : ''}
      ${p.envie?.categorie || p.envie?.texte ? `<p class="envie">En tête : <strong>${esc(p.envie.texte || ETIQ_CAT[p.envie.categorie] || '')}</strong> <button class="lien" data-action="oublier-envie">Retirer</button></p>` : ''}
      ${une ? carteTenue(une, true) : `<div class="vide">Aucune tenue ne tient dans ${euros(p.budget)} avec ces réglages.</div>`}
      ${blocDiagnostic()}
    </div>
    <div class="colonne" style="gap:22px">
    ${reels.length ? `<div class="colonne"><div class="entete-section"><h2>Bons plans du jour</h2><a class="lien" href="#chercher" data-action="voir-reels">Tout voir</a></div>
    <p class="demo">Vrais produits repérés aujourd'hui, avec photo, prix et lien.</p>
    <div class="grille-produits">${reels.map(carteProduit).join('')}</div></div>` : ''}
    <div class="colonne">
      <div class="entete-section"><h2>Promos pour ton style</h2><a class="lien" href="#chercher" data-action="voir-promos">Tout voir</a></div>
      <div class="grille-produits">${promos.map(carteProduit).join('') || '<p class="demo">Pas de promo en ce moment pour ce profil.</p>'}</div>
    </div>
    </div>
  </section>
  ${garde.map(({ g, t }) => `<section class="colonne"><h2>Avec ta ${esc(g.nom.toLowerCase())}</h2><div class="grille">${carteTenue(t)}</div></section>`).join('')}
  ${autres.length ? `<section class="colonne"><h2>D'autres idées dans ton budget</h2><div class="grille">${autres.map(t => carteTenue(t)).join('')}</div></section>` : ''}
  <section class="colonne"><a class="carte capsule-lien" href="#capsule"><h2>Ta capsule de la semaine</h2><p class="meta">Quelques pièces qui se combinent en 5 tenues, pour toute la semaine.</p></a></section>
  ${piedDePage()}`;
}

const NOMS_PIECE = { robe: 'robe', haut: 'haut', bas: 'jupe ni de pantalon', gilet: 'gilet', manteau: 'manteau', kimono: 'kimono', accessoire: 'accessoire', chaussures: 'chaussures', ensemble: 'tenue de sport', maillot: 'maillot' };
// Pièces seules dans le budget, compatibles avec ses réglages : de quoi commencer avec un petit budget.
const essentiels = () => etat.produits.filter(x => !raisonRefus(x, etat.prefs) && !['accessoire', 'chaussures'].includes(x.categorie));
// Ce qui bloque, et les réglages les plus proches qui donnent des tenues.
function blocDiagnostic() {
  const d = etat.diagnostic;
  if (!d || (!d.exclues.length && !d.proches.length)) return '';
  return `<div class="carte diagnostic" role="status">
    <h2>${etat.manque?.aussi ? 'Des robes de fête sont écartées' : etat.manque ? `Pas de « ${esc(etat.manque.texte || NOMS_PIECE[etat.manque.categorie] || '')} » dans tes tenues` : etat.tenues.length ? 'Peu de tenues avec ces réglages' : 'Pourquoi aucune tenue ?'}</h2>
    ${d.exclues.slice(0, 3).map(x => `<p class="meta">${esc(texteExclusion(x, etat.prefs))}</p>`).join('')}
    ${d.proches.length ? `<p>Au plus proche :</p><div class="puces">${d.proches.map((x, i) => `<button class="puce" data-action="proche" data-i="${i}">${esc(x.texte)} : ${x.tenues} tenue${x.tenues > 1 ? 's' : ''}</button>`).join('')}</div>` : ''}
    ${etat.tenues.length < 3 && essentiels().length ? `<p>Ou commence par une pièce : <a class="lien" href="#chercher" data-action="voir-essentiels">les essentiels à moins de ${euros(etat.prefs.budget)}</a> (${essentiels().length} vêtements, plus les accessoires).</p>` : ''}
  </div>`;
}

function vueCapsule() {
  const c = composerCapsule(etat.produits, etat.prefs);
  return `<div class="colonne">
    <h1>Ta capsule de la semaine</h1>
    <p class="sous-titre">${c ? `${c.pieces.length} pièces, ${c.tenues.length} tenues, ${euros(c.total)} en tout${c.livraison.frais ? ` + ${euros(c.livraison.frais)} de port` : ''}.` : 'Pas assez de pièces avec ces réglages pour composer une capsule.'} Chaque tenue reste sous ${euros(etat.prefs.budget)}.</p>
  </div>
  ${c ? `<section class="colonne"><h2>Les pièces</h2><div class="grille-produits">${c.pieces.map(carteProduit).join('')}</div></section>
  <section class="colonne"><h2>Les tenues</h2><div class="grille">${c.tenues.map((t, i) => `<div class="colonne" style="gap:6px"><p class="meta">${['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'][i]}</p>${carteTenue(t)}</div>`).join('')}</div></section>` : blocDiagnostic()}
  ${piedDePage()}`;
}

function vueTenue() {
  const t = etat.tenueOuverte;
  if (!t) { location.hash = 'accueil'; return ''; }
  const p = etat.prefs;
  const part = Math.min(100, Math.round(((t.totalLivre ?? t.total) / p.budget) * 100));
  const fav = favTenue(t.id);
  return `
  <div class="ligne"><button class="retour" data-action="retour" aria-label="Retour">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="coeur" style="position:static;color:var(--prune)" data-action="fav-tenue" aria-pressed="${fav}" aria-label="${fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${COEUR(fav)}</button></div>
  <section class="fiche">
    <div class="colonne" style="gap:8px">
      <div class="scene mannequin">${svgMannequin(p.mesures, t.pieces, { foulard: p.foulard })}</div>
      <p class="note">${mesuresCompletes(p.mesures) ? `Silhouette à tes mesures (${p.mesures.hauteur} cm). Rendu indicatif des coupes et des longueurs.` : 'Silhouette à des mesures moyennes. <a href="#profil">Ajoute tes mensurations</a> pour la voir à ta morphologie et obtenir tes tailles.'}</p>
      ${t.pieces.some(x => x.image) ? `<div class="photos">${t.pieces.filter(x => x.image).map(x => `<img src="${esc(x.image)}" alt="${esc(x.nom)}" loading="lazy">`).join('')}</div>` : ''}
    </div>
    <div class="colonne">
      <h1>${esc(t.nom)}</h1>
      <p class="sous-titre">Profil ${esc(libelleProfil())} · ${esc(p.couverture === 'carte' ? `tu couvres : ${libelleCouverture(p)}` : COUVERTURES.find(c => c.id === p.couverture).detail.toLowerCase())}</p>
      <div class="carte">
        <h2>Pourquoi ces couleurs vont ensemble</h2>
        <div class="bandes">${t.couleurs.repartition.map(c => `<div style="flex:${c.part};background:${esc(c.hex)}" title="${esc(c.nom)} ${c.part} %"></div>`).join('')}</div>
        <p>${esc(t.couleurs.explication)}</p>
        <p class="meta">Accord : ${esc(t.couleurs.accord)} · note couleurs ${Math.round(t.couleurs.note * 100)}/100</p>
      </div>
      <div class="colonne" style="gap:8px">
        <div class="ligne"><h2>Total de la tenue</h2><span><strong>${euros(t.totalLivre ?? t.total)}</strong> sur ${euros(p.budget)}</span></div>
        ${t.livraison ? `<p class="meta">${euros(t.total)} d'articles ${t.livraison.frais ? `+ ${euros(t.livraison.frais)} de livraison` : t.livraison.inconnus ? '+ livraison à vérifier' : '· livraison offerte'}</p>` : ''}
        <div class="jauge"><div style="width:${part}%"></div></div>
        ${t.economie ? `<p class="eco">Tu économises ${euros(t.economie)} grâce aux promos du moment</p>` : ''}
      </div>
      ${t.pieces.map((x, i) => `<div class="piece">
        <div class="mini">${visuel(x, 42)}</div>
        <div class="infos"><strong style="font-weight:500">${esc(x.nom)}</strong><span class="meta">${esc(attributs(x))}</span>
          <span><strong>${euros(x.prix)}</strong>${x.prixAvant ? `<span class="barre">${euros(x.prixAvant)}</span>` : ''} <span class="meta">· ${esc(x.enseigne)}</span></span>
          ${blocTaille(x)}</div>
        <button class="lien" data-action="changer" data-index="${i}">Changer</button>
      </div>`).join('')}
      ${t.livraison ? `<div class="carte">
        <h2>Livraison</h2>
        <p>Arrivée estimée <strong>${esc(texteDelai(t.livraison.min, t.livraison.max))}</strong>${t.livraison.envois.length > 1 ? ` en ${t.livraison.envois.length} colis` : ''}.</p>
        ${t.livraison.envois.map(e => `<p class="meta">${esc(e.enseigne)} · ${esc(e.mode ? nomMode(e.mode) : 'mode non communiqué')} · ${e.prix == null ? 'prix à vérifier' : e.prix === 0 ? 'offerte' : euros(e.prix)} · ${e.max ? `${e.min && e.min !== e.max ? `${e.min} à ${e.max}` : e.max} jours ouvrés` : 'délai à vérifier'}</p>`).join('')}
        <p class="note" style="text-align:left">Estimation d'après les conditions affichées par chaque enseigne, à confirmer au paiement. <a href="#profil">Changer mes préférences de livraison</a></p>
      </div>` : ''}
      <button class="bouton" data-action="acheter">Voir les ${t.pieces.length} pièces chez les enseignes</button>
      <p class="note">Liens affiliés : Ourlet touche une commission, sans surcoût pour toi. Prix indicatifs, vérifiés au clic.</p>
    </div>
  </section>`;
}

const SUGGESTIONS = [
  'Des tenues chics pour le bureau, bras couverts',
  'Invitée à un baptême en juin, 120 € max',
  'Voyage au Maroc en août, épaules et genoux couverts',
  'Une tenue sombre et sobre pour des obsèques',
  'Je commence à porter le voile, des idées ?',
  'Très couvrant, coupes amples, petit budget de 80 €',
];

function vueStyliste() {
  return `
  <div class="colonne">
    <h1>Ta styliste</h1>
    <p class="sous-titre">Décris l'occasion, ton budget, les couleurs que tu aimes : elle règle tout et te propose des tenues.</p>
  </div>
  <div class="fil" id="fil">${filHtml()}</div>
  ${etat.chat.length ? '' : `<div class="puces">${SUGGESTIONS.map(x => `<button class="puce" data-action="suggestion">${esc(x)}</button>`).join('')}</div>`}
  <form class="saisie" id="form-chat">
    <input type="text" id="message" maxlength="500" placeholder="Écris ta demande…" aria-label="Message à la styliste" autocomplete="off" ${etat.chatOccupe ? 'disabled' : ''}>
    <button class="bouton" type="submit" ${etat.chatOccupe ? 'disabled' : ''}>Envoyer</button>
  </form>
  <p class="note" style="text-align:left">La conversation n'est pas enregistrée. Parle-lui de style, de couleurs et de budget ; inutile de partager des informations personnelles.</p>`;
}

function filHtml() {
  return etat.chat.map(m => m.role === 'user'
    ? `<div class="bulle moi">${esc(m.content)}</div>`
    : `<div class="bulle elle"><p>${esc(m.content)}</p>
        ${m.changements?.length ? `<p class="reglages">J'ai réglé : ${esc(m.changements.join(', '))}.</p>` : ''}
        ${m.tenues?.length ? `<div class="mini-tenues">${m.tenues.map(id => trouverTenue(id)).filter(Boolean).map(t => `
          <button class="mini-tenue" data-action="ouvrir-tenue" data-id="${esc(t.id)}">
            <div class="scene">${t.pieces.map(x => visuel(x, 34)).join('')}</div>
            <strong style="font:600 18px/1.1 var(--titre)">${esc(t.nom)}</strong>
            <span class="meta">${euros(t.total)} · ${esc(t.couleurs.accord)}</span></button>`).join('')}</div>
          <a class="lien" href="#accueil">Voir toutes mes tenues</a>` : ''}
        ${m.recherche ? '<a class="lien" href="#chercher">Voir les pièces correspondantes</a>' : ''}
        ${m.moteur === 'local' ? '<p class="meta">Réponse rapide, sans IA : la styliste complète arrive avec le serveur.</p>' : ''}
      </div>`).join('') + (etat.chatOccupe ? '<p class="attente" role="status">La styliste réfléchit…</p>' : '');
}

async function envoyer(texte) {
  texte = texte.trim();
  if (!texte || etat.chatOccupe) return;
  etat.chat.push({ role: 'user', content: texte });
  etat.chatOccupe = true; afficher(); $('#fil').lastElementChild?.scrollIntoView({ block: 'end' });
  let r;
  try {
    r = await demander(etat.chat.map(({ role, content }) => ({ role, content })), etat.prefs);
  } catch {
    r = { reponse: 'Je n\'ai pas pu répondre, réessaie dans un instant.', reglages: {}, recherche: {}, moteur: 'local' };
  }
  const { prefs, recherche, changements, ouvrir } = r.hors_sujet ? { prefs: etat.prefs, recherche: {}, changements: [] } : appliquer(etat.prefs, r, texte);
  etat.prefs = { ...prefs, accueilVu: true }; sauver(); recalculer();
  const aRecherche = Boolean(recherche.q || recherche.categorie);
  if (aRecherche) etat.recherche = { ...etat.recherche, q: recherche.q, categorie: recherche.categorie, promo: false };
  etat.chat.push({
    role: 'assistant', content: r.reponse, changements, moteur: r.moteur, recherche: aRecherche,
    tenues: r.hors_sujet ? [] : etat.tenues.slice(0, 3).map(t => t.id),
  });
  etat.chatOccupe = false;
  if (ouvrir === 'capsule' && location.hash.slice(1) === 'styliste') { location.hash = 'capsule'; return; }
  if (location.hash.slice(1) === 'styliste') { afficher(); $('#fil').lastElementChild?.scrollIntoView({ block: 'end' }); $('#message')?.focus(); }
}

function vueChercher() {
  const r = etat.recherche;
  return `
  <h1>Chercher</h1>
  <form class="colonne" id="form-recherche" role="search">
    <input type="search" id="q" placeholder="Robe longue, gilet, sable…" value="${esc(r.q)}" aria-label="Rechercher une pièce">
    <div class="puces" role="group" aria-label="Catégorie">
      ${['', ...Object.keys(ETIQ_CAT)].map(c => `<button type="button" class="puce" data-action="categorie" data-cat="${c}" aria-pressed="${r.categorie === c}">${c ? ETIQ_CAT[c] : 'Tout'}</button>`).join('')}
      <button type="button" class="puce" data-action="promo" aria-pressed="${r.promo}">En promo</button>
    </div>
  </form>
  <div id="resultats">${resultats()}</div>`;
}

function resultats() {
  const r = etat.recherche, p = etat.prefs;
  const q = r.q.trim().toLowerCase();
  const liste = etat.produits.filter(x =>
    pieceAcceptable(x, p) && pieceLivrable(x, p) && !refusTaille(x, tailleDeReference(p), p.mesures?.pointure) &&
    (!r.categorie || x.categorie === r.categorie) &&
    (!r.promo || x.prixAvant) && (!r.max || x.prix <= r.max) &&
    correspond(x, q, `${ETIQ_CAT[x.categorie] ?? ''} ${motsContexte(x)}`));
  // Les vrais produits d'abord, puis les plus grosses économies.
  liste.sort((a, b) => (favorite(b) - favorite(a)) || (estReel(b) - estReel(a)) || (economie(b) - economie(a)));
  return `<p class="demo">${liste.length} pièce${liste.length > 1 ? 's' : ''} compatible${liste.length > 1 ? 's' : ''} avec ta couverture (${esc(libelleCouverture(p))})${r.max ? `, à moins de ${euros(r.max)} · <button class="lien" data-action="sans-max">voir tous les prix</button>` : ''}</p>
    <div class="grille-produits" style="margin-top:12px">${liste.map(carteProduit).join('')}</div>`;
}

function vueFavoris() {
  const tenues = etat.prefs.favoris.tenues.map(f => tenueDepuisIds(f.ids)).filter(Boolean);
  const produits = etat.prefs.favoris.produits.map(retrouver).filter(Boolean);
  const baisses = produits.filter(baisse);
  return `
  <h1>Favoris</h1>
  ${baisses.length ? `<div class="carte diagnostic" role="status"><h2>Prix en baisse</h2>${baisses.map(p => `<p>${esc(p.nom)} : <strong>${euros(p.prix)}</strong>, soit ${euros(baisse(p))} de moins que quand tu l'as aimée.</p>`).join('')}</div>` : ''}
  <section class="colonne"><h2>Tenues</h2>
    ${tenues.length ? `<div class="grille">${tenues.map(t => carteTenue(t)).join('')}</div>` : '<div class="vide">Touche le cœur d\'une tenue pour la retrouver ici.</div>'}</section>
  <section class="colonne"><h2>Pièces</h2>
    ${produits.length ? `<div class="grille-produits">${produits.map(carteProduit).join('')}</div>` : '<div class="vide">Aucune pièce enregistrée pour l\'instant.</div>'}</section>`;
}

function vueProfil() {
  const p = etat.prefs;
  const premiere = !p.accueilVu;
  const nuances = [...new Map(etat.produits.map(x => [x.couleur.hex.toUpperCase(), x.couleur])).values()].slice(0, 30);
  return `
  <div class="colonne">
    <h1>${premiere ? 'Couvrir ce que tu veux, avec élégance' : 'Ton profil'}</h1>
    <p class="sous-titre">${premiere ? 'Bras, jambes, épaules ou tout à la fois : tu choisis. Trois questions et Ourlet compose des tenues élégantes, dans ton budget. Tu affineras ensuite si tu veux.' : 'Chaque réglage recalcule tes tenues.'} Tes choix restent sur cet appareil.</p>
  </div>
  <form class="formulaire" id="form-profil">
    <fieldset><legend>${premiere ? '1. ' : ''}Ton style</legend><div class="choix">
      ${PROFILS.map(x => `<label><input type="radio" name="profil" id="profil-${x.id}" value="${x.id}" ${p.profil === x.id ? 'checked' : ''}><strong>${x.nom}</strong><span>${x.resume}</span></label>`).join('')}
    </div></fieldset>
    <fieldset><legend>${premiere ? '2. ' : ''}Niveau de couverture</legend><div class="choix">
      ${COUVERTURES.map(x => `<label><input type="radio" name="couverture" id="couv-${x.id}" value="${x.id}" ${p.couverture === x.id ? 'checked' : ''}><strong>${x.nom}</strong><span>${x.detail}</span></label>`).join('')}
    </div>
    <details class="detail-couv"><summary class="lien">voir le détail</summary>
      ${Object.entries(ZONES_NIVEAU).map(([n, z]) => `<p class="demo">${esc(COUVERTURES.find(c => c.id === n).nom)} : ${esc(z.map(x => ZONES.find(y => y.id === x).nom.toLowerCase()).join(', '))}</p>`).join('')}
    </details>
    <p class="demo zones-aide">Coche ce que tu préfères couvrir :</p>
    <div class="puces zones" role="group" aria-label="Ce que tu couvres">${ZONES.map(z => `<label class="puce"><input type="checkbox" name="zone" value="${z.id}" ${zonesDe(p).includes(z.id) ? 'checked' : ''}> ${z.nom}</label>`).join('')}</div>
    </fieldset>
    <fieldset><legend>${premiere ? '3. ' : ''}Budget par tenue : <span id="budget-val">${euros(p.budget)}</span></legend>
      <input type="range" id="budget" min="30" max="300" step="5" value="${p.budget}" aria-describedby="budget-val"></fieldset>
    ${premiere ? '<button class="bouton" type="submit">Voir mes tenues</button></form>' : `
    <h2 class="affiner">Affiner</h2>
    <details class="pli"><summary>Occasion, saison et accessoires</summary>
    <fieldset><legend>Pour quelle occasion ?</legend><div class="choix">
      ${OCCASIONS.map(x => `<label><input type="radio" name="occasion" id="occ-${x.id}" value="${x.id}" ${p.occasion === x.id ? 'checked' : ''}><strong>${x.nom}</strong></label>`).join('')}
    </div></fieldset>
    <fieldset><legend>Sacs et chaussures</legend>
      <label class="ligne" style="justify-content:flex-start;gap:8px"><input type="checkbox" id="accessoires" ${p.accessoiresInclus !== false ? 'checked' : ''}> Me proposer aussi un sac, un foulard ou des chaussures</label>
      <p class="demo">Décoche si tu les as déjà : les tenues se limitent alors aux vêtements, et ton budget va plus loin.</p></fieldset>
    <fieldset><legend>Décor</legend><div class="choix">
      ${[['nuits', 'Mille et une nuits', 'Zellige, frise bleu nuit et or'], ['lin', 'Lin', 'Sobre, fond uni, sans ornement']].map(([v, n, d]) => `<label><input type="radio" name="decor" value="${v}" ${(p.decor || 'nuits') === v ? 'checked' : ''}><strong>${n}</strong><span>${d}</span></label>`).join('')}
    </div></fieldset>
    <fieldset><legend>Saison</legend>
      <p class="demo">Par défaut, celle du jour. Choisis-en une autre pour un voyage ou un événement à venir.</p>
      <div class="choix">${[['', 'Celle du jour'], ...Object.entries(SAISONS)].map(([v, n]) => `<label><input type="radio" name="saison" value="${v}" ${(p.saison ?? '') === v ? 'checked' : ''}><strong>${n}</strong></label>`).join('')}</div>
    </fieldset>
    </details>
    <details class="pli"><summary>Achat, boutiques et livraison</summary>
    <fieldset><legend>Neuf ou occasion ?</legend><div class="choix">
      ${ETATS.map(x => `<label><input type="radio" name="etatProduit" id="etat-${x.id}" value="${x.id}" ${(p.etatProduit ?? 'tous') === x.id ? 'checked' : ''}><strong>${x.nom}</strong></label>`).join('')}
    </div></fieldset>
    <fieldset><legend>Tes boutiques préférées</legend>
      <p class="demo">Leurs pièces passent en premier dans tes tenues et tes recherches. Ourlet ne te demande jamais tes identifiants : un produit s'ouvre dans un nouvel onglet, où tu es déjà connectée.</p>
      <div class="puces">
      ${BOUTIQUES.map(b => `<label class="puce"><input type="checkbox" name="boutique" value="${b.domaine}" ${p.boutiques.includes(b.domaine) ? 'checked' : ''}> ${esc(b.nom)}</label>`).join('')}
      ${p.boutiques.filter(d => !BOUTIQUES.some(b => b.domaine === d)).map(d => `<label class="puce"><input type="checkbox" name="boutique" value="${esc(d)}" checked> ${esc(boutiqueDe(d).nom)}</label>`).join('')}
      </div>
      <div class="ligne" style="gap:8px"><input type="text" id="autre-boutique" placeholder="Autre site, ex. maboutique.fr" aria-label="Ajouter un site" autocomplete="off"><button type="button" class="bouton second" data-action="ajouter-boutique">Ajouter</button></div>
    </fieldset>
    <fieldset><legend>Livraison</legend>
      <p class="demo">Reçue en combien de temps ?</p>
      <div class="choix">
      ${DELAIS.map(x => `<label><input type="radio" name="delaiMax" id="delai-${x.jours}" value="${x.jours}" ${(p.livraison.delaiMax ?? 0) === x.jours ? 'checked' : ''}><strong>${x.nom}</strong></label>`).join('')}
      </div>
      <p class="demo">Modes acceptés</p>
      <div class="puces">
      ${MODES.map(m => `<label class="puce"><input type="checkbox" name="mode" value="${m.id}" ${p.livraison.modes.includes(m.id) ? 'checked' : ''}> ${m.nom}</label>`).join('')}
      </div>
      <label class="ligne" style="justify-content:flex-start;gap:8px"><input type="checkbox" id="frais-inclus" ${p.livraison.fraisInclus !== false ? 'checked' : ''}> Compter les frais de port dans mon budget</label>
    </fieldset>
    </details>
    <details class="pli"><summary>Couleurs, teint et pièces</summary>
    <fieldset><legend>Les foulards, tu les portes…</legend><div class="choix">
      <label><input type="radio" name="foulard" id="foulard-cou" value="cou" ${p.foulard !== 'tete' ? 'checked' : ''}><strong>Au cou</strong></label>
      <label><input type="radio" name="foulard" id="foulard-tete" value="tete" ${p.foulard === 'tete' ? 'checked' : ''}><strong>Sur la tête</strong></label>
    </div></fieldset>
    <fieldset><legend>Couleurs que tu ne portes pas</legend><div class="puces">
      ${nuances.map(c => `<button type="button" class="puce" data-action="eviter" data-hex="${esc(c.hex)}" aria-pressed="${p.couleursEvitees.includes(c.hex)}"><span class="pastille" style="background:${esc(c.hex)}"></span>${esc(c.nom)}</button>`).join('')}
    </div></fieldset>
    <fieldset><legend>Tes bijoux, plutôt or ou argent ?</legend>
      <p class="demo">Les tons chauds vont avec l'or, les tons froids avec l'argent : Ourlet oriente la palette en conséquence.</p>
      <div class="choix">
      ${[['', 'Peu importe'], ['or', 'Or'], ['argent', 'Argent']].map(([v, n]) => `<label><input type="radio" name="metal" value="${v}" ${(p.metal ?? '') === v ? 'checked' : ''}><strong>${n}</strong></label>`).join('')}
    </div></fieldset>
    <fieldset><legend>Pièces que tu ne portes pas</legend>
      <div class="puces">${(p.exclusions ?? []).map(x => `<button type="button" class="puce" data-action="retirer-exclusion" data-mot="${esc(x)}" aria-label="Retirer ${esc(x)}">${esc(x)} ✕</button>`).join('') || '<span class="demo">Aucune pour l\'instant.</span>'}</div>
      <div class="ligne" style="gap:8px"><input type="text" id="exclusion" placeholder="ex. legging, jean, satin" aria-label="Pièce à écarter" autocomplete="off"><button type="button" class="bouton second" data-action="ajouter-exclusion">Écarter</button></div>
    </fieldset>
    <fieldset><legend>Coupes particulières</legend>
      <p class="demo">Coche si tu veux ces coupes en priorité. Rien n'est enregistré ailleurs que sur cet appareil.</p>
      <div class="choix">${COUPES.map(c => `<label><input type="checkbox" name="coupe" value="${c.id}" ${(p.coupes ?? []).includes(c.id) ? 'checked' : ''}><strong>${c.nom}</strong><span>${c.aide}</span></label>`).join('')}</div>
    </fieldset>
    <fieldset><legend>Ta garde-robe</legend>
      <p class="demo">Ajoute une pièce que tu as déjà : Ourlet compose des tenues autour d'elle.</p>
      <div class="puces">${(p.garderobe ?? []).map(g => `<button type="button" class="puce" data-action="retirer-garde" data-id="${esc(g.id)}" aria-label="Retirer ${esc(g.nom)}"><span class="pastille" style="background:${esc(g.couleur.hex)}"></span>${esc(g.nom)} ✕</button>`).join('')}</div>
      <div class="ligne" style="gap:8px;flex-wrap:wrap">
        <select id="garde-cat" aria-label="Type de pièce">${[['bas', 'Jupe'], ['bas-p', 'Pantalon'], ['robe', 'Robe'], ['haut', 'Haut'], ['gilet', 'Gilet'], ['manteau', 'Manteau'], ['accessoire', 'Foulard']].map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>
        <select id="garde-couleur" aria-label="Couleur">${NUANCIER.filter(([n]) => !/^(blanche|marine|sauge|olive|émeraude)$/.test(n)).map(([n]) => `<option>${n}</option>`).join('')}</select>
        <button type="button" class="bouton second" data-action="ajouter-garde">Ajouter</button>
      </div>
    </fieldset>
    </details>
    <details class="pli"><summary>Taille et mensurations</summary>
    <label class="colonne" style="gap:6px"><strong>Ton prénom (facultatif)</strong><input type="text" id="prenom" value="${esc(p.prenom)}" autocomplete="given-name"></label>
    <fieldset><legend>La taille que tu portes</legend>
      <select id="taille-fr" aria-label="Taille française">${['', ...Array.from({ length: 14 }, (_, i) => 34 + i * 2)].map(t => `<option value="${t}" ${(p.tailleFr ?? '') == t ? 'selected' : ''}>${t ? `${t}` : 'Je ne sais pas'}</option>`).join('')}</select>
      <p class="demo">Sert si tu ne donnes pas tes mesures : les vrais produits qui n'existent pas dans ta taille sont écartés.</p>
    </fieldset>
    <fieldset><legend>Tes mensurations (facultatif)</legend>
      <p class="demo">Elles donnent ta taille pièce par pièce et habillent une silhouette à tes proportions. Elles restent sur cet appareil.</p>
      <div class="mesures">
      ${CHAMPS.map(c => `<label class="colonne" style="gap:4px"><strong>${c.nom}${c.unite ? ` (${c.unite})` : ''}</strong>
        <input type="number" inputmode="decimal" id="mesure-${c.id}" min="${c.min}" max="${c.max}" step="${c.id === 'pointure' ? '0.5' : '1'}" value="${p.mesures[c.id] ?? ''}">
        <span class="meta">${c.aide}</span></label>`).join('')}
      </div>
      <p id="resume-taille" class="taille">${resumeTaille()}</p>
    </fieldset>
    </details>
    <button class="bouton" type="submit">Voir mes tenues</button>
  </form>`}
  ${piedDePage(!premiere)}`;
}

function resumeTaille() {
  const m = etat.prefs.mesures;
  if (!m.poitrine && !m.hanches) return '';
  const haut = tailleConseillee({ categorie: 'haut', coupe: 'droite' }, m)?.taille;
  const bas = tailleConseillee({ categorie: 'bas', coupe: 'droite' }, mesuresUtiles())?.taille;
  return `D'après le tableau des tailles françaises : <strong>${esc(haut ?? '–')}</strong> en haut, <strong>${esc(bas ?? '–')}</strong> en bas.`;
}

function piedDePage(details = false) {
  const s = etat.sources.map(x => `${esc(x.nom)} : ${esc(x.etat)}${x.nombre != null ? ` (${x.nombre})` : ''}`).join(' · ');
  return `<footer>
    ${etat.mode === 'demo' ? '<p>Catalogue de démonstration : produits et enseignes fictifs, prix d\'exemple.</p>' : ''}
    ${details ? `<p>Sources : ${s}</p><p>Ourlet ne demande aucune photo ; tes mensurations ne quittent pas cet appareil. <button class="lien" data-action="effacer">Effacer mes données</button></p>` : ''}
  </footer>`;
}

// ——— Tenues : reconstruction et favoris ———
// Copie gardée d'une pièce favorite : si elle disparaît des sources, on la montre « épuisée ».
const copiePiece = p => { const { livraison, ...reste } = p; return { ...reste, prixFavori: p.prix, livraison: null }; };
function retrouver(id) {
  const vivante = etat.produits.find(p => p.id === id) ?? (etat.prefs.garderobe ?? []).find(g => g.id === id);
  if (vivante) return vivante;
  const c = etat.prefs.favoris.copies?.[id];
  return c ? { ...c, epuisee: true } : null;
}
// Prix en baisse depuis la mise en favori (calcul sur l'appareil, rien n'est envoyé).
const baisse = p => { const c = etat.prefs.favoris.copies?.[p.id]; return c && !p.epuisee && p.prix < c.prixFavori ? Math.round((c.prixFavori - p.prix) * 100) / 100 : 0; };

function tenueDepuisIds(ids) {
  const pieces = ids.map(retrouver);
  if (pieces.some(p => !p)) return null;
  return evaluerTenue(pieces, etat.prefs) ?? {
    id: ids.join('+'), pieces,
    total: pieces.reduce((s, p) => s + p.prix, 0),
    economie: pieces.reduce((s, p) => s + economie(p), 0),
    couleurs: analyserCouleurs(pieces),
    nom: pieces.map(p => p.couleur.nom).slice(0, 2).join(' et '),
  };
}

function trouverTenue(id) {
  return etat.tenues.find(t => t.id === id) ?? (etat.tenueOuverte?.id === id ? etat.tenueOuverte : null) ?? tenueDepuisIds(id.split('+'));
}

// ——— Feuilles (dialogues) ———
function ouvrirFeuille(html) {
  feuille.innerHTML = `<div class="colonne">${html}<button class="bouton second" data-action="fermer">Fermer</button></div>`;
  feuille.showModal();
}

function remplacantes(p, max = 4) {
  const proche = x => x.categorie === p.categorie && x.id !== p.id && pieceAcceptable(x, etat.prefs) && pieceLivrable(x, etat.prefs);
  const ecart = x => (x.couleur.hex === p.couleur.hex ? 0 : 1) + Math.abs(x.prix - p.prix) / (p.prix || 1) + (x.type === p.type ? 0 : 0.5);
  return etat.produits.filter(proche).sort((a, b) => ecart(a) - ecart(b)).slice(0, max);
}

function feuilleProduit(p) {
  if (p.epuisee) {
    const r = remplacantes(p);
    ouvrirFeuille(`<div class="scene" style="min-height:160px">${visuel(p, 80)}</div>
      <h2 id="feuille-titre" style="font:600 26px/1.1 var(--titre)">${esc(p.nom)}</h2>
      <p><span class="badge epuisee" style="position:static">Épuisée</span> Cette pièce n'est plus proposée par ${esc(p.enseigne)}. Ourlet en a gardé la fiche pour toi.</p>
      ${r.length ? `<h3>Pièces qui la remplacent</h3><div class="grille-produits">${r.map(carteProduit).join('')}</div>` : '<p class="vide">Pas de remplaçante proche pour l\'instant.</p>'}`);
    return;
  }
  const { affilie } = lienSortant(p);
  const href = lienProduit(p, 'produit');
  ouvrirFeuille(`
    <div class="scene" style="min-height:180px">${visuel(p, 90)}</div>
    <h2 id="feuille-titre" style="font:600 26px/1.1 var(--titre)">${esc(p.nom)}</h2>
    <p class="meta">${esc(attributs(p))} · ${esc(p.couleur.nom)}</p>
    <p><strong>${euros(p.prix)}</strong>${p.prixAvant ? `<span class="barre">${euros(p.prixAvant)}</span> <span class="eco">−${pct(p)} %</span>` : ''} · ${esc(p.enseigne)}</p>
    ${p.etat === 'occasion' ? '<p><span class="badge occasion" style="position:static">Occasion</span> Pièce de seconde main : vérifie l\'état décrit par le vendeur.</p>' : ''}
    ${blocTaille(p)}
    ${p.livraison?.options?.length && p.livraison.options.some(o => o.prix != null || o.max) ? `<div class="colonne" style="gap:4px"><strong>Livraison</strong>${p.livraison.options.map(o => `<span class="meta">${esc(nomMode(o.mode))} : ${o.prix == null ? 'prix à vérifier' : o.prix === 0 ? 'offerte' : euros(o.prix)}${o.max ? ` · ${esc(texteDelai(o.min, o.max))}` : ''}</span>`).join('')}${p.livraison.gratuitDes ? `<span class="meta">Offerte dès ${euros(p.livraison.gratuitDes)} d'achat chez ${esc(p.enseigne)}</span>` : ''}</div>` : '<p class="meta">Livraison : conditions à voir sur le site du vendeur.</p>'}
    ${p.confiance != null && p.confiance < 0.7 ? '<p class="meta">Longueur ou manches devinées depuis le titre : vérifie sur la fiche de l\'enseigne.</p>' : ''}
    ${href ? `<a class="bouton" href="${esc(href)}" target="_blank" rel="noopener sponsored">Voir chez ${esc(p.enseigne)}</a><p class="note">S'ouvre dans un nouvel onglet : tu y retrouves ton compte si tu es déjà connectée, et Ourlet reste ouvert ici.${affilie ? ' Lien affilié, sans surcoût pour toi.' : ''}</p>`
      : '<p class="vide">Produit de démonstration : le lien vers l\'enseigne arrivera avec les sources réelles.</p>'}`);
}

function feuilleAlternatives(index) {
  const t = etat.tenueOuverte;
  const alts = alternatives(t, index, etat.produits, etat.prefs);
  ouvrirFeuille(`
    <h2 id="feuille-titre">Remplacer « ${esc(t.pieces[index].nom)} »</h2>
    ${alts.length ? alts.map((a, i) => {
      const x = a.pieces[index], d = a.total - t.total;
      return `<button class="piece" style="border:0;text-align:left;color:inherit" data-action="remplacer" data-alt="${i}" data-index="${index}">
        <div class="mini">${visuel(x, 42)}</div>
        <div class="infos"><strong style="font-weight:500">${esc(x.nom)}</strong><span class="meta">${esc(a.couleurs.accord)} · ${esc(x.enseigne)}</span>
        <span><strong>${euros(x.prix)}</strong> <span class="meta">(${d >= 0 ? '+' : '−'}${euros(Math.abs(d))} sur la tenue)</span></span></div></button>`;
    }).join('') : '<p class="vide">Aucune autre pièce ne garde la tenue dans le budget et le niveau de couverture.</p>'}`);
  feuille._alts = alts;
}

function feuilleAchat() {
  const t = etat.tenueOuverte;
  ouvrirFeuille(`<h2 id="feuille-titre">Les pièces de « ${esc(t.nom)} »</h2>
    ${t.pieces.map(p => {
      const href = lienProduit(p, 'tenue');
      if (p.source === 'garderobe') return `<div class="piece"><div class="mini">${visuel(p, 42)}</div><div class="infos"><strong style="font-weight:500">${esc(p.nom)}</strong><span class="meta">Déjà dans ta garde-robe</span></div></div>`;
      const taille = tailleTexte(p), achete = (etat.prefs.achats ?? []).includes(p.id);
      return `<div class="piece${achete ? ' achete' : ''}"><div class="mini">${visuel(p, 42)}</div><div class="infos"><strong style="font-weight:500">${esc(p.nom)}</strong><span class="meta">${euros(p.prix)} · ${esc(p.enseigne)}</span>
        ${taille && taille !== 'Unique' ? `<span class="taille">Prends le <strong>${esc(taille)}</strong>${p.tailles ? ` <span class="meta">(existe ${esc(plageTailles(p))})</span>` : ''}</span>` : ''}
        <label class="case-achat"><input type="checkbox" data-achat="${esc(p.id)}" ${achete ? 'checked' : ''}> Acheté</label></div>
        ${href ? `<a class="lien" href="${esc(href)}" target="_blank" rel="noopener sponsored">Ouvrir</a>` : '<span class="meta">Démo</span>'}</div>`;
    }).join('')}
    ${(etat.prefs.achats ?? []).length ? '' : '<p class="meta">Coche « Acheté » au fur et à mesure : tu sais où tu en es, et ça reste sur cet appareil.</p>'}
    <p class="note">Liens affiliés : Ourlet touche une commission, sans surcoût pour toi.</p>`);
}

// ——— Routage ———
const VUES = { capsule: vueCapsule, accueil: vueAccueil, styliste: vueStyliste, tenue: vueTenue, chercher: vueChercher, favoris: vueFavoris, profil: vueProfil };

function appliquerDecor() { document.documentElement.dataset.decor = etat.prefs.decor === 'lin' ? 'lin' : 'nuits'; }

function afficher() {
  appliquerDecor();
  let nom = location.hash.slice(1);
  if (!etat.prefs.accueilVu && !['profil', 'styliste'].includes(nom)) nom = 'profil';
  if (!VUES[nom]) nom = 'accueil';
  vue.innerHTML = VUES[nom]();
  const actif = ['tenue', 'capsule'].includes(nom) ? 'accueil' : nom;
  document.querySelectorAll('nav.onglets a').forEach(a => {
    if (a.dataset.vue === actif) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  window.scrollTo({ top: 0 });
}

function aller(nom) {
  if (location.hash.slice(1) === nom) afficher(); else location.hash = nom;
}

// ——— Événements ———
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action;
  const p = etat.prefs;
  if (a === 'ouvrir-tenue') { etat.tenueOuverte = trouverTenue(el.dataset.id); aller('tenue'); }
  else if (a === 'retour') history.length > 1 ? history.back() : aller('accueil');
  else if (a === 'fav-tenue') {
    const t = etat.tenueOuverte;
    p.favoris.tenues = favTenue(t.id) ? p.favoris.tenues.filter(f => f.id !== t.id) : [...p.favoris.tenues, { id: t.id, ids: t.pieces.map(x => x.id) }];
    garderCopies(t.pieces); sauver(); afficher(); toast(favTenue(t.id) ? 'Tenue ajoutée aux favoris' : 'Tenue retirée des favoris');
  }
  else if (a === 'fav-produit') {
    const id = el.dataset.id;
    p.favoris.produits = favProduit(id) ? p.favoris.produits.filter(x => x !== id) : [...p.favoris.produits, id];
    const piece = retrouver(id); garderCopies(piece ? [piece] : []); sauver();
    el.setAttribute('aria-pressed', favProduit(id)); el.innerHTML = COEUR(favProduit(id));
    el.setAttribute('aria-label', favProduit(id) ? 'Retirer des favoris' : 'Ajouter aux favoris');
  }
  else if (a === 'produit') feuilleProduit(retrouver(el.dataset.id));
  else if (a === 'changer') feuilleAlternatives(+el.dataset.index);
  else if (a === 'remplacer') { etat.tenueOuverte = feuille._alts[+el.dataset.alt]; feuille.close(); afficher(); }
  else if (a === 'acheter') feuilleAchat();
  else if (a === 'fermer') feuille.close();
  else if (a === 'suggestion') envoyer(el.textContent);
  else if (a === 'categorie') { etat.recherche.categorie = el.dataset.cat; majRecherche(); }
  else if (a === 'promo') { etat.recherche.promo = !etat.recherche.promo; majRecherche(); }
  else if (a === 'voir-promos') { etat.recherche = { q: '', categorie: '', promo: true, max: 0 }; }
  else if (a === 'sans-max') { etat.recherche.max = 0; majRecherche(); }
  else if (a === 'voir-essentiels') { etat.recherche = { q: '', categorie: '', promo: false, max: etat.prefs.budget }; }
  else if (a === 'voir-reels') { etat.recherche = { q: '', categorie: '', promo: false, max: 0 }; }
  else if (a === 'ajouter-boutique') {
    const champ = $('#autre-boutique'), d = normaliserDomaine(champ.value);
    if (!d) { toast('Écris l\'adresse du site, par exemple maboutique.fr'); return; }
    if (!p.boutiques.includes(d)) p.boutiques = [...p.boutiques, d].slice(0, 20);
    sauver(); recalculer(); afficher(); toast(`${boutiqueDe(d).nom} ajoutée à tes boutiques`);
    document.querySelector('#autre-boutique')?.scrollIntoView({ block: 'center' });
  }
  else if (a === 'oublier-saison') { p.saison = ''; p.saisonJusquau = null; sauver(); recalculer(); afficher(); }
  else if (a === 'oublier-envie') { p.envie = null; sauver(); recalculer(); afficher(); }
  else if (a === 'occasion') { p.occasion = el.dataset.id; sauver(); recalculer(); afficher(); }
  else if (a === 'proche') {
    const x = etat.diagnostic?.proches[+el.dataset.i];
    if (!x) return;
    Object.assign(p, structuredClone(x.reglage)); sauver(); recalculer(); afficher(); toast(`Réglage changé : ${x.texte}`);
  }
  else if (a === 'ajouter-exclusion') {
    const champ = $('#exclusion'), mots = champ.value.toLowerCase().split(/[,;]/).map(x => x.trim().replace(/s$/, '')).filter(x => x.length >= 3 && x.length <= 30);
    if (!mots.length) return;
    p.exclusions = [...new Set([...(p.exclusions ?? []), ...mots])].slice(-12); sauver(); recalculer(); rafraichirProfil();
  }
  else if (a === 'retirer-exclusion') { p.exclusions = (p.exclusions ?? []).filter(x => x !== el.dataset.mot); sauver(); recalculer(); rafraichirProfil(); }
  else if (a === 'ajouter-garde') {
    const v = $('#garde-cat').value, couleur = $('#garde-couleur').value;
    const nom = { bas: 'jupe', 'bas-p': 'pantalon', robe: 'robe', haut: 'haut', gilet: 'gilet', manteau: 'manteau', accessoire: 'foulard' }[v];
    const piece = pieceGarderobe({ categorie: v === 'bas-p' ? 'bas' : v, nom, couleur });
    if (!piece) return;
    if (piece.categorie === 'accessoire') piece.type = 'foulard';
    if (!(p.garderobe ?? []).some(g => g.id === piece.id)) p.garderobe = [...(p.garderobe ?? []), piece].slice(-12);
    sauver(); recalculer(); rafraichirProfil(); toast(`${piece.nom} ajouté${['robe', 'jupe'].includes(nom) ? 'e' : ''} à ta garde-robe`);
  }
  else if (a === 'retirer-garde') { p.garderobe = (p.garderobe ?? []).filter(g => g.id !== el.dataset.id); sauver(); recalculer(); rafraichirProfil(); }
  else if (a === 'eviter') {
    const h = el.dataset.hex;
    p.couleursEvitees = p.couleursEvitees.includes(h) ? p.couleursEvitees.filter(x => x !== h) : [...p.couleursEvitees, h];
    el.setAttribute('aria-pressed', p.couleursEvitees.includes(h)); sauver(); recalculer();
  }
  else if (a === 'effacer') {
    stockage.effacer(); etat.prefs = stockage.lire(); recalculer(); afficher(); toast('Tes données ont été effacées de cet appareil');
  }
});

// Réaffiche le profil en gardant ouverts les plis et la position de lecture.
function rafraichirProfil() {
  const ouverts = [...document.querySelectorAll('details.pli')].map(d => d.open), y = scrollY;
  afficher();
  document.querySelectorAll('details.pli').forEach((d, i) => { d.open = ouverts[i] ?? false; });
  scrollTo({ top: y });
}

function majRecherche() {
  document.querySelectorAll('[data-action=categorie]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === etat.recherche.categorie));
  document.querySelector('[data-action=promo]')?.setAttribute('aria-pressed', etat.recherche.promo);
  $('#resultats').innerHTML = resultats();
  claude?.snapshot?.(() => ({ recherche: etat.recherche }));
}

document.addEventListener('input', e => {
  const p = etat.prefs, t = e.target;
  if (t.id === 'q') { etat.recherche.q = t.value; majRecherche(); }
  else if (t.id === 'prenom') { p.prenom = t.value.slice(0, 40); sauver(); }
  else if (t.id === 'budget') { p.budget = +t.value; $('#budget-val').textContent = euros(p.budget); sauver(); }
  else if (t.id?.startsWith('mesure-')) {
    const c = CHAMPS.find(x => `mesure-${x.id}` === t.id), v = parseFloat(t.value);
    p.mesures[c.id] = Number.isFinite(v) && v >= c.min && v <= c.max ? v : null;
    t.setAttribute('aria-invalid', String(t.value !== '' && p.mesures[c.id] === null));
    sauver(); $('#resume-taille').innerHTML = resumeTaille();
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'foulard') { etat.prefs.foulard = t.value; sauver(); }
  if (t.name === 'etatProduit') { etat.prefs.etatProduit = t.value; sauver(); recalculer(); }
  if (t.name === 'delaiMax') { etat.prefs.livraison = { ...etat.prefs.livraison, delaiMax: +t.value }; sauver(); recalculer(); }
  if (t.name === 'mode') {
    const modes = [...document.querySelectorAll('input[name=mode]:checked')].map(x => x.value);
    if (!modes.length) { t.checked = true; toast('Garde au moins un mode de livraison'); return; }
    etat.prefs.livraison = { ...etat.prefs.livraison, modes }; sauver(); recalculer();
  }
  if (t.name === 'boutique') {
    etat.prefs.boutiques = [...document.querySelectorAll('input[name=boutique]:checked')].map(x => x.value);
    sauver(); recalculer();
  }
  if (t.dataset?.achat) {
    const id = t.dataset.achat;
    etat.prefs.achats = t.checked ? [...new Set([...(etat.prefs.achats ?? []), id])] : (etat.prefs.achats ?? []).filter(x => x !== id);
    t.closest('.piece')?.classList.toggle('achete', t.checked); sauver();
  }
  if (t.name === 'saison') { etat.prefs.saison = t.value; etat.prefs.saisonJusquau = null; sauver(); recalculer(); }
  if (t.name === 'decor') { etat.prefs.decor = t.value; sauver(); appliquerDecor(); }
  if (t.name === 'zone') {
    // Cases cochées à la main : un niveau si elles y correspondent, sinon « à la carte ».
    const zones = [...document.querySelectorAll('input[name=zone]:checked')].map(x => x.value);
    const niveau = Object.entries(ZONES_NIVEAU).find(([, z]) => z.length === zones.length && z.every(x => zones.includes(x)))?.[0];
    etat.prefs.couverture = niveau ?? 'carte'; etat.prefs.zones = niveau ? [] : zones;
    document.getElementById(`couv-${etat.prefs.couverture}`).checked = true;
    sauver(); recalculer();
  }
  if (t.name === 'metal') { etat.prefs.metal = t.value; sauver(); recalculer(); }
  if (t.name === 'coupe') { etat.prefs.coupes = [...document.querySelectorAll('input[name=coupe]:checked')].map(x => x.value); sauver(); recalculer(); $('#resume-taille') && ($('#resume-taille').innerHTML = resumeTaille()); }
  if (t.id === 'accessoires') { etat.prefs.accessoiresInclus = t.checked; sauver(); recalculer(); }
  if (t.id === 'taille-fr') { etat.prefs.tailleFr = t.value ? +t.value : null; sauver(); recalculer(); }
  if (t.id === 'frais-inclus') { etat.prefs.livraison = { ...etat.prefs.livraison, fraisInclus: t.checked }; sauver(); recalculer(); }
  if (['profil', 'couverture', 'occasion'].includes(t.name)) {
    // « À la carte » part des zones du niveau actuel : rien ne change tant qu'elle ne décoche rien.
    if (t.name === 'couverture' && t.value === 'carte') etat.prefs.zones = zonesDe(etat.prefs);
    etat.prefs[t.name] = t.value;
    if (t.name === 'profil') {
      // Le profil propose un niveau de couverture par défaut, que l'on peut ensuite changer.
      etat.prefs.couverture = PROFILS.find(x => x.id === t.value).couverture;
      document.getElementById(`couv-${etat.prefs.couverture}`).checked = true;
    }
    if (t.name !== 'occasion') document.querySelectorAll('input[name=zone]').forEach(x => { x.checked = zonesDe(etat.prefs).includes(x.value); });
    sauver(); recalculer();
  }
  if (t.id === 'budget') recalculer();
});

document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'form-chat') { const m = $('#message'); const v = m.value; m.value = ''; envoyer(v); return; }
  if (e.target.id === 'form-profil') { etat.prefs.accueilVu = true; sauver(); recalculer(); aller('accueil'); }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'exclusion') { e.preventDefault(); document.querySelector('[data-action=ajouter-exclusion]')?.click(); }
  if (e.key === 'Enter' && e.target.id === 'autre-boutique') { e.preventDefault(); document.querySelector('[data-action=ajouter-boutique]')?.click(); }
});

feuille.addEventListener('click', e => { if (e.target === feuille) feuille.close(); });
addEventListener('hashchange', afficher);

// ——— Démarrage ———
async function demarrer(donnees = {}) {
  if (donnees.recherche) etat.recherche = donnees.recherche;
  // Envie de seconde main : on le demande aussi aux sources réelles.
  const r = await chargerProduits(etat.prefs.etatProduit === 'occasion' ? { requete: 'robe longue femme occasion' } : {});
  Object.assign(etat, { produits: r.produits, sources: r.sources, mode: r.mode, serveur: r.serveur });
  recalculer();
  afficher();
}
claude?.ready ? claude.ready(demarrer) : demarrer(claude?.data ?? {});
