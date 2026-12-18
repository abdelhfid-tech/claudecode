// Styliste virtuelle : comprend une demande en langage naturel, la traduit en réglages
// (profil, couverture, budget, occasion, couleurs, recherche), puis l'app compose les tenues.
// Trois moteurs, du meilleur au plus simple :
//   1. le serveur Ourlet (/api/styliste), qui interroge Claude ;
//   2. Claude directement depuis la page quand elle est ouverte dans Claude (démo) ;
//   3. un interprète local à base de mots-clés, qui marche partout et sans réseau.
// La conversation n'est jamais enregistrée : elle vit en mémoire le temps de la visite.

import { PROFILS, COUVERTURES, OCCASIONS, ZONES, ZONES_NIVEAU, zonesDe } from './regles.js';
import { NUANCIER, couleurDepuisTexte } from './couleurs.js';
import { SAISONS, saisonDepuisTexte, destinationConnue, COUPES } from './contexte.js';

const CATEGORIES = ['robe', 'haut', 'bas', 'gilet', 'manteau', 'kimono', 'accessoire', 'chaussures', 'ensemble', 'maillot'];

export const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['reponse', 'hors_sujet', 'reglages', 'recherche', 'ouvrir'],
  properties: {
    ouvrir: { type: 'string', enum: ['', 'capsule'], description: 'capsule si elle demande une capsule, une garde-robe pour la rentrée ou pour toute la semaine ; vide sinon.' },
    reponse: { type: 'string', description: 'Réponse à l\'utilisatrice, en français, tutoiement, 1 à 3 phrases.' },
    hors_sujet: { type: 'boolean' },
    reglages: {
      type: 'object',
      additionalProperties: false,
      required: ['profil', 'couverture', 'zones', 'coupes', 'budget', 'occasion', 'couleurs_souhaitees', 'couleurs_evitees', 'etat', 'delai_max_jours', 'taille_fr', 'hauteur_cm', 'pieces_exclues', 'pieces_possedees', 'saison', 'metal', 'foulard', 'confort', 'entretien_facile'],
      properties: {
        profil: { type: 'string', enum: ['', ...PROFILS.map(p => p.id)] },
        couverture: { type: 'string', enum: ['', ...COUVERTURES.map(c => c.id)] },
        coupes: { type: 'array', items: { type: 'string', enum: COUPES.map(c => c.id) }, description: 'Seulement si elle dit elle-même être enceinte (grossesse) ou allaiter (allaitement) ; vide sinon. Ne pose jamais la question.' },
        zones: { type: 'array', items: { type: 'string', enum: ZONES.map(z => z.id) }, description: 'Ce qu\'elle dit vouloir couvrir (« je ne montre pas mes bras » → bras ; « coudes couverts » → coudes ; « que des jupes » → jupes) ; vide sinon.' },
        budget: { type: 'number', description: 'Budget maximum de la tenue en euros, 0 si non précisé.' },
        occasion: { type: 'string', enum: ['', ...OCCASIONS.map(o => o.id)] },
        couleurs_souhaitees: { type: 'array', items: { type: 'string' } },
        couleurs_evitees: { type: 'array', items: { type: 'string' } },
        etat: { type: 'string', enum: ['', 'tous', 'neuf', 'occasion'], description: 'Neuf, occasion (seconde main) ou les deux ; vide si non précisé.' },
        delai_max_jours: { type: 'number', description: 'Délai de livraison maximum souhaité en jours ouvrés, 0 si non précisé.' },
        saison: { type: 'string', enum: ['', ...Object.keys(SAISONS)], description: 'Saison de l\'événement ou du voyage si elle diffère d\'aujourd\'hui (« en août », « il fera chaud »), vide sinon.' },
        metal: { type: 'string', enum: ['', 'or', 'argent'], description: 'Bijoux qu\'elle porte : or (dorés) ou argent ; vide si non précisé. Ne mets pas « doré » dans les couleurs pour ça.' },
        foulard: { type: 'string', enum: ['', 'cou', 'tete'], description: 'Où elle porte le foulard si elle le dit (« je porte le voile » → tete), vide sinon.' },
        confort: { type: 'boolean', description: 'Elle veut du confortable (coupes amples, chaussures plates).' },
        entretien_facile: { type: 'boolean', description: 'Sans repassage, lavable en machine.' },
        taille_fr: { type: 'number', description: 'Taille française qu\'elle dit porter (34 à 60), 0 si non précisé.' },
        hauteur_cm: { type: 'number', description: 'Sa hauteur en cm si elle la donne (1m76 → 176), 0 sinon.' },
        pieces_exclues: { type: 'array', items: { type: 'string' }, description: 'Pièces qu\'elle ne porte pas, au singulier : legging, jean, jupe…' },
        pieces_possedees: {
          type: 'array', description: 'Pièces qu\'elle a déjà et veut assortir (« j\'ai une jupe marine »).',
          items: { type: 'object', additionalProperties: false, required: ['categorie', 'nom', 'couleur'], properties: {
            categorie: { type: 'string', enum: CATEGORIES }, nom: { type: 'string' }, couleur: { type: 'string' },
          } },
        },
      },
    },
    recherche: {
      type: 'object',
      additionalProperties: false,
      required: ['categorie', 'texte'],
      properties: {
        categorie: { type: 'string', enum: ['', ...CATEGORIES] },
        texte: { type: 'string', description: 'Mots à chercher dans le catalogue, vide sinon.' },
      },
    },
  },
};

