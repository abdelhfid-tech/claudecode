// ---- Fonctions communes (src/commun.js), ajoutées par build.py en tête de ce nœud ----
const LIMITE = 3500; // caractères par message Telegram (Telegram refuse au-delà de 4 096)

// Coupe un texte trop long aux sauts de ligne, sans rien perdre ; une ligne trop longue est coupée à un espace.
function decouper(texte, max = LIMITE) {
  const morceaux = [];
  let courant = "";
  const ajouter = (ligne) => {
    if (courant && courant.length + 1 + ligne.length > max) {
      morceaux.push(courant);
      courant = ligne;
    } else {
      courant = courant ? courant + "\n" + ligne : ligne;
    }
  };
  for (let ligne of String(texte ?? "").split("\n")) {
    while (ligne.length > max) {
      let coupe = ligne.lastIndexOf(" ", max);
      if (coupe < max / 2) coupe = max;
      ajouter(ligne.slice(0, coupe));
      ligne = ligne.slice(coupe).trimStart();
    }
    ajouter(ligne);
  }
  if (courant.trim()) morceaux.push(courant);
  return morceaux;
}

// Range des blocs de texte dans le moins de messages possible, chacun sous la limite, sans rien perdre.
function assembler(blocs, max = LIMITE) {
  const messages = [];
  let courant = "";
  for (const bloc of blocs) {
    if (!bloc || !String(bloc).trim()) continue;
    for (const morceau of decouper(bloc, max)) {
      if (courant && courant.length + 2 + morceau.length > max) {
        messages.push(courant);
        courant = morceau;
      } else {
        courant = courant ? courant + "\n\n" + morceau : morceau;
      }
    }
  }
  if (courant) messages.push(courant);
  return messages;
}

// Nombre de jours entre deux dates AAAA-MM-JJ.
function jours(de, a) {
  return Math.round((Date.parse(a) - Date.parse(de)) / 86400000);
}
// Nom lisible d'une source du radar.
const NOMS_SOURCES = {
  gtrends_daily: "tendances du jour Google", apple_charts: "classements App Store", apple_lookup: "disponibilité des apps",
  autocomplete: "suggestions Google", autocomplete_assortiment: "relevé de l'assortiment", autocomplete_villes: "relevé ville par ville",
  autocomplete_produits: "radar produits", autocomplete_fiche: "fiches produits", google_play: "classements Google Play",
  wikimedia_country: "pages Wikipédia par pays", veille_verrous: "veille des règles des plateformes", rss_medias: "presse métier",
};
function nomSource(source) {
  return NOMS_SOURCES[source] || source;
}
// ---- Fin des fonctions communes ----

