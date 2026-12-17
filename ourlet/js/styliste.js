// Styliste virtuelle : comprend une demande en langage naturel, la traduit en réglages
// (profil, couverture, budget, occasion, couleurs, recherche), puis l'app compose les tenues.
// Trois moteurs, du meilleur au plus simple :
//   1. le serveur Ourlet (/api/styliste), qui interroge Claude ;
//   2. Claude directement depuis la page quand elle est ouverte dans Claude (démo) ;
//   3. un interprète local à base de mots-clés, qui marche partout et sans réseau.
// La conversation n'est jamais enregistrée : elle vit en mémoire le temps de la visite.

import { PROFILS, COUVERTURES, OCCASIONS } from './regles.js';
import { NUANCIER, couleurDepuisTexte } from './couleurs.js';

const CATEGORIES = ['robe', 'haut', 'bas', 'gilet', 'manteau', 'kimono', 'accessoire', 'chaussures'];

export const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['reponse', 'hors_sujet', 'reglages', 'recherche'],
  properties: {
    reponse: { type: 'string', description: 'Réponse à l\'utilisatrice, en français, tutoiement, 1 à 3 phrases.' },
    hors_sujet: { type: 'boolean' },
    reglages: {
      type: 'object',
      additionalProperties: false,
      required: ['profil', 'couverture', 'budget', 'occasion', 'couleurs_souhaitees', 'couleurs_evitees', 'etat', 'delai_max_jours'],
      properties: {
        profil: { type: 'string', enum: ['', ...PROFILS.map(p => p.id)] },
        couverture: { type: 'string', enum: ['', ...COUVERTURES.map(c => c.id)] },
        budget: { type: 'number', description: 'Budget maximum de la tenue en euros, 0 si non précisé.' },
        occasion: { type: 'string', enum: ['', ...OCCASIONS.map(o => o.id)] },
        couleurs_souhaitees: { type: 'array', items: { type: 'string' } },
        couleurs_evitees: { type: 'array', items: { type: 'string' } },
        etat: { type: 'string', enum: ['', 'tous', 'neuf', 'occasion'], description: 'Neuf, occasion (seconde main) ou les deux ; vide si non précisé.' },
        delai_max_jours: { type: 'number', description: 'Délai de livraison maximum souhaité en jours ouvrés, 0 si non précisé.' },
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
- Couverture : couvrant (manches 3/4, sous le genou) ou tres-couvrant (manches longues, chevilles, ample).
- Occasions : quotidien, travail, fete (mariage, soirée, Aïd ou toute fête comptent comme fete).
- Couleurs : utilise des noms simples en français (sauge, bleu marine, prune, terracotta, beige…).
- Neuf ou occasion : etat vaut neuf, occasion (seconde main, vintage) ou tous.
- Livraison : si la personne a une échéance (« pour samedi », « vite », « demain »), donne delai_max_jours en jours ouvrés à partir d'aujourd'hui (${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}). L'app ne garde alors que les pièces livrées à temps et compte les frais de port dans le budget.
- Ne change que ce que la demande précise ; laisse vide ou à 0 le reste.
- Ta réponse explique en une à trois phrases ce que tu as compris et donne un conseil d'accord de couleurs (camaïeu, neutres et une couleur, règle 60/30/10…).

Limites :
- Tu ne parles que de mode, de couleurs, de tailles et d'achats de vêtements. Pour tout autre sujet, mets hors_sujet à true et ramène poliment la conversation vers les tenues.
- Tu ne demandes jamais la religion, les convictions, la santé ni l'origine de la personne, et tu ne les reprends pas dans ta réponse même si elle les mentionne : tu parles seulement de style et de niveau de couverture.
- Tu tutoies, tu restes chaleureuse et brève, sans emoji.

Réglages actuels : profil ${prefs.profil}, couverture ${prefs.couverture}, budget ${prefs.budget} €, occasion ${prefs.occasion}, ${prefs.etatProduit === 'occasion' ? 'occasion seulement' : prefs.etatProduit === 'neuf' ? 'neuf seulement' : 'neuf et occasion'}, livraison ${prefs.livraison?.delaiMax ? `sous ${prefs.livraison.delaiMax} jours` : 'sans délai imposé'}.`;
}

/** Applique la réponse de la styliste aux préférences. Renvoie { prefs, recherche, changements[] }. */
export function appliquer(prefs, r) {
  const g = r.reglages ?? {};
  const p = { ...prefs };
  const changements = [];
  if (PROFILS.some(x => x.id === g.profil) && g.profil !== p.profil) {
    p.profil = g.profil; changements.push(`profil ${PROFILS.find(x => x.id === g.profil).nom}`);
    if (!g.couverture) p.couverture = PROFILS.find(x => x.id === g.profil).couverture;
  }
  if (COUVERTURES.some(x => x.id === g.couverture) && g.couverture !== p.couverture) {
    p.couverture = g.couverture; changements.push(COUVERTURES.find(x => x.id === g.couverture).nom.toLowerCase());
  }
  if (g.budget >= 20 && g.budget <= 2000 && g.budget !== p.budget) { p.budget = Math.round(g.budget); changements.push(`budget ${p.budget} €`); }
  if (OCCASIONS.some(x => x.id === g.occasion) && g.occasion !== p.occasion) {
    p.occasion = g.occasion; changements.push(`occasion ${OCCASIONS.find(x => x.id === g.occasion).nom.toLowerCase()}`);
  }
  const hex = noms => (noms ?? []).map(n => couleurDepuisTexte(` ${n} `)?.hex).filter(Boolean);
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
  const recherche = { q: r.recherche?.texte ?? '', categorie: CATEGORIES.includes(r.recherche?.categorie) ? r.recherche.categorie : '' };
  return { prefs: p, recherche, changements };
}

// ——— Interprète local (sans réseau) ———
const MOTS = {
  occasion: [[/mariage|soirée|soiree|fête|fete|cérémonie|aïd|aid|réception|gala/, 'fete'], [/bureau|travail|réunion|entretien|boulot/, 'travail'], [/tous les jours|quotidien|week-end|balade|courses|école/, 'quotidien']],
  profil: [[/sobre|discr[eè]te?|minimal|classique/, 'sobre'], [/élégant|elegant|chic|habillé/, 'elegant'], [/décontract|cool|confort|détendu/, 'decontracte'], [/coloré|colore|couleurs? vives?|pétillant|gai/, 'colore'], [/pudique|ample|large/, 'pudique']],
  couverture: [[/tr[eè]s couvrant|manches longues|chevilles?|tr[eè]s pudique/, 'tres-couvrant'], [/(?<!tr[eè]s )couvrant|manches 3\/4/, 'couvrant']],
  categorie: [[/robe/, 'robe'], [/tunique|chemise|blouse|pull|haut/, 'haut'], [/jupe|pantalon|bas/, 'bas'], [/gilet|cardigan/, 'gilet'], [/manteau|veste|trench/, 'manteau'], [/kimono/, 'kimono'], [/foulard|sac|accessoire/, 'accessoire'], [/chaussure|basket|bottine|mocassin/, 'chaussures']],
};
const premier = (texte, regles) => regles.find(([re]) => re.test(texte))?.[1] ?? '';
const HORS_SUJET = /météo|politique|recette|cuisine|code|programm|bourse|crypto|devoir|football|religion|prière|imam|église/;

// « pour demain », « sous 3 jours », « pour samedi » → jours ouvrés à partir d'aujourd'hui.
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export function delaiDepuisTexte(t, aujourdhui = new Date()) {
  if (/demain|urgent|express|au plus vite/.test(t)) return 1;
  const n = t.match(/(?:sous|en|dans|d'ici)\s+(\d{1,2})\s*jours?/);
  if (n) return +n[1];
  if (/cette semaine|rapidement|vite/.test(t)) return 3;
  if (/semaine prochaine|sous une semaine/.test(t)) return 5;
  const j = JOURS.findIndex(x => new RegExp(`pour (?:ce |le )?${x}`).test(t));
  if (j >= 0) {
    let ouvres = 0;
    for (let d = new Date(aujourdhui), i = 0; i < 7; i++) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0 && d.getDay() !== 6) ouvres++;
      if (d.getDay() === j) return Math.max(1, ouvres);
    }
  }
  return 0;
}

export function interpreterLocalement(texte) {
  const t = texte.toLowerCase();
  const budget = Number((t.match(/(\d{2,4})\s*(?:€|euros?|e\b)/) ?? t.match(/(?:max|maximum|moins de|budget)\s*(?:de\s*)?(\d{2,4})/) ?? [])[1] ?? 0);
  const couleurs = NUANCIER.map(([nom]) => nom).filter(n => t.includes(n));
  // « sans noir », « pas de rouge », « je ne porte pas de jaune » : couleurs à éviter.
  const evitees = couleurs.filter(n => new RegExp(`(sans|pas d[eu]?|évite[rz]?|jamais d[eu]?)\\s+(?:l[ea]\\s+|du\\s+)?${n}`).test(t));
  const souhaitees = couleurs.filter(n => !evitees.includes(n) && !couleurs.some(m => m !== n && m.includes(n)));
  const reglages = {
    profil: premier(t, MOTS.profil), couverture: premier(t, MOTS.couverture), budget,
    occasion: premier(t, MOTS.occasion), couleurs_souhaitees: souhaitees, couleurs_evitees: evitees,
    etat: /occasion|seconde main|vintage|friperie/.test(t) ? 'occasion' : /\bneu(?:f|ve)s?\b/.test(t) ? 'neuf' : '',
    delai_max_jours: delaiDepuisTexte(t),
  };
  const categorie = premier(t, MOTS.categorie);
  // Un délai seul (« demain ») ne suffit pas à dire que la demande parle de mode.
  const { delai_max_jours: _delai, ...criteres } = reglages;
  const compris = Object.values(criteres).some(v => (Array.isArray(v) ? v.length : v)) || categorie;
  const horsSujet = HORS_SUJET.test(t) && !compris;
  return {
    hors_sujet: horsSujet,
    reglages,
    recherche: { categorie, texte: '' },
    reponse: horsSujet
      ? 'Je suis là pour les tenues : dis-moi l\'occasion, ton budget ou les couleurs que tu aimes, et je te compose quelque chose.'
      : compris
        ? 'Voilà ce que je te propose avec ces critères. Pour un rendu élégant, garde une couleur forte et entoure-la de neutres.'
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
      body: JSON.stringify({ messages, prefs: { profil: prefs.profil, couverture: prefs.couverture, budget: prefs.budget, occasion: prefs.occasion, etatProduit: prefs.etatProduit, delaiMax: prefs.livraison?.delaiMax ?? 0 } }),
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