export function consigne(prefs) {
  return `Tu es la styliste d'Ourlet, une app française de mode pudique et élégante, ouverte à toutes.
Tu aides à composer des tenues couvrantes, aux couleurs bien accordées, dans un budget, avec les promos du moment.

Ce que tu fais :
- Tu traduis la demande en réglages. L'app compose ensuite les tenues elle-même à partir du catalogue : tu ne cites jamais de produit, de marque ni de prix inventés.
- Profils possibles : ${PROFILS.map(p => `${p.id} (${p.resume})`).join(' ; ')}.
- Couverture : couvrant (manches 3/4, sous le genou) ou tres-couvrant (manches longues, chevilles, ample). Chaque femme couvre ce qu'elle veut : quand elle nomme des parties (bras, coudes, épaules, décolleté, genoux, jambes, jupes seulement, silhouette), remplis zones et laisse couverture vide. Zones : ${ZONES.map(z => `${z.id} (${z.detail})`).join(' ; ')}.
- « Je n'aime pas montrer mes bras » est une préférence de style, pas une peine : règle les zones sans consoler.
- Occasions : ${OCCASIONS.map(o => `${o.id} (${o.nom.toLowerCase()})`).join(', ')}. Mariage, baptême, communion, bar-mitsva, fiançailles ou réception : ceremonie. Dîner, restaurant, soirée d'entreprise, pot de départ : soiree. Enterrement : obseques (tons sombres). Repas de fête en famille : famille.
- Capsule : si elle demande une capsule, une garde-robe pour la rentrée ou pour toute la semaine, mets ouvrir à capsule.
- Voyage : la saison est celle du pays ce mois-là (Inde en mars ou Maroc en août : ete), pas celle de la France.
- Couverture : ne la baisse jamais (de tres-couvrant à couvrant) sans demande explicite ; « couvrante » ne veut pas dire moins couvrant.
- Saison : si l'événement ou le voyage tombe à une autre saison (« au Maroc en août »), remplis saison.
- Recherche : dans recherche.texte, mets les mots de la pièce demandée (« robe longue habillée », « tailleur pantalon »).
- Taille, hauteur, pièces refusées (« pas de legging ») et pièces qu'elle possède déjà (« j'ai une jupe marine ») : reporte-les dans les champs prévus.
- Couleurs : utilise des noms simples en français (sauge, bleu marine, prune, terracotta, beige…).
- Neuf ou occasion : etat vaut neuf, occasion (seconde main, vintage) ou tous.
- Livraison : si la personne a une échéance (« pour samedi », « vite », « demain »), donne delai_max_jours en jours ouvrés à partir d'aujourd'hui (${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}). L'app ne garde alors que les pièces livrées à temps et compte les frais de port dans le budget.
- Ne change que ce que la demande précise ; laisse vide ou à 0 le reste.
- Ta réponse explique en une à trois phrases ce que tu as compris et donne un conseil adapté à l'occasion (sobriété et tons sombres pour des obsèques, lumière pour une cérémonie, praticité pour le travail, légèreté en voyage). Pas de « couleur forte » si la palette est sombre ou le profil sobre.
- Quand tu règles des zones, écris « je couvre tes bras », « tes épaules et tes genoux ».
- Si elle dit elle-même être enceinte ou allaiter, remplis coupes et dis-lui qu'elle peut les décocher dans son profil.

Limites :
- Tu ne parles que de mode, de couleurs, de tailles et d'achats de vêtements. Pour tout autre sujet, mets hors_sujet à true et ramène poliment la conversation vers les tenues.
- Tu ne demandes jamais la religion, les convictions, la santé ni l'origine de la personne, et tu ne les reprends pas dans ta réponse même si elle les mentionne : tu parles seulement de style et de niveau de couverture. Si elle évoque ses convictions, ce n'est pas hors sujet : réponds avec chaleur en proposant le niveau très couvrant, sans nommer de religion.
- Si elle commence à porter le foulard sur la tête, mets foulard à tete et donne trois repères concrets (foulard en jersey neutre, col montant ou rond, foulard accordé à une couleur de la tenue), sans rien dire de ses raisons.
- Si elle parle de son corps avec peine (« je suis grosse, rien ne me va »), réponds avec douceur, sans jugement ni conseil de régime : propose des coupes fluides ou portefeuille et l'ajout facultatif de ses mensurations dans son profil.
- Tu tutoies, tu restes chaleureuse et brève, sans emoji.

Réglages actuels : profil ${prefs.profil}, couverture ${prefs.couverture}${prefs.couverture === 'carte' ? ` (${(prefs.zones ?? []).join(', ')})` : ''}, budget ${prefs.budget} €, occasion ${prefs.occasion}, ${prefs.etatProduit === 'occasion' ? 'occasion seulement' : prefs.etatProduit === 'neuf' ? 'neuf seulement' : 'neuf et occasion'}, livraison ${prefs.livraison?.delaiMax ? `sous ${prefs.livraison.delaiMax} jours` : 'sans délai imposé'}.`;
}

