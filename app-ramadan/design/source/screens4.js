const L = require('./lib');
const { APP, C, F, s, tile, octagon, icon, btn, screen, h1, p } = L;

// Étapes d'accueil, choix des habitudes, réglages du verrou, sécurité alcool.

function etapes(n, total, dark) {
  const seg = [];
  for (let i = 0; i < total; i++) seg.push(`<span style="${s({ flex: '1', height: '4px', borderRadius: '2px', background: i < n ? (dark ? '#FFFFFF' : C.encre) : (dark ? 'rgba(255,255,255,0.2)' : C.trait) })}"></span>`);
  return `<div role="progressbar" aria-label="Étape ${n} sur ${total}" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${n}" style="${s({ display: 'flex', gap: '6px' })}">${seg.join('')}</div>`;
}

function onboarding() {
  const T = 196; // carreau
  const lab = (txt, col, st) => `<span style="${s(Object.assign({ position: 'absolute', fontSize: '14px', fontWeight: '600', color: col, whiteSpace: 'nowrap', lineHeight: '1.2' }, st))}">${txt}</span>`;
  const inner = `
<div style="${s({ padding: '60px 24px 0', display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box' })}">
  ${etapes(1, 6)}
  <div style="${s({ marginTop: '44px', display: 'flex', justifyContent: 'center' })}">
    <div style="${s({ position: 'relative', width: '342px', height: '268px' })}">
      <div style="${s({ position: 'absolute', left: '73px', top: '36px' })}">${tile(T, ['tenue', 'tenue', 'tenue', 'tenue', 'tenue'], { label: 'Un carreau : cinq pièces, une par fenêtre entre deux prières' })}</div>
      ${lab('Fajr à Dhuhr', C.w1Texte, { left: '0', top: '6px' })}
      ${lab('Dhuhr à Asr', C.w2Texte, { right: '0', top: '6px' })}
      ${lab('Asr à Maghrib', C.w3, { right: '0', bottom: '6px' })}
      ${lab('Maghrib à Isha', C.w4, { left: '0', bottom: '6px' })}
      <span style="${s({ position: 'absolute', left: '73px', top: '36px', width: T + 'px', height: T + 'px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: '600', color: '#FFFFFF' })}">Isha à Fajr</span>
    </div>
  </div>
  <div style="${s({ marginTop: '36px', display: 'flex', flexDirection: 'column', gap: '12px' })}">
    ${h1('Cinq nouveaux départs par jour.', { size: 30 })}
    ${p('Chaque prière ouvre une fenêtre. Tiens-la jusqu’à la prière suivante et sa pièce prend sa couleur. Un jour fait un carreau, le mois fait une mosaïque.', { size: 16.5 })}
    ${p('Une fenêtre manquée ne casse rien. La suivante est un nouveau départ.', { size: 16.5, color: C.encre2 })}
  </div>
  <div style="${s({ marginTop: 'auto', paddingBottom: '40px' })}">${btn('Continuer')}</div>
</div>`;
  return screen(inner);
}

