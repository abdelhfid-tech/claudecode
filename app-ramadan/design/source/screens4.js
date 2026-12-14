const lib = require('./lib');
const { APP, L, C, F, WIN, s, tile, octagon, icon, btn, screen, h1, p } = lib;

// Étapes d'accueil, choix des habitudes, réglages du verrou, sécurité alcool.

function etapes(n, total, dark) {
  const seg = [];
  for (let i = 0; i < total; i++) seg.push(`<span style="${s({ flex: '1', height: '4px', borderRadius: '2px', background: i < n ? (dark ? '#FFFFFF' : C.encre) : (dark ? 'rgba(255,255,255,0.2)' : C.trait) })}"></span>`);
  return `<div role="progressbar" aria-label="${L(`Étape ${n} sur ${total}`, `Step ${n} of ${total}`)}" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${n}" style="${s({ display: 'flex', gap: '6px' })}">${seg.join('')}</div>`;
}

function onboarding() {
  const T = 196; // carreau
  const lab = (txt, col, st) => `<span style="${s(Object.assign({ position: 'absolute', fontSize: '14px', fontWeight: '600', color: col, whiteSpace: 'nowrap', lineHeight: '1.2' }, st))}">${txt}</span>`;
  const inner = `
<div style="${s({ padding: '60px 24px 0', display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box' })}">
  ${etapes(1, 6)}
  <div style="${s({ marginTop: '44px', display: 'flex', justifyContent: 'center' })}">
    <div style="${s({ position: 'relative', width: '342px', height: '268px' })}">
      <div style="${s({ position: 'absolute', left: '73px', top: '36px' })}">${tile(T, ['tenue', 'tenue', 'tenue', 'tenue', 'tenue'], { label: L('Un carreau : cinq parts, une par fenêtre entre deux prières', 'One tile: five parts, one for each window between two prayers') })}</div>
      ${lab(L('Fajr à Dhuhr', 'Fajr to Dhuhr'), C.w1Texte, { left: '0', top: '6px' })}
      ${lab(L('Dhuhr à Asr', 'Dhuhr to Asr'), C.w2Texte, { right: '0', top: '6px' })}
      ${lab(L('Asr à Maghrib', 'Asr to Maghrib'), C.w3, { right: '0', bottom: '6px' })}
      ${lab(L('Maghrib à Isha', 'Maghrib to Isha'), C.w4, { left: '0', bottom: '6px' })}
      <span style="${s({ position: 'absolute', left: '73px', top: '36px', width: T + 'px', height: T + 'px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: '600', color: '#FFFFFF' })}">${L('Isha à Fajr', 'Isha to Fajr')}</span>
    </div>
  </div>
  <div style="${s({ marginTop: '36px', display: 'flex', flexDirection: 'column', gap: '12px' })}">
    ${h1(L('Cinq nouveaux départs par jour.', 'Five fresh starts a day.'), { size: 30 })}
    ${p(L('Chaque prière ouvre une fenêtre. Tiens-la jusqu’à la prière suivante et sa part du carreau prend sa couleur. Un jour fait un carreau, trente carreaux font le mois.', 'Each prayer opens a window. Hold it until the next prayer and its part of the tile takes on its colour. A day makes a tile, thirty tiles make the month.'), { size: 16.5 })}
    ${p(L('Une fenêtre manquée ne casse rien. La suivante est un nouveau départ.', 'A missed window breaks nothing. The next one is a fresh start.'), { size: 16.5, color: C.encre2 })}
  </div>
  <div style="${s({ marginTop: 'auto', paddingBottom: '40px' })}">${btn(L('Continuer', 'Continue'))}</div>
</div>`;
  return screen(inner);
}