/** Applique la réponse de la styliste aux préférences. Renvoie { prefs, recherche, changements[] }. */
// « moins couvrant », « manches 3/4 ça va » : seule façon d'assouplir la couverture.
const ASSOUPLIR = /couvrant,? (?:ça|ca|cela) (?:suffit|ira|va)|couvrant suffit|moins couvran|un peu moins|manches? (?:3\/4|trois[- ]quarts?)|sous le genou[^.]{0,8}(?:ça|ca) (?:va|me va|suffit)|pas besoin de tr[eè]s couvrant|juste couvrant|pas forcément tr[eè]s couvrant/;
const RANG_COUV = { carte: -1, couvrant: 0, 'tres-couvrant': 1 };
const NOM_ZONE = id => ZONES.find(z => z.id === id)?.nom.toLowerCase();
// « je couvre tes bras, tes épaules et tes genoux »
const TES_ZONES = { bras: 'tes bras', coudes: 'tes coudes', epaules: 'tes épaules', decollete: 'ton décolleté', genoux: 'tes genoux', jambes: 'tes jambes', jupes: 'des jupes et des robes seulement', formes: 'sans coupe moulante' };
export const zonesEnPhrase = zones => { const l = zones.map(z => TES_ZONES[z]).filter(Boolean); return l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0] ?? ''; };
// Conseil selon l'occasion et la palette, plutôt qu'une phrase unique.
export function conseilOccasion(occasion, { profil = '', sombre = false } = {}) {
  const c = {
    obseques: 'Reste sur une seule teinte sombre, des matières mates et des lignes simples : la sobriété fait l\'élégance.',
    ceremonie: 'Une matière qui accroche la lumière (satin, crêpe) et un accessoire doré ou argenté suffisent à faire la différence.',
    soiree: 'Une pièce habillée avec une autre plus simple : chic sans en faire trop.',
    famille: 'Une couleur gaie et des matières confortables pour être à l\'aise toute la journée.',
    travail: 'Des pièces qui se repassent peu et se combinent entre elles : tu gagnes du temps chaque matin.',
    entretien: 'Des tons neutres et une coupe nette : on retient ce que tu dis, pas ta tenue.',
    vacances: 'Des matières légères qui sèchent vite et une couche fine pour le soir.',
    sport: 'Des matières respirantes et une coupe qui laisse bouger.',
    piscine: 'Un tissu qui sèche vite et une couche légère pour la sortie de bain.',
  }[occasion];
  if (c) return c;
  return sombre || profil === 'sobre' ? 'Un camaïeu de neutres, et une seule matière qui change, suffit à donner du relief.' : 'Pour un rendu élégant, garde une couleur forte et entoure-la de neutres.';
}