function cibles() {
  const opts = [
    ['Le défilement sans fin', 'Réseaux, vidéos courtes, notifications', true, false],
    ['La cigarette, la chicha ou la vape', 'Avec un plan pour les heures de jeûne et les soirées', true, false],
    ['L’alcool', 'Quelques questions de sécurité d’abord', false, false],
    ['Garder mon regard', 'Espace discret, verrouillé, jamais partagé', false, true],
    ['Les paris et jeux d’argent', 'Pause des apps de paris, aide spécialisée', false, false],
  ];
  const rows = opts.map(([t, sub, on, discret]) => `
    <label style="${s({ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '16px', background: on ? C.blanc : 'transparent', border: on ? '2px solid ' + C.encre : '1.5px solid ' + C.trait, cursor: 'pointer' })}">
      <input type="checkbox"${on ? ' checked' : ''} style="${s({ width: '22px', height: '22px', margin: '0', flexShrink: '0', accentColor: C.encre })}">
      <span style="${s({ flex: '1', display: 'flex', flexDirection: 'column', gap: '2px' })}">
        <span style="${s({ fontSize: '16px', fontWeight: on ? '600' : '500', lineHeight: '1.3' })}">${t}</span>
        <span style="${s({ fontSize: '13.5px', lineHeight: '1.35', color: C.encre2 })}">${sub}</span>
      </span>
      ${discret ? icon('face', 22, C.encre2, 1.8) : ''}
    </label>`).join('');
  const inner = `
<div style="${s({ padding: '60px 24px 0', display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box' })}">
  ${etapes(3, 6)}
  <div style="${s({ marginTop: '32px', display: 'flex', flexDirection: 'column', gap: '8px' })}">
    ${h1('Qu’est-ce qui te prend le plus ?', { size: 28 })}
    ${p('Choisis une ou deux habitudes pour ce Ramadan. Tu pourras en ajouter plus tard.', { size: 16, color: C.encre2 })}
  </div>
  <fieldset style="${s({ margin: '24px 0 0', padding: '0', border: 'none', display: 'flex', flexDirection: 'column', gap: '10px' })}">
    <legend style="${s({ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' })}">Habitudes à travailler</legend>
    ${rows}
  </fieldset>
  <div style="${s({ marginTop: '18px', display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '14px', lineHeight: '1.45', color: C.encre2 })}">${icon('lock', 18, C.encre2, 2)}<span>Tes choix restent sur ton téléphone. Personne, pas même ton cercle, ne les voit.</span></div>
  <div style="${s({ marginTop: 'auto', paddingBottom: '40px' })}">${btn('Continuer avec 2 habitudes')}</div>
</div>`;
  return screen(inner);
}

function verrouReglages() {
  const niv = [['Doux', false], ['Ferme', true], ['Strict', false]];
  const seg = niv.map(([t, on]) => `<label style="${s({ flex: '1', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '11px', background: on ? C.blanc : 'transparent', boxShadow: on ? '0 1px 2px rgba(19,32,58,0.18)' : 'none', fontSize: '15.5px', fontWeight: on ? '600' : '500', cursor: 'pointer' })}"><input type="radio" name="niveau"${on ? ' checked' : ''} style="${s({ position: 'absolute', opacity: '0', width: '1px', height: '1px' })}">${t}</label>`).join('');
  const sw = (on, lab) => `<span role="switch" aria-checked="${on}" aria-label="${lab}" tabindex="0" style="${s({ width: '50px', height: '30px', borderRadius: '15px', background: on ? C.w3 : C.trait, position: 'relative', flexShrink: '0', display: 'block' })}"><span style="${s({ position: 'absolute', top: '3px', left: on ? '23px' : '3px', width: '24px', height: '24px', borderRadius: '12px', background: '#FFFFFF', boxShadow: '0 1px 2px rgba(0,0,0,0.2)' })}"></span></span>`;
  const prieres = [['Fajr', '06 h 43', true], ['Dhuhr', '13 h 04', true], ['Asr', '15 h 48', true], ['Maghrib', '18 h 17', true], ['Isha', '19 h 26', true]];
  const rows = prieres.map(([n, h, on], i) => `<div style="${s({ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '52px', borderTop: i ? '1px solid ' + C.chauxProfond : 'none' })}"><span style="${s({ width: '10px', height: '10px', borderRadius: '2px', background: C[L.WIN[i]], transform: 'rotate(45deg)' })}"></span><span style="${s({ flex: '1', fontWeight: '500' })}">${n}</span><span style="${s({ color: C.encre2, fontSize: '15px', fontVariantNumeric: 'tabular-nums' })}">${h}</span>${sw(on, 'Verrou à ' + n)}</div>`).join('');
  const inner = `
<div style="${s({ padding: '56px 24px 0', display: 'flex', flexDirection: 'column', gap: '14px' })}">
  <div style="${s({ display: 'flex', alignItems: 'center', gap: '8px' })}">
    <button type="button" aria-label="Retour" style="${s({ width: '40px', height: '40px', marginLeft: '-8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: 'pointer' })}">${icon('back', 22, C.encre, 2)}</button>
  </div>
  <div style="${s({ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '-8px' })}">
    ${h1('Verrou des prières', { size: 28 })}
    ${p('Après l’adhan, tes apps choisies se mettent en pause jusqu’à ta prière, au plus tard jusqu’à la fin de son temps.', { size: 15.5, color: C.encre2 })}
  </div>
  <div role="radiogroup" aria-label="Rigueur du verrou" style="${s({ display: 'flex', gap: '4px', padding: '4px', borderRadius: '14px', background: C.chauxProfond })}">${seg}</div>
  ${p('Ferme : tes apps se mettent en pause 10 minutes après l’adhan. Elles se rouvrent quand tu touches « J’ai prié » ou quand le téléphone reste posé 6 minutes.', { size: 14.5, color: C.encre, lh: '1.45', margin: '-4px 0 0' })}
  <div style="${s({ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '12px 14px', borderRadius: '14px', border: '1.5px solid ' + C.trait, fontSize: '14px', lineHeight: '1.45' })}">${icon('clock', 18, C.encre, 2)}<span>Assouplir prend effet demain. Durcir prend effet tout de suite.</span></div>
  <div style="${s({ background: C.blanc, borderRadius: '18px', padding: '4px 16px' })}">${rows}</div>
  <div style="${s({ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '14px', lineHeight: '1.45', color: C.encre2 })}">
    <span>Méthode : 12° (Musulmans de France), Asr selon la majorité. <a href="#" style="${s({ color: C.encre, fontWeight: '500' })}">Changer de méthode ou de mosquée</a></span>
    <span>Toujours ouverts : Téléphone, Messages, Plans, Réglages, Mahla.</span>
  </div>
</div>`;
  return screen(inner);
}