function cibles() {
  const opts = [
    [L('Le défilement sans fin', 'Endless scrolling'), L('Réseaux, vidéos courtes, notifications', 'Social media, short videos, notifications'), true, false],
    [L('La cigarette, la chicha ou la vape', 'Cigarettes, shisha or vaping'), L('Avec un plan pour les heures de jeûne et les soirées', 'With a plan for fasting hours and evenings'), true, false],
    [L('L’alcool', 'Alcohol'), L('Quelques questions de sécurité d’abord', 'A few safety questions first'), false, false],
    [L('Garder mon regard', 'Guarding my gaze'), L('Espace discret, verrouillé, jamais partagé', 'Private space, locked, never shared'), false, true],
    [L('Les paris et jeux d’argent', 'Betting and gambling'), L('Pause des apps de paris, aide spécialisée', 'Betting apps paused, specialist help'), false, false],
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
    ${h1(L('Qu’est-ce qui te prend le plus ?', 'What has the strongest hold on you?'), { size: 28 })}
    ${p(L('Choisis une ou deux habitudes pour ce Ramadan. Tu pourras en ajouter plus tard.', 'Pick one or two habits for this Ramadan. You can add more later.'), { size: 16, color: C.encre2 })}
  </div>
  <fieldset style="${s({ margin: '24px 0 0', padding: '0', border: 'none', display: 'flex', flexDirection: 'column', gap: '10px' })}">
    <legend style="${s({ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' })}">${L('Habitudes à travailler', 'Habits to work on')}</legend>
    ${rows}
  </fieldset>
  <div style="${s({ marginTop: '18px', display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '14px', lineHeight: '1.45', color: C.encre2 })}">${icon('lock', 18, C.encre2, 2)}<span>${L('Tes choix restent sur ton téléphone. Personne, pas même ta cordée, ne les voit.', 'Your choices stay on your phone. No one sees them, not even your group.')}</span></div>
  <div style="${s({ marginTop: 'auto', paddingBottom: '40px' })}">${btn(L('Continuer avec 2 habitudes', 'Continue with 2 habits'))}</div>
</div>`;
  return screen(inner);
}

function verrouReglages() {
  const niv = [[L('Doux', 'Gentle'), false], [L('Ferme', 'Firm'), true], [L('Strict', 'Strict'), false]];
  const seg = niv.map(([t, on]) => `<label style="${s({ flex: '1', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '11px', background: on ? C.blanc : 'transparent', boxShadow: on ? '0 1px 2px rgba(19,32,58,0.18)' : 'none', fontSize: '15.5px', fontWeight: on ? '600' : '500', cursor: 'pointer' })}"><input type="radio" name="niveau"${on ? ' checked' : ''} style="${s({ position: 'absolute', opacity: '0', width: '1px', height: '1px' })}">${t}</label>`).join('');
  const sw = (on, lab) => `<span role="switch" aria-checked="${on}" aria-label="${lab}" tabindex="0" style="${s({ width: '50px', height: '30px', borderRadius: '15px', background: on ? C.w3 : C.trait, position: 'relative', flexShrink: '0', display: 'block' })}"><span style="${s({ position: 'absolute', top: '3px', left: on ? '23px' : '3px', width: '24px', height: '24px', borderRadius: '12px', background: '#FFFFFF', boxShadow: '0 1px 2px rgba(0,0,0,0.2)' })}"></span></span>`;
  const prieres = [['Fajr', L('06 h 43', '6:43 am'), true], ['Dhuhr', L('13 h 04', '1:04 pm'), true], ['Asr', L('15 h 48', '3:48 pm'), true], ['Maghrib', L('18 h 17', '6:17 pm'), true], ['Isha', L('19 h 26', '7:26 pm'), true]];
  const rows = prieres.map(([n, h, on], i) => `<div style="${s({ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '52px', borderTop: i ? '1px solid ' + C.chauxProfond : 'none' })}"><span style="${s({ width: '10px', height: '10px', borderRadius: '2px', background: C[WIN[i]], transform: 'rotate(45deg)' })}"></span><span style="${s({ flex: '1', fontWeight: '500' })}">${n}</span><span style="${s({ color: C.encre2, fontSize: '15px', fontVariantNumeric: 'tabular-nums' })}">${h}</span>${sw(on, L('Verrou à ' + n, n + ' lock'))}</div>`).join('');
  const inner = `
<div style="${s({ padding: '56px 24px 0', display: 'flex', flexDirection: 'column', gap: '14px' })}">
  <div style="${s({ display: 'flex', alignItems: 'center', gap: '8px' })}">
    <button type="button" aria-label="${L('Retour', 'Back')}" style="${s({ width: '40px', height: '40px', marginLeft: '-8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: 'pointer' })}">${icon('back', 22, C.encre, 2)}</button>
  </div>
  <div style="${s({ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '-8px' })}">
    ${h1(L('Verrou des prières', 'Prayer lock'), { size: 28 })}
    ${p(L('Après l’adhan, tes apps choisies se mettent en pause jusqu’à ta prière, au plus tard jusqu’à la fin de son temps.', 'After the adhan, your chosen apps pause until you pray, or at the latest until that prayer’s time ends.'), { size: 15.5, color: C.encre2 })}
  </div>
  <div role="radiogroup" aria-label="${L('Rigueur du verrou', 'Lock strength')}" style="${s({ display: 'flex', gap: '4px', padding: '4px', borderRadius: '14px', background: C.chauxProfond })}">${seg}</div>
  ${p(L('Ferme : tes apps se mettent en pause 10 minutes après l’adhan. Elles se rouvrent quand tu touches « J’ai prié » ou quand le téléphone reste posé 6 minutes.', 'Firm: your apps pause 10\u00a0minutes after the adhan. They reopen when you tap “I’ve prayed” or when the phone stays face down for 6\u00a0minutes.'), { size: 14.5, color: C.encre, lh: '1.45', margin: '-4px 0 0' })}
  <div style="${s({ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '12px 14px', borderRadius: '14px', border: '1.5px solid ' + C.trait, fontSize: '14px', lineHeight: '1.45' })}">${icon('clock', 18, C.encre, 2)}<span>${L('Assouplir prend effet demain. Durcir prend effet tout de suite.', 'Loosening takes effect tomorrow. Tightening takes effect right away.')}</span></div>
  <div style="${s({ background: C.blanc, borderRadius: '18px', padding: '4px 16px' })}">${rows}</div>
  <div style="${s({ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '14px', lineHeight: '1.45', color: C.encre2 })}">
    <span>${L('Méthode : 12° (Musulmans de France), Asr selon la majorité.', 'Method: 12° (Muslims of France), Asr per the majority view.')} <a href="#" style="${s({ color: C.encre, fontWeight: '500' })}">${L('Changer de méthode ou de mosquée', 'Change method or mosque')}</a></span>
    <span>${L(`Toujours ouverts : Téléphone, Messages, Plans, Réglages, ${APP.name}, Deen4kids.`, `Always open: Phone, Messages, Maps, Settings, ${APP.name}, Deen4kids.`)}</span>
  </div>
</div>`;
  return screen(inner);
}

function securiteAlcool() {
  const inner = `
<div style="${s({ padding: '60px 24px 0', display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box' })}">
  <div style="${s({ display: 'flex', alignItems: 'center', gap: '10px', color: C.encre2, fontSize: '14px' })}">${icon('shield', 20, C.encre2, 2)}<span>${L('Ta sécurité d’abord', 'Your safety first')}</span></div>
  <div style="${s({ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '12px' })}">
    ${h1(L('Avant d’arrêter l’alcool d’un coup, parles-en à un médecin.', 'Before you stop drinking all at once, talk to a doctor.'), { size: 26 })}
    ${p(L('Ce que tu décris peut vouloir dire que ton corps s’est habitué à l’alcool. Un arrêt brutal peut alors provoquer tremblements, convulsions ou confusion. Arrêter avec l’aide d’un médecin réduit fortement ces risques.', 'What you describe may mean your body has got used to alcohol. Stopping suddenly can then cause shaking, seizures or confusion. Stopping with a doctor’s help greatly reduces these risks.'), { size: 16 })}
    ${p(L('C’est la façon prudente de commencer.', 'That’s the careful way to start.'), { size: 16, color: C.encre2 })}
  </div>
  <a href="#" style="${s({ marginTop: '22px', display: 'flex', alignItems: 'center', gap: '14px', padding: '16px', borderRadius: '18px', background: C.blanc, textDecoration: 'none', color: C.encre })}">
    <span style="${s({ width: '44px', height: '44px', borderRadius: '12px', background: C.encre, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: '0' })}">${icon('phone', 22, '#FFFFFF', 2)}</span>
    <span style="${s({ flex: '1', display: 'flex', flexDirection: 'column', gap: '1px' })}">
      <span style="${s({ fontWeight: '600', fontSize: '16px' })}">${L('Alcool Info Service', '[Local alcohol helpline]')}</span>
      <span style="${s({ fontSize: '15px', fontVariantNumeric: 'tabular-nums' })}">${L('0 980 980 930', '[phone number]')}</span>
      <span style="${s({ fontSize: '13.5px', color: C.encre2 })}">${L('7 jours sur 7, de 8 h à 23 h, anonyme', '[Opening hours]')}</span>
    </span>
    ${icon('chevron', 20, C.encre2)}
  </a>
  <a href="#" style="${s({ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '18px', border: '1.5px solid ' + C.trait, textDecoration: 'none', color: C.encre })}">
    <span style="${s({ flex: '1', fontWeight: '500', fontSize: '15.5px' })}">${L('Trouver une consultation gratuite près de chez moi', 'Find a consultation near me')}</span>
    ${icon('chevron', 20, C.encre2)}
  </a>
  <div role="note" style="${s({ marginTop: '18px', display: 'flex', gap: '12px', alignItems: 'flex-start', fontSize: '14.5px', lineHeight: '1.45' })}">
    <span><strong style="${s({ fontWeight: '600' })}">${L('Urgence :', 'Emergency:')}</strong> ${L('si tu trembles, transpires beaucoup, ou vois ou entends des choses inhabituelles après avoir arrêté, appelle le 15 ou le 112.', 'if you’re shaking, sweating a lot, or seeing or hearing unusual things after stopping, call [emergency number].')}</span>
  </div>
  <div style="${s({ marginTop: 'auto', paddingTop: '16px', paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '6px' })}">
    ${btn(L('J’ai compris, continuer', 'Got it, continue'))}
    ${btn(L('Pourquoi cette question ?', 'Why this question?'), { kind: 'text' })}
  </div>
</div>`;
  return screen(inner);
}

// ---------- Planche de charte ----------
function charte() {
  const W = 1280;
  const sec = (t) => `<h2 style="${s({ margin: '0 0 18px', fontFamily: F.kufi, fontWeight: '600', fontSize: '24px', lineHeight: '1.2', wordSpacing: '0.08em' })}">${t}</h2>`;
  const etats = [
    ['tenue', L('Tenue', 'Held'), L('Émaillée, à sa couleur.', 'Glazed, in its own colour.')],
    ['reprise', L('Reprise', 'Regained'), L('Manquée, puis la suivante tenue : filet d’or.', 'Missed, then the next one held: gold edge.')],
    ['terre', L('En terre', 'Left as clay'), L('Manquée. Terre cuite, jamais rouge.', 'Missed. Terracotta, never red.')],
    ['dispense', L('Dispense', 'Paused'), L('Pause discrète, sans raison à donner.', 'Quiet pause, no reason to give.')],
    ['encours', L('En cours', 'In progress'), L('Fenêtre ouverte maintenant.', 'Window open now.')],
    ['avenir', L('À venir', 'Upcoming'), L('Contour seul.', 'Outline only.')],
  ];
  const etatsHtml = etats.map(([st, t, d]) => `<div style="${s({ display: 'flex', gap: '12px', alignItems: 'center' })}">${tile(52, [st, st, st, st, st], { label: t, glaze: st === 'tenue' })}<div style="${s({ display: 'flex', flexDirection: 'column' })}"><span style="${s({ fontWeight: '600', fontSize: '15px' })}">${t}</span><span style="${s({ fontSize: '13.5px', color: C.encre2, lineHeight: '1.35' })}">${d}</span></div></div>`).join('');

  const pal = [
    ['chaux', L('Chaux', 'Limewash'), L('Fond clair', 'Light background')], ['chauxProfond', L('Chaux profonde', 'Deep limewash'), L('Séparateurs, boutons discrets', 'Dividers, quiet buttons')], ['encre', L('Encre', 'Ink'), L('Texte, fonds sombres, Stop', 'Text, dark backgrounds, Stop')],
    ['w1', L('Turquoise', 'Turquoise'), L('Fajr à Dhuhr', 'Fajr to Dhuhr')], ['w2', L('Miel', 'Honey'), L('Dhuhr à Asr', 'Dhuhr to Asr')], ['w3', L('Émeraude', 'Emerald'), L('Asr à Maghrib', 'Asr to Maghrib')],
    ['w4', L('Aubergine', 'Aubergine'), L('Maghrib à Isha', 'Maghrib to Isha')], ['w5', L('Cobalt', 'Cobalt'), L('Isha à Fajr', 'Isha to Fajr')], ['terre', L('Terre', 'Clay'), L('Fenêtre manquée', 'Missed window')],
    ['or', L('Or', 'Gold'), L('Filet de reprise', 'Regained edge')], ['encre2', L('Encre douce', 'Soft ink'), L('Texte secondaire', 'Secondary text')], ['trait', L('Trait', 'Line'), L('Contours', 'Outlines')],
  ];
  const palHtml = pal.map(([k, n, r]) => `<div style="${s({ display: 'flex', flexDirection: 'column', gap: '6px' })}"><span style="${s({ height: '56px', borderRadius: '10px', background: C[k], border: k === 'chaux' ? '1px solid ' + C.trait : 'none' })}"></span><span style="${s({ fontWeight: '600', fontSize: '14px', lineHeight: '1.2' })}">${n}</span><span style="${s({ fontSize: '12.5px', color: C.encre2, lineHeight: '1.3' })}">${C[k].toUpperCase()}<br>${r}</span></div>`).join('');

  const principes = [
    [L('On compte des fenêtres, pas des séries.', 'We count windows, not streaks.'), L('Cinq départs par jour. Le compteur du mois ne redescend jamais.', 'Five fresh starts a day. The month’s count never goes down.')],
    [L('Un écart n’efface rien.', 'A slip erases nothing.'), L('Ce qui est tenu reste tenu. La fenêtre suivante peut devenir une reprise.', 'What’s held stays held. The next window can win back the missed one.')],
    [L('Rien à prouver.', 'Nothing to prove.'), L('Aucune preuve de prière n’est demandée. Le verrou se lève sur parole, ou téléphone posé.', 'No proof of prayer is asked for. The lock lifts on your word, or with the phone face down.')],
    [L('La friction se choisit à froid.', 'Friction is chosen with a cool head.'), L('Assouplir attend le lendemain, durcir s’applique tout de suite.', 'Loosening waits until the next day, tightening applies right away.')],
    [L('Discret par défaut.', 'Private by default.'), L('La cordée voit combien ont tenu, jamais qui, ni quoi.', 'The group sees how many held, never who, or what.')],
  ];
  const prHtml = principes.map(([t, d], i) => `<div style="${s({ display: 'flex', gap: '14px', padding: '12px 0', borderTop: i ? '1px solid ' + C.chauxProfond : 'none' })}"><span style="${s({ marginTop: '4px', flexShrink: '0' })}">${tile(18, ['tenue', 'tenue', 'tenue', 'tenue', 'tenue'], { glaze: false, gap: 0.8, label: L('Principe', 'Principle') })}</span><div style="${s({ display: 'flex', flexDirection: 'column', gap: '2px' })}"><span style="${s({ fontWeight: '600', fontSize: '16px' })}">${t}</span><span style="${s({ fontSize: '14.5px', color: C.encre2, lineHeight: '1.45' })}">${d}</span></div></div>`).join('');

  const vocab = [
    [L('un écart', 'a slip'), L('une rechute', 'a relapse')], [L('tenir une fenêtre', 'hold a window'), L('être clean', 'be clean')], [L('une reprise', 'a regained window'), L('un reset, recommencer à zéro', 'a reset, back to zero')],
    [L('une envie, une habitude', 'an urge, a habit'), L('accro, addict (pour parler de la personne)', 'hooked, addict (of a person)')], [L('pause discrète', 'quiet pause'), L('règles, maladie (à l’écran)', 'period, illness (on screen)')], [L('garder son regard', 'guard your gaze'), L('porno, NoFap, reboot', 'porn, NoFap, reboot')],
    [L('ta prière reste entre toi et Allah', 'your prayer stays between you and Allah'), L('prouve que tu as prié', 'prove you prayed')],
  ];
  const vHtml = vocab.map(([a, b], i) => `<tr><td style="${s({ padding: '9px 16px 9px 0', borderTop: i ? '1px solid ' + C.chauxProfond : 'none', fontWeight: '500', verticalAlign: 'top' })}">${a}</td><td style="${s({ padding: '9px 0', borderTop: i ? '1px solid ' + C.chauxProfond : 'none', color: C.encre2, verticalAlign: 'top' })}">${b}</td></tr>`).join('');

  const html = `
<div style="${s({ width: W + 'px', boxSizing: 'border-box', padding: '56px 64px 64px', background: C.chaux, color: C.encre, fontFamily: F.texte, fontSize: '16px', lineHeight: '1.5', minHeight: L(undefined, '1392px') })}">
  <header style="${s({ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '32px', paddingBottom: '28px', borderBottom: '1.5px solid ' + C.encre })}">
    <div style="${s({ display: 'flex', alignItems: 'center', gap: '20px' })}">
      ${tile(72, ['tenue', 'tenue', 'tenue', 'tenue', 'tenue'], { label: L('Carreau, signe de l’app', 'Tile, the app’s mark') })}
      <div style="${s({ display: 'flex', flexDirection: 'column' })}">
        <h1 style="${s({ margin: '0', fontFamily: F.kufi, fontWeight: '700', fontSize: '48px', lineHeight: '1', wordSpacing: '0.08em' })}">${APP.name}${APP.ar ? ` <span lang="ar" dir="rtl" style="${s({ fontWeight: '600', color: C.w5 })}">${APP.ar}</span>` : ''}</h1>
        <span style="${s({ marginTop: '8px', fontSize: '17px', color: C.encre2 })}">${L('Charte visuelle et de langage. L’app des parents et des adultes, en complément de Deen4kids.', 'Visual and language guidelines. For parents and other adults, alongside Deen4kids.')}</span>
      </div>
    </div>
    <span style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '22px', color: C.encre2 })}">${L('Cinq départs par jour', 'Five fresh starts a day')}</span>
  </header>

  <div style="${s({ marginTop: '40px', display: 'grid', gridTemplateColumns: '372px 1fr 290px', gap: '44px' })}">
    <section>
      ${sec(L('Le carreau', 'The tile'))}
      <div style="${s({ display: 'flex', gap: '20px', alignItems: 'center' })}">
        ${tile(150, ['tenue', 'tenue', 'tenue', 'tenue', 'tenue'], { label: L('Anatomie du carreau', 'Anatomy of the tile') })}
        <div style="${s({ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '14px', lineHeight: '1.35' })}">
          <span style="${s({ color: C.w1Texte, fontWeight: '600' })}">${L('Haut gauche : Fajr à Dhuhr', 'Top left: Fajr to Dhuhr')}</span>
          <span style="${s({ color: C.w2Texte, fontWeight: '600' })}">${L('Haut droit : Dhuhr à Asr', 'Top right: Dhuhr to Asr')}</span>
          <span style="${s({ color: C.w3, fontWeight: '600' })}">${L('Bas droit : Asr à Maghrib', 'Bottom right: Asr to Maghrib')}</span>
          <span style="${s({ color: C.w4, fontWeight: '600' })}">${L('Bas gauche : Maghrib à Isha', 'Bottom left: Maghrib to Isha')}</span>
          <span style="${s({ color: C.w5, fontWeight: '600' })}">${L('Centre : Isha à Fajr', 'Centre: Isha to Fajr')}</span>
        </div>
      </div>
      ${p(L('Les coins suivent la course du soleil ; la nuit occupe le cœur. Un jour, un carreau ; trente carreaux font le mois. Le dessin est l’étoile de Grenade, d’après les mosaïques nasrides de l’Alhambra.', 'The corners follow the path of the sun; night sits at the heart. One day, one tile; thirty tiles make the month. The pattern is the Granada star, after the Nasrid mosaics of the Alhambra.'), { size: 14.5, color: C.encre2, margin: '16px 0 22px' })}
      <div style="${s({ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px 18px' })}">${etatsHtml}</div>
    </section>

    <section>
      ${sec(L('Couleurs', 'Colours'))}
      <div style="${s({ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '18px 14px' })}">${palHtml}</div>
      ${p(L('Texte encre sur turquoise et miel ; texte blanc sur émeraude, aubergine, cobalt et encre. La terre ne porte jamais de texte. Aucun rouge dans l’app : une fenêtre manquée n’est pas une alerte.', 'Ink text on turquoise and honey; white text on emerald, aubergine, cobalt and ink. Clay never carries text. No red anywhere in the app: a missed window is not an alert.'), { size: 14.5, color: C.encre2, margin: '20px 0 0' })}
    </section>

    <section>
      ${sec(L('Lettres', 'Typography'))}
      <div style="${s({ display: 'flex', flexDirection: 'column', gap: '14px' })}">
        <div>
          <div style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '34px', lineHeight: '1.1', wordSpacing: '0.08em' })}">Reem Kufi</div>
          <div style="${s({ fontSize: '13.5px', color: C.encre2 })}">${L('Titres, chiffres, bouton Stop. Latin et arabe.', 'Titles, figures, Stop button. Latin and Arabic.')}</div>
        </div>
        <div style="${s({ display: 'flex', alignItems: 'center', gap: '18px' })}">
          <span style="${s({ position: 'relative', width: '88px', height: '88px' })}">${octagon(88, C.nuit)}<span lang="ar" dir="rtl" style="${s({ position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.kufi, fontWeight: '700', fontSize: '36px', color: '#FFFFFF' })}">قف</span></span>
          <span lang="ar" dir="rtl" style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '40px', color: C.w3 })}">الصبر</span>
        </div>
        <div style="${s({ paddingTop: '8px', borderTop: '1px solid ' + C.trait })}">
          <div style="${s({ fontWeight: '600', fontSize: '22px', lineHeight: '1.25' })}">Readex Pro</div>
          <div style="${s({ fontSize: '15px', lineHeight: '1.5' })}">${L('Interface et lecture. Une seule famille pour le français et l’arabe, chiffres réguliers pour les horaires : 18 h 17.', 'Interface and reading. One family for Latin and Arabic script, uniform figures for prayer times: 6:17 pm.')}</div>
        </div>
        <div style="${s({ display: 'flex', alignItems: 'baseline', gap: '14px', color: C.encre2, fontSize: '13px' })}">
          <span style="${s({ fontFamily: F.kufi, fontSize: '30px', color: C.encre })}">30</span><span style="${s({ fontFamily: F.kufi, fontSize: '26px', color: C.encre })}">26</span><span style="${s({ fontSize: '20px', color: C.encre })}">20</span><span style="${s({ fontSize: '16px', color: C.encre })}">16</span><span style="${s({ fontSize: '14px', color: C.encre })}">14</span><span>${L('échelle, en points', 'scale, in points')}</span>
        </div>
      </div>
    </section>
  </div>

  <div style="${s({ marginTop: '48px', paddingTop: '36px', borderTop: '1.5px solid ' + C.encre, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '56px' })}">
    <section>
      ${sec(L('Principes', 'Principles'))}
      ${prHtml}
    </section>
    <section>
      ${sec(L('Les mots', 'Words'))}
      <table style="${s({ width: '100%', borderCollapse: 'collapse', fontSize: '15px', lineHeight: '1.4' })}">
        <thead><tr><th scope="col" style="${s({ textAlign: 'left', paddingBottom: '8px', fontSize: '14px', fontWeight: '600', color: C.w3 })}">${L('On dit', 'We say')}</th><th scope="col" style="${s({ textAlign: 'left', paddingBottom: '8px', fontSize: '14px', fontWeight: '600', color: C.encre2 })}">${L('On évite', 'We avoid')}</th></tr></thead>
        <tbody>${vHtml}</tbody>
      </table>
      ${p(L('Tutoiement, phrases courtes, verbes simples. Jamais de honte, jamais de défi chiffré sur l’alcool. Aucune citation religieuse sans relecture par un référent.', 'Address the reader as “you”, informally. Short sentences, simple verbs. No shaming, ever, and no number\u2011based challenges around alcohol. No religious quotation without review by a designated adviser.'), { size: 14.5, color: C.encre2, margin: '16px 0 0' })}
    </section>
  </div>
</div>`;
  return html;
}

module.exports = {
  '13-accueil-fenetres': { title: L('Première ouverture : cinq départs par jour', 'First launch: five fresh starts a day'), html: onboarding },
  '14-choix-habitudes': { title: L('Choix des habitudes', 'Choosing habits'), html: cibles },
  '15-reglages-verrou': { title: L('Réglages du verrou des prières', 'Prayer lock settings'), html: verrouReglages },
  '16-securite-alcool': { title: L('Sécurité alcool', 'Alcohol safety'), html: securiteAlcool },
  '00-charte': { title: L('Charte visuelle et de langage', 'Visual and language guidelines'), html: charte, w: 1280, h: 1392 },
};