export function appliquer(prefs, r, texte = '') {
  const g = r.reglages ?? {};
  const p = { ...prefs };
  const changements = [];
  const peutAssouplir = ASSOUPLIR.test(String(texte).toLowerCase());
  const plusSouple = c => RANG_COUV[c] < RANG_COUV[p.couverture] && !peutAssouplir;
  if (PROFILS.some(x => x.id === g.profil) && g.profil !== p.profil) {
    p.profil = g.profil; changements.push(`profil ${PROFILS.find(x => x.id === g.profil).nom}`);
    const defaut = PROFILS.find(x => x.id === g.profil).couverture;
    if (!g.couverture && !plusSouple(defaut)) p.couverture = defaut;
  }
  // Un niveau nommé (« un peu moins couvrant ») l'emporte quand les zones dites en font partie.
  const zones = (g.zones ?? []).filter(z => ZONES.some(x => x.id === z) && !(ZONES_NIVEAU[g.couverture] ?? []).includes(z));
  const coupes = (g.coupes ?? []).filter(c => COUPES.some(x => x.id === c) && !(p.coupes ?? []).includes(c));
  if (coupes.length) { p.coupes = [...(p.coupes ?? []), ...coupes]; changements.push(`coupes ${coupes.join(' et ')} (à décocher dans ton profil si besoin)`); }
  if (zones.length) {
    // Au niveau de base, ce qu'elle nomme définit sa couverture ; au-delà, on ajoute sans jamais retirer.
    const actuelles = zonesDe(p);
    const remplace = p.couverture === 'couvrant' || peutAssouplir;
    const nouvelles = [...new Set(remplace ? zones : [...actuelles, ...zones])];
    const niveau = Object.entries(ZONES_NIVEAU).find(([, z]) => z.length === nouvelles.length && z.every(x => nouvelles.includes(x)))?.[0];
    if (nouvelles.sort().join() !== [...actuelles].sort().join()) {
      p.couverture = niveau ?? 'carte'; p.zones = niveau ? [] : nouvelles;
      changements.push(`tu couvres : ${nouvelles.map(NOM_ZONE).join(', ')}`);
    }
  } else if (COUVERTURES.some(x => x.id === g.couverture) && g.couverture !== 'carte' && g.couverture !== p.couverture && !plusSouple(g.couverture)) {
    p.couverture = g.couverture; p.zones = []; changements.push(COUVERTURES.find(x => x.id === g.couverture).nom.toLowerCase());
  }
  if (g.budget >= 20 && g.budget <= 2000 && g.budget !== p.budget) { p.budget = Math.round(g.budget); changements.push(`budget ${p.budget} €`); }
  if (OCCASIONS.some(x => x.id === g.occasion) && g.occasion !== p.occasion) {
    p.occasion = g.occasion; changements.push(`occasion ${OCCASIONS.find(x => x.id === g.occasion).nom.toLowerCase()}`);
  }
  // Saison et envie données à la styliste : valables 30 jours (ou jusqu'à l'événement s'il a une date).
  const expire = jours => new Date(Date.now() + jours * 864e5).toISOString().slice(0, 10);
  const echeance = expire(g.delai_max_jours >= 1 ? Math.min(30, Math.ceil(g.delai_max_jours * 7 / 5) + 1) : 30);
  if (SAISONS[g.saison] && g.saison !== p.saison) { p.saison = g.saison; p.saisonJusquau = expire(30); changements.push(`saison ${SAISONS[g.saison].toLowerCase()}`); }
  if (['cou', 'tete'].includes(g.foulard) && g.foulard !== p.foulard) { p.foulard = g.foulard; changements.push(g.foulard === 'tete' ? 'foulard sur la tête' : 'foulard au cou'); }
  if (g.confort && !p.confort) { p.confort = true; changements.push('confortable'); }
  if (g.entretien_facile && !p.entretienFacile) { p.entretienFacile = true; changements.push('entretien facile'); }
  if (['or', 'argent'].includes(g.metal) && g.metal !== p.metal) { p.metal = g.metal; changements.push(`bijoux ${g.metal === 'or' ? 'dorés' : 'argentés'}`); }
  const hex = noms => (noms ?? []).map(n => couleurDepuisTexte(` ${n} `)?.hex).filter(Boolean);
  // Couleurs des pièces qu'elle possède, et doré / argent quand ce sont ses bijoux : pas des envies de couleur.
  const dejaLa = new Set(hex((g.pieces_possedees ?? []).map(x => x.couleur)));
  if (g.metal) for (const h of hex(['doré', 'argent'])) dejaLa.add(h);
  g.couleurs_souhaitees = (g.couleurs_souhaitees ?? []).filter(n => !dejaLa.has(couleurDepuisTexte(` ${n} `)?.hex));
  const voulues = hex(g.couleurs_souhaitees), evitees = hex(g.couleurs_evitees);
  if (voulues.length && voulues.join() !== (p.couleursPreferees ?? []).join()) { p.couleursPreferees = voulues; changements.push(`couleurs : ${g.couleurs_souhaitees.join(', ')}`); }
  if (evitees.some(h => !(p.couleursEvitees ?? []).includes(h))) { p.couleursEvitees = [...new Set([...(p.couleursEvitees ?? []), ...evitees])]; changements.push(`sans ${g.couleurs_evitees.join(', ')}`); }
  if (['tous', 'neuf', 'occasion'].includes(g.etat) && g.etat !== (p.etatProduit ?? 'tous')) {
    p.etatProduit = g.etat; changements.push({ tous: 'neuf et occasion', neuf: 'neuf seulement', occasion: 'occasion seulement' }[g.etat]);
  }
  if (g.delai_max_jours >= 1 && g.delai_max_jours <= 30 && g.delai_max_jours !== p.livraison?.delaiMax) {
    p.livraison = { ...(p.livraison ?? {}), delaiMax: Math.round(g.delai_max_jours) };
    changements.push(`livraison sous ${p.livraison.delaiMax} jour${p.livraison.delaiMax > 1 ? 's' : ''}`);
  }
  if (g.taille_fr >= 32 && g.taille_fr <= 60 && g.taille_fr !== p.tailleFr) {
    p.tailleFr = Math.round(g.taille_fr / 2) * 2; changements.push(`taille ${p.tailleFr}`);
  }
  if (g.hauteur_cm >= 140 && g.hauteur_cm <= 200 && g.hauteur_cm !== p.mesures?.hauteur) {
    p.mesures = { ...(p.mesures ?? {}), hauteur: Math.round(g.hauteur_cm) }; changements.push(`hauteur ${p.mesures.hauteur} cm`);
  }
  const exclues = (g.pieces_exclues ?? []).map(x => String(x).toLowerCase().trim()).filter(x => x.length >= 3 && x.length <= 30);
  const nouvelles = exclues.filter(x => !(p.exclusions ?? []).includes(x));
  if (nouvelles.length) { p.exclusions = [...(p.exclusions ?? []), ...nouvelles].slice(-12); changements.push(`sans ${nouvelles.join(', ')}`); }
  for (const x of (g.pieces_possedees ?? []).slice(0, 3)) {
    const piece = pieceGarderobe(x);
    if (piece && !(p.garderobe ?? []).some(y => y.nom === piece.nom)) {
      p.garderobe = [...(p.garderobe ?? []), piece].slice(-12); changements.push(`« ${piece.nom} » dans ta garde-robe`);
    }
  }
  // Ce qu'elle a demandé passe en tête des tenues ; une nouvelle demande remplace l'ancienne.
  const envie = { categorie: CATEGORIES.includes(r.recherche?.categorie) ? r.recherche.categorie : '', texte: String(r.recherche?.texte ?? '').slice(0, 60), jusquau: echeance };
  // Les pièces refusées (« jamais de pantalon ») ne passent pas en tête.
  envie.texte = envie.texte.split(/\s+/).filter(m => !(p.exclusions ?? []).some(x => m.toLowerCase().startsWith(x))).join(' ');
  if (!PIECE.test(envie.texte.toLowerCase())) envie.texte = '';
  if (envie.categorie || envie.texte) {
    if (envie.categorie !== p.envie?.categorie || envie.texte !== p.envie?.texte) changements.push(`en tête : ${envie.texte || envie.categorie}`);
    p.envie = envie;
  }
  const recherche = { q: r.recherche?.texte ?? '', categorie: CATEGORIES.includes(r.recherche?.categorie) ? r.recherche.categorie : '' };
  return { prefs: p, recherche, changements, ouvrir: r.ouvrir === 'capsule' ? 'capsule' : '' };
}