function securiteAlcool() {
  const inner = `
<div style="${s({ padding: '60px 24px 0', display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box' })}">
  <div style="${s({ display: 'flex', alignItems: 'center', gap: '10px', color: C.encre2, fontSize: '14px' })}">${icon('shield', 20, C.encre2, 2)}<span>Ta sécurité d’abord</span></div>
  <div style="${s({ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '12px' })}">
    ${h1('Avant d’arrêter l’alcool d’un coup, parles-en à un médecin.', { size: 26 })}
    ${p('Ce que tu décris peut vouloir dire que ton corps s’est habitué à l’alcool. Un arrêt brutal peut alors provoquer tremblements, convulsions ou confusion. Arrêter avec l’aide d’un médecin réduit fortement ces risques.', { size: 16 })}
    ${p('C’est la façon prudente de commencer.', { size: 16, color: C.encre2 })}
  </div>
  <a href="#" style="${s({ marginTop: '22px', display: 'flex', alignItems: 'center', gap: '14px', padding: '16px', borderRadius: '18px', background: C.blanc, textDecoration: 'none', color: C.encre })}">
    <span style="${s({ width: '44px', height: '44px', borderRadius: '12px', background: C.encre, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: '0' })}">${icon('phone', 22, '#FFFFFF', 2)}</span>
    <span style="${s({ flex: '1', display: 'flex', flexDirection: 'column', gap: '1px' })}">
      <span style="${s({ fontWeight: '600', fontSize: '16px' })}">Alcool Info Service</span>
      <span style="${s({ fontSize: '15px', fontVariantNumeric: 'tabular-nums' })}">0 980 980 930</span>
      <span style="${s({ fontSize: '13.5px', color: C.encre2 })}">7 jours sur 7, de 8 h à 23 h, anonyme</span>
    </span>
    ${icon('chevron', 20, C.encre2)}
  </a>
  <a href="#" style="${s({ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '18px', border: '1.5px solid ' + C.trait, textDecoration: 'none', color: C.encre })}">
    <span style="${s({ flex: '1', fontWeight: '500', fontSize: '15.5px' })}">Trouver une consultation gratuite près de chez moi</span>
    ${icon('chevron', 20, C.encre2)}
  </a>
  <div role="note" style="${s({ marginTop: '18px', display: 'flex', gap: '12px', alignItems: 'flex-start', fontSize: '14.5px', lineHeight: '1.45' })}">
    <span><strong style="${s({ fontWeight: '600' })}">Urgence :</strong> si tu trembles, transpires beaucoup, ou vois ou entends des choses inhabituelles après avoir arrêté, appelle le 15 ou le 112.</span>
  </div>
  <div style="${s({ marginTop: 'auto', paddingTop: '16px', paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '6px' })}">
    ${btn('J’ai compris, continuer')}
    ${btn('Pourquoi cette question ?', { kind: 'text' })}
  </div>
</div>`;
  return screen(inner);
}