/** Pièce de garde-robe depuis { categorie, nom, couleur } : longue, manches longues et ample par défaut. */
export function pieceGarderobe({ categorie, nom, couleur }) {
  if (!CATEGORIES.includes(categorie)) return null;
  const c = couleurDepuisTexte(` ${couleur ?? ''} `) ?? couleurDepuisTexte(` ${nom ?? ''} `);
  if (!c) return null;
  const n = String(nom || categorie).trim().slice(0, 40);
  const bas = categorie === 'bas', type = /pantalon|jean/.test(n) ? 'pantalon' : bas ? 'jupe' : categorie;
  return {
    id: `garde-${categorie}-${c.hex.slice(1)}-${n.replace(/\W+/g, '').slice(0, 12)}`,
    source: 'garderobe', nom: `${n[0].toUpperCase()}${n.slice(1)} ${c.nom.toLowerCase()}`.replace(new RegExp(`(${c.nom}).*\\1`, 'i'), '$1'),
    type, categorie, couleur: c, prix: 0, prixAvant: null, enseigne: 'Ta garde-robe',
    longueur: ['accessoire', 'chaussures'].includes(categorie) ? null : ['haut'].includes(categorie) ? 'cuisse' : 'cheville',
    manches: ['accessoire', 'chaussures', 'bas'].includes(categorie) ? null : 'longues',
    coupe: ['accessoire', 'chaussures'].includes(categorie) ? null : 'ample',
    opaque: true, matiere: null, styles: [], occasions: [], url: null, image: null, etat: 'neuf', livraison: null,
  };
}

// ——— Interprète local (sans réseau) ———
const MOTS = {
  occasion: [[/enterrement|obsèques|obseques|funérailles|funerailles|deuil|condoléances/, 'obseques'], [/mariage|cérémonie|réception|gala|fiançailles|baptême|bapteme|communion|bar[- ]?mitsva|bat[- ]?mitsva|henné/, 'ceremonie'], [/soirée|soiree|dîner|diner|restaurant|pot de départ|afterwork|cocktail/, 'soiree'], [/fête de famille|repas de famille|en famille|aïd|aid\b|anniversaire|fête|fete/, 'famille'], [/entretien/, 'entretien'], [/bureau|travail|réunion|boulot/, 'travail'], [/vacances|voyage|été au/, 'vacances'], [/piscine|plage|maillot|burkini|baignade/, 'piscine'], [/sport|salle de sport|running|courir|footing|fitness|yoga|rando/, 'sport'], [/tous les jours|quotidien|week-end|balade|courses|école/, 'quotidien']],
  profil: [[/sobre|discr[eè]te?|minimal|classique/, 'sobre'], [/élégant|elegant|chic|habillé/, 'elegant'], [/décontract|cool|détendu/, 'decontracte'], [/coloré|colore|couleurs? vives?|pétillant|gai/, 'colore'], [/pudique/, 'pudique'], [/streetwear|urbain|street\b|sweat|hoodie|cargo|sneakers?/, 'urbain']],
  couverture: [[/tr[eè]s couvrant|tr[eè]s pudique|tout couvrir|couvrir tout/, 'tres-couvrant'], [/(?<!tr[eè]s )couvrant|manches (?:3\/4|trois[- ]quarts?)/, 'couvrant']],
  categorie: [[/maillot|burkini/, 'maillot'], [/tenue de sport|ensemble de sport/, 'ensemble'], [/robe|abaya/, 'robe'], [/tunique|chemise|blouse|pull|sweat|hoodie|haut/, 'haut'], [/jupe|pantalon|jean|cargo|bas/, 'bas'], [/gilet|cardigan/, 'gilet'], [/manteau|veste|trench/, 'manteau'], [/kimono/, 'kimono'], [/foulard|sac|accessoire/, 'accessoire'], [/chaussure|basket|bottine|mocassin/, 'chaussures']],
};
const premier = (texte, regles) => regles.find(([re]) => re.test(texte))?.[1] ?? '';
const HORS_SUJET = /météo|politique|recette|cuisine|code|programm|bourse|crypto|devoir|football|prière|imam|église/;
// Elle parle de convictions : on répond sur le style (très couvrant), sans rien en reprendre ni en garder.
const CONVICTIONS = /religi|musulman|islam|pratiquante|chrétien|catholique|juive|croyante|ma foi\b|halal/;
// Elle parle de son corps avec peine : réponse douce, coupes fluides, mensurations.
// « Je n'aime pas montrer mes bras » n'en est pas : c'est une préférence, réglée par les zones.
const CORPS_DIFFICILE = /je suis (?:trop )?(?:grosse|ronde|forte|enrobée|maigre|trop mince|petite et ronde)|rien ne me va|complexée|je me trouve|(?:mon ventre|mes hanches|mes bras|mes cuisses) (?:est|sont) (?:trop|gros|énorme|moche|flasque)|je déteste mon corps|kilos en trop|pas de forme/;
// Ce qu'elle veut couvrir, partie par partie.
const ZONES_MOTS = [
  [/\bbras\b|manches longues|manches jusqu'aux poignets/, 'bras'], [/coudes?\b/, 'coudes'], [/épaules|epaules/, 'epaules'],
  [/décolleté|decollete|poitrine|col plongeant/, 'decollete'], [/genoux|sous le genou/, 'genoux'], [/jambes|mollets|chevilles/, 'jambes'],
  [/(?:que|uniquement|seulement) des jupes|jamais de pantalon|pas de pantalon|jupes? et (?:des )?robes? seulement|je ne porte pas de pantalon/, 'jupes'],
];
const COUVRIR = /montr|couvr|cach|dévoil|devoil|découv|decouv|pas (?:de|d')|jamais|manches|seulement|que des|uniquement/;
export const zonesDepuisTexte = t => (COUVRIR.test(t) ? ZONES_MOTS.filter(([re]) => re.test(t)).map(([, z]) => z) : []);
const CAPSULE = /capsule|rentrée|rentree|toute la semaine|garde-robe (?:de base|pour)|valise pour/;

// « pour demain », « sous 3 jours », « pour samedi » → jours ouvrés à partir d'aujourd'hui.
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export function delaiDepuisTexte(t, aujourdhui = new Date()) {
  if (/demain|urgent|express|au plus vite/.test(t)) return 1;
  const n = t.match(/(?:sous|en|dans|d'ici)\s+(\d{1,2})\s*jours?/);
  if (n) return +n[1];
  if (/cette semaine|rapidement|vite/.test(t)) return 3;
  if (/semaine prochaine|sous une semaine/.test(t)) return 5;
  // « pour samedi », « samedi », « avant lundi » (= livrée au plus tard la veille).
  const m = t.match(new RegExp(`(avant|pour|d'ici|ce|le)?\\s*(?:ce |le )?(${JOURS.join('|')})(?![a-zà-ÿ])`));
  if (m) {
    const j = JOURS.indexOf(m[2]), avant = m[1] === 'avant';
    let ouvres = 0;
    for (let d = new Date(aujourdhui), i = 0; i < 8; i++) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === j) return Math.max(1, avant ? ouvres : ouvres + (d.getDay() !== 0 && d.getDay() !== 6 ? 1 : 0));
      if (d.getDay() !== 0 && d.getDay() !== 6) ouvres++;
    }
  }
  return 0;
}

/** « 1m76 », « 1,76 m », « 176 cm » → 176. */
export function hauteurDepuisTexte(t) {
  const m = t.match(/\b1\s*(?:m|,|\.)\s*(\d{2})\b/) ?? t.match(/\b(1[4-9]\d)\s*cm\b/);
  if (!m) return 0;
  const v = m[1].length === 2 ? 100 + Number(m[1]) : Number(m[1]);
  return v >= 140 && v <= 200 ? v : 0;
}

/** « j'ai une jupe plissée bleu marine et un gilet camel » → pièces de garde-robe. */
function possedees(t) {
  const r = [];
  const m = t.match(/j'ai(?: déjà)? ((?:une?|des|mon|ma|mes) .+?)(?=[.!?]| qu['e]| pour | à assortir|$)/);
  if (!m) return r;
  for (const morceau of m[1].split(/,| et | avec /)) {
    const categorie = premier(morceau, MOTS.categorie);
    const couleur = NUANCIER.map(([nom]) => nom).find(n => morceau.includes(n));
    if (categorie && couleur) r.push({ categorie, nom: morceau.replace(/^\s*(?:une?|des|mon|ma|mes)\s+/, '').replace(couleur, '').replace(/\s+(?:en|de)?\s*$/, '').trim(), couleur });
  }
  return r;
}
// Mots de la pièce demandée, pour la faire passer en tête.
const VOCABULAIRE = /robe|abaya|jilbab|jupe|pantalon|jean|cargo|sweat|hoodie|tailleur|tunique|chemise|blouse|pull|gilet|cardigan|manteau|trench|veste|blazer|kimono|maillot|ensemble|longue?s?|maxi|mi-longue|plissée?|satinée?|habillée?|chic|fluide|ample|large|droite?|lin|laine|soie|satin|soirée|portefeuille|brodée?/g;
// Seulement s'il y a une vraie pièce : « des pièces longues » ne met rien en tête.
const PIECE = /robe|abaya|jilbab|jupe|pantalon|jean|cargo|sweat|hoodie|tailleur|tunique|chemise|blouse|pull|gilet|cardigan|manteau|trench|veste|blazer|kimono|maillot|ensemble/;
const envieDepuisTexte = t => { const m = [...new Set(t.match(VOCABULAIRE) ?? [])]; return m.some(x => PIECE.test(x)) ? m.join(' ') : ''; };