// ---------- Planche de charte ----------
function charte() {
  const W = 1280;
  const sec = (t) => `<h2 style="${s({ margin: '0 0 18px', fontFamily: F.kufi, fontWeight: '600', fontSize: '24px', lineHeight: '1.2', wordSpacing: '0.08em' })}">${t}</h2>`;
  const etats = [
    ['tenue', 'Tenue', 'Émaillée, à sa couleur.'],
    ['reprise', 'Reprise', 'Manquée, puis la suivante tenue : filet d’or.'],
    ['terre', 'En terre', 'Manquée. Terre cuite, jamais rouge.'],
    ['dispense', 'Dispense', 'Pause discrète, sans raison à donner.'],
    ['encours', 'En cours', 'Fenêtre ouverte maintenant.'],
    ['avenir', 'À venir', 'Contour seul.'],
  ];
  const etatsHtml = etats.map(([st, t, d]) => `<div style="${s({ display: 'flex', gap: '12px', alignItems: 'center' })}">${tile(52, [st, st, st, st, st], { label: t, glaze: st === 'tenue' })}<div style="${s({ display: 'flex', flexDirection: 'column' })}"><span style="${s({ fontWeight: '600', fontSize: '15px' })}">${t}</span><span style="${s({ fontSize: '13.5px', color: C.encre2, lineHeight: '1.35' })}">${d}</span></div></div>`).join('');

  const pal = [
    ['chaux', 'Chaux', 'Fond clair'], ['chauxProfond', 'Chaux profonde', 'Séparateurs, boutons discrets'], ['encre', 'Encre', 'Texte, fonds sombres, Stop'],
    ['w1', 'Turquoise', 'Fajr à Dhuhr'], ['w2', 'Miel', 'Dhuhr à Asr'], ['w3', 'Émeraude', 'Asr à Maghrib'],
    ['w4', 'Aubergine', 'Maghrib à Isha'], ['w5', 'Cobalt', 'Isha à Fajr'], ['terre', 'Terre', 'Fenêtre manquée'],
    ['or', 'Or', 'Filet de reprise'], ['encre2', 'Encre douce', 'Texte secondaire'], ['trait', 'Trait', 'Contours'],
  ];
  const palHtml = pal.map(([k, n, r]) => `<div style="${s({ display: 'flex', flexDirection: 'column', gap: '6px' })}"><span style="${s({ height: '56px', borderRadius: '10px', background: C[k], border: k === 'chaux' ? '1px solid ' + C.trait : 'none' })}"></span><span style="${s({ fontWeight: '600', fontSize: '14px', lineHeight: '1.2' })}">${n}</span><span style="${s({ fontSize: '12.5px', color: C.encre2, lineHeight: '1.3' })}">${C[k].toUpperCase()}<br>${r}</span></div>`).join('');

  const principes = [
    ['On compte des fenêtres, pas des séries.', 'Cinq départs par jour. Le compteur du mois ne redescend jamais.'],
    ['Un écart n’efface rien.', 'Ce qui est tenu reste tenu. La fenêtre suivante peut devenir une reprise.'],
    ['Rien à prouver.', 'Aucune preuve de prière n’est demandée. Le verrou se lève sur parole, ou téléphone posé.'],
    ['La friction se choisit à froid.', 'Assouplir attend le lendemain, durcir s’applique tout de suite.'],
    ['Discret par défaut.', 'Le cercle voit combien ont tenu, jamais qui, ni quoi.'],
  ];
  const prHtml = principes.map(([t, d], i) => `<div style="${s({ display: 'flex', gap: '14px', padding: '12px 0', borderTop: i ? '1px solid ' + C.chauxProfond : 'none' })}"><span style="${s({ marginTop: '4px', flexShrink: '0' })}">${tile(18, ['tenue', 'tenue', 'tenue', 'tenue', 'tenue'], { glaze: false, gap: 0.8, label: 'Principe' })}</span><div style="${s({ display: 'flex', flexDirection: 'column', gap: '2px' })}"><span style="${s({ fontWeight: '600', fontSize: '16px' })}">${t}</span><span style="${s({ fontSize: '14.5px', color: C.encre2, lineHeight: '1.45' })}">${d}</span></div></div>`).join('');

  const vocab = [
    ['un écart', 'une rechute'], ['tenir une fenêtre', 'être clean'], ['une reprise', 'un reset, recommencer à zéro'],
    ['une envie, une habitude', 'accro, addict (pour parler de la personne)'], ['pause discrète', 'règles, maladie (à l’écran)'], ['garder son regard', 'porno, NoFap, reboot'],
    ['ta prière reste entre toi et Allah', 'prouve que tu as prié'],
  ];
  const vHtml = vocab.map(([a, b], i) => `<tr><td style="${s({ padding: '9px 16px 9px 0', borderTop: i ? '1px solid ' + C.chauxProfond : 'none', fontWeight: '500', verticalAlign: 'top' })}">${a}</td><td style="${s({ padding: '9px 0', borderTop: i ? '1px solid ' + C.chauxProfond : 'none', color: C.encre2, verticalAlign: 'top' })}">${b}</td></tr>`).join('');

  const html = `
<div style="${s({ width: W + 'px', boxSizing: 'border-box', padding: '56px 64px 64px', background: C.chaux, color: C.encre, fontFamily: F.texte, fontSize: '16px', lineHeight: '1.5' })}">
  <header style="${s({ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '32px', paddingBottom: '28px', borderBottom: '1.5px solid ' + C.encre })}">
    <div style="${s({ display: 'flex', alignItems: 'center', gap: '20px' })}">
      ${tile(72, ['tenue', 'tenue', 'tenue', 'tenue', 'tenue'], { label: 'Carreau, signe de l’app' })}
      <div style="${s({ display: 'flex', flexDirection: 'column' })}">
        <h1 style="${s({ margin: '0', fontFamily: F.kufi, fontWeight: '700', fontSize: '48px', lineHeight: '1', wordSpacing: '0.08em' })}">${APP.name} <span lang="ar" dir="rtl" style="${s({ fontWeight: '600', color: C.w5 })}">${APP.ar}</span></h1>
        <span style="${s({ marginTop: '8px', fontSize: '17px', color: C.encre2 })}">Charte visuelle et de langage. Nom de travail, à confirmer.</span>
      </div>
    </div>
    <span style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '22px', color: C.encre2 })}">Cinq départs par jour</span>
  </header>

  <div style="${s({ marginTop: '40px', display: 'grid', gridTemplateColumns: '372px 1fr 290px', gap: '44px' })}">
    <section>
      ${sec('Le carreau')}
      <div style="${s({ display: 'flex', gap: '20px', alignItems: 'center' })}">
        ${tile(150, ['tenue', 'tenue', 'tenue', 'tenue', 'tenue'], { label: 'Anatomie du carreau' })}
        <div style="${s({ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '14px', lineHeight: '1.35' })}">
          <span style="${s({ color: C.w1Texte, fontWeight: '600' })}">Haut gauche : Fajr à Dhuhr</span>
          <span style="${s({ color: C.w2Texte, fontWeight: '600' })}">Haut droit : Dhuhr à Asr</span>
          <span style="${s({ color: C.w3, fontWeight: '600' })}">Bas droit : Asr à Maghrib</span>
          <span style="${s({ color: C.w4, fontWeight: '600' })}">Bas gauche : Maghrib à Isha</span>
          <span style="${s({ color: C.w5, fontWeight: '600' })}">Centre : Isha à Fajr</span>
        </div>
      </div>
      ${p('Les coins suivent la course du soleil ; la nuit occupe le cœur. Un jour, un carreau ; trente carreaux font la mosaïque du mois. Le dessin est l’étoile de Grenade, d’après les mosaïques nasrides de l’Alhambra.', { size: 14.5, color: C.encre2, margin: '16px 0 22px' })}
      <div style="${s({ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px 18px' })}">${etatsHtml}</div>
    </section>

    <section>
      ${sec('Couleurs')}
      <div style="${s({ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '18px 14px' })}">${palHtml}</div>
      ${p('Texte encre sur turquoise et miel ; texte blanc sur émeraude, aubergine, cobalt et encre. La terre ne porte jamais de texte. Aucun rouge dans l’app : une fenêtre manquée n’est pas une alerte.', { size: 14.5, color: C.encre2, margin: '20px 0 0' })}
    </section>

    <section>
      ${sec('Lettres')}
      <div style="${s({ display: 'flex', flexDirection: 'column', gap: '14px' })}">
        <div>
          <div style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '34px', lineHeight: '1.1', wordSpacing: '0.08em' })}">Reem Kufi</div>
          <div style="${s({ fontSize: '13.5px', color: C.encre2 })}">Titres, chiffres, bouton Stop. Latin et arabe.</div>
        </div>
        <div style="${s({ display: 'flex', alignItems: 'center', gap: '18px' })}">
          <span style="${s({ position: 'relative', width: '88px', height: '88px' })}">${octagon(88, C.nuit)}<span lang="ar" dir="rtl" style="${s({ position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.kufi, fontWeight: '700', fontSize: '36px', color: '#FFFFFF' })}">قف</span></span>
          <span lang="ar" dir="rtl" style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '40px', color: C.w3 })}">الصبر</span>
        </div>
        <div style="${s({ paddingTop: '8px', borderTop: '1px solid ' + C.trait })}">
          <div style="${s({ fontWeight: '600', fontSize: '22px', lineHeight: '1.25' })}">Readex Pro</div>
          <div style="${s({ fontSize: '15px', lineHeight: '1.5' })}">Interface et lecture. Une seule famille pour le français et l’arabe, chiffres réguliers pour les horaires : 18 h 17.</div>
        </div>
        <div style="${s({ display: 'flex', alignItems: 'baseline', gap: '14px', color: C.encre2, fontSize: '13px' })}">
          <span style="${s({ fontFamily: F.kufi, fontSize: '30px', color: C.encre })}">30</span><span style="${s({ fontFamily: F.kufi, fontSize: '26px', color: C.encre })}">26</span><span style="${s({ fontSize: '20px', color: C.encre })}">20</span><span style="${s({ fontSize: '16px', color: C.encre })}">16</span><span style="${s({ fontSize: '14px', color: C.encre })}">14</span><span>échelle, en points</span>
        </div>
      </div>
    </section>
  </div>

  <div style="${s({ marginTop: '48px', paddingTop: '36px', borderTop: '1.5px solid ' + C.encre, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '56px' })}">
    <section>
      ${sec('Principes')}
      ${prHtml}
    </section>
    <section>
      ${sec('Les mots')}
      <table style="${s({ width: '100%', borderCollapse: 'collapse', fontSize: '15px', lineHeight: '1.4' })}">
        <thead><tr><th scope="col" style="${s({ textAlign: 'left', paddingBottom: '8px', fontSize: '14px', fontWeight: '600', color: C.w3 })}">On dit</th><th scope="col" style="${s({ textAlign: 'left', paddingBottom: '8px', fontSize: '14px', fontWeight: '600', color: C.encre2 })}">On évite</th></tr></thead>
        <tbody>${vHtml}</tbody>
      </table>
      ${p('Tutoiement, phrases courtes, verbes simples. Jamais de honte, jamais de défi chiffré sur l’alcool. Aucune citation religieuse sans relecture par un référent.', { size: 14.5, color: C.encre2, margin: '16px 0 0' })}
    </section>
  </div>
</div>`;
  return html;
}

module.exports = {
  '13-accueil-fenetres': { title: 'Première ouverture : cinq départs par jour', html: onboarding },
  '14-choix-habitudes': { title: 'Choix des habitudes', html: cibles },
  '15-reglages-verrou': { title: 'Réglages du verrou des prières', html: verrouReglages },
  '16-securite-alcool': { title: 'Sécurité alcool', html: securiteAlcool },
  '00-charte': { title: 'Charte visuelle et de langage', html: charte, w: 1280, h: 1392 },
};