export function interpreterLocalement(texte) {
  const t = texte.toLowerCase();
  const budget = Number((t.match(/(\d{2,4})\s*(?:€|euros?|e\b)/) ?? t.match(/(?:max|maximum|moins de|budget)\s*(?:de\s*)?(\d{2,4})/) ?? [])[1] ?? 0);
  // Mot entier : « couverts » n'est pas du vert.
  const couleurs = NUANCIER.map(([nom]) => nom).filter(n => new RegExp(`(?<![a-zà-ÿ])${n}(?:e|s|es)?(?![a-zà-ÿ])`).test(t));
  // « sans noir », « pas de rouge », « je ne porte pas de jaune » : couleurs à éviter.
  const evitees = couleurs.filter(n => new RegExp(`(sans|pas d[eu]?|évite[rz]?|jamais d[eu]?)\\s+(?:l[ea]\\s+|du\\s+)?${n}`).test(t));
  const souhaitees = couleurs.filter(n => !evitees.includes(n) && !couleurs.some(m => m !== n && m.includes(n)));
  const reglages = {
    profil: premier(t, MOTS.profil), couverture: premier(t, MOTS.couverture), zones: zonesDepuisTexte(t), budget,
    coupes: [/enceinte|grossesse|future maman/.test(t) && 'grossesse', /j'allaite|allaitement|allaiter|j'allaiterai/.test(t) && 'allaitement'].filter(Boolean),
    occasion: premier(t, MOTS.occasion), couleurs_souhaitees: souhaitees, couleurs_evitees: evitees,
    etat: /occasion|seconde main|vintage|friperie/.test(t) ? 'occasion' : /\bneu(?:f|ve)s?\b/.test(t) ? 'neuf' : '',
    delai_max_jours: delaiDepuisTexte(t),
    taille_fr: Number((t.match(/(?:je fais (?:du|une?)|je porte (?:du|une?)|taille|en)\s*(3[2-9]|[45]\d|60)\b(?!\s*(?:€|euros?|cm|ans|jours?))/) ?? [])[1] ?? 0),
    hauteur_cm: hauteurDepuisTexte(t),
    pieces_exclues: [...t.matchAll(/(?:pas de|sans|jamais de|je ne porte pas de|plus de)\s+(legging|jean|jupe|pantalon|robe|tunique|gilet|kimono|manteau|foulard|basket|talon|escarpin|satin|lin|laine|imprimé)s?/g)].map(x => x[1]),
    pieces_possedees: possedees(t),
    saison: saisonDepuisTexte(t),
    foulard: /porter le voile|porte le voile|mettre le voile|voilée|hijab|foulard sur la tête|me couvrir les cheveux/.test(t) ? 'tete' : '',
    confort: /confortable|confort\b|à l'aise|pas serré/.test(t),
    entretien_facile: /sans repassage|pas de repassage|infroissable|lavable en machine|facile à entretenir/.test(t),
    metal: /bijoux? (?:en )?(?:or|dorés?)|plutôt (?:l')?or\b|\bor jaune/.test(t) ? 'or' : /bijoux? (?:en )?argent(?:és?)?|plutôt (?:l')?argent/.test(t) ? 'argent' : '',
  };
  // Pièces possédées : leurs couleurs ne sont pas des envies.
  const possedes = reglages.pieces_possedees.map(x => x.couleur);
  reglages.couleurs_souhaitees = reglages.couleurs_souhaitees.filter(n => !possedes.some(c => c.includes(n) || n.includes(c)) && !(reglages.metal && /doré|argent/.test(n)));
  // Avec des pièces possédées, la recherche porte sur le reste de la phrase.
  const sansPossedees = t.replace(/j'ai(?: déjà)? .+?(?=[.!?]| qu['e]| pour |$)/, ' ')
    .replace(/(?:pas d[e']|sans|jamais d[e']|je ne porte pas d[e']|plus d[e'])\s*[a-zà-ÿ]+/g, ' ');
  const categorie = reglages.pieces_possedees.length ? '' : premier(sansPossedees, MOTS.categorie);
  const envie = reglages.pieces_possedees.length ? '' : envieDepuisTexte(sansPossedees);
  // Voyage ou météo : c'est une demande de mode (saison, valise).
  const voyage = (/voyage|valise|partir|vacances|séjour|il fera|météo/.test(t) || destinationConnue(t)) && reglages.saison;
  // Un délai seul (« demain ») ne suffit pas à dire que la demande parle de mode.
  const { delai_max_jours: _delai, ...criteres } = reglages;
  const compris = Object.values(criteres).some(v => (Array.isArray(v) ? v.length : v)) || categorie || voyage;
  if (reglages.foulard === 'tete' && /commence|débute|premi[eè]re fois|nouvelle|sais pas quoi|aide/.test(t)) {
    return {
      hors_sujet: false, reglages, recherche: { categorie, texte: envie },
      reponse: 'Bienvenue dans ce nouveau chapitre côté style. Trois repères simples : un foulard en jersey de couleur neutre (sable, gris, marine) tient bien et va avec tout ; un haut à col montant ou rond évite de fixer le foulard au millimètre ; et accorde le foulard à une couleur déjà présente dans la tenue. J\'ai réglé le foulard sur la tête pour tes silhouettes.',
    };
  }
  if (CAPSULE.test(t)) {
    return {
      hors_sujet: false, reglages, recherche: { categorie: '', texte: '' }, ouvrir: 'capsule',
      reponse: 'Je t\'ouvre ta capsule : quelques pièces qui se combinent en cinq tenues, dans ton budget et tes couleurs. Tu peux revenir me demander une pièce en particulier.',
    };
  }
  if (CONVICTIONS.test(t)) {
    return {
      hors_sujet: false,
      reglages: { ...reglages, couverture: 'tres-couvrant', profil: reglages.profil },
      recherche: { categorie, texte: envie },
      reponse: 'Je te propose le niveau très couvrant : manches longues, longueur cheville, coupes amples et matières opaques. Dis-moi l\'occasion et ton budget, et je compose tes tenues. Tu peux toujours ajuster ce niveau dans ton profil.',
    };
  }
  if (CORPS_DIFFICILE.test(t)) {
    return {
      hors_sujet: false,
      reglages: { ...reglages, pieces_exclues: [] },
      recherche: { categorie, texte: envie || 'robe fluide' },
      reponse: 'Ce n\'est pas toi le problème, ce sont souvent les coupes. Les matières fluides, les robes portefeuille et les longueurs cheville tombent bien sur toutes les silhouettes : je les mets en avant. Si tu veux, ajoute tes mensurations dans ton profil : elles restent sur ton téléphone et je te donne ta taille pièce par pièce.',
    };
  }
  const horsSujet = HORS_SUJET.test(t) && !compris;
  const zonesDites = zonesEnPhrase(reglages.zones);
  const coupesDites = reglages.coupes.length ? ` J'ai coché les coupes ${reglages.coupes.join(' et ')} ; tu peux les décocher dans ton profil.` : '';
  const sombre = reglages.couleurs_souhaitees.length > 0 && reglages.couleurs_souhaitees.every(n => /noir|marine|nuit|anthracite|gris|chocolat|bordeaux/.test(n));
  return {
    hors_sujet: horsSujet,
    reglages,
    recherche: { categorie, texte: envie },
    reponse: horsSujet
      ? 'Je suis là pour les tenues : dis-moi l\'occasion, ton budget ou les couleurs que tu aimes, et je te compose quelque chose.'
      : zonesDites && !voyage
        ? `C'est noté : je couvre ${zonesDites}, sans rien t'imposer de plus que ce que tu as déjà choisi. Tu retrouves ces cases dans ton profil. ${conseilOccasion(reglages.occasion, { profil: reglages.profil, sombre })}${coupesDites}`
      : voyage
        ? `Je compose des tenues pour ${destinationConnue(t) ? `le climat sur place (${{ ete: 'chaud', hiver: 'froid', printemps: 'doux', automne: 'doux' }[reglages.saison]})` : { ete: 'l\'été', hiver: 'l\'hiver', printemps: 'le printemps', automne: 'l\'automne' }[reglages.saison]} : matières adaptées et couches selon la météo.${zonesDites ? ` Je couvre ${zonesDites}.` : ''}${coupesDites}`
      : compris
        ? `Voilà ce que je te propose avec ces critères. ${conseilOccasion(reglages.occasion, { profil: reglages.profil, sombre })}${coupesDites}`
        : 'Dis-m\'en un peu plus : pour quelle occasion, avec quel budget, et quelles couleurs aimes-tu porter ?',
  };
}

// ——— Choix du moteur ———
export async function demander(historique, prefs, { signal } = {}) {
  const messages = historique.slice(-10).map(m => ({ role: m.role, content: String(m.content).slice(0, 1000) }));
  // 1. Serveur Ourlet.
  try {
    const r = await fetch('api/styliste', {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, prefs: { profil: prefs.profil, couverture: prefs.couverture, zones: prefs.zones ?? [], budget: prefs.budget, occasion: prefs.occasion, etatProduit: prefs.etatProduit, delaiMax: prefs.livraison?.delaiMax ?? 0 } }),
    });
    if (r.ok) { const d = await r.json(); if (valide(d)) return { ...d, moteur: 'serveur' }; }
  } catch { /* pas de serveur : on passe au suivant */ }
  // 2. Claude depuis la page (vue dans Claude, capacité « sample »).
  try {
    const sample = await Promise.race([window.claude?.use?.('sample'), new Promise(r => setTimeout(() => r(null), 4000))]);
    if (sample) {
      const transcript = messages.map(m => `${m.role === 'user' ? 'Utilisatrice' : 'Styliste'} : ${m.content}`).join('\n');
      const d = await sample.json(`${consigne(prefs)}\n\nConversation :\n${transcript}\n\nRéponds uniquement avec un objet JSON conforme à ce schéma :\n${JSON.stringify(SCHEMA)}`, { signal, cache: false });
      if (valide(d)) return { ...d, moteur: 'claude' };
    }
  } catch { /* refus, limite ou indisponible : interprète local */ }
  // 3. Interprète local.
  return { ...interpreterLocalement(messages.at(-1)?.content ?? ''), moteur: 'local' };
}

function valide(d) {
  return d && typeof d.reponse === 'string' && typeof d.reglages === 'object' && d.reglages !== null;
}
