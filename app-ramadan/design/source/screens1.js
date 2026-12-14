const lib = require('./lib');
const { APP, L, C, F, s, px, tile, octagon, octPoints, icon, tabBar, btn, screen, h1, p } = lib;

// Contexte simulé : vendredi 19 février 2027, Ramadan jour 12, Paris, 16 h 39.
// Méthode 12° : Fajr 06:43, Dhuhr 13:04, Asr 15:48, Maghrib 18:17, Isha 19:26.

function accueil() {
  // Le jour va de Maghrib à Maghrib (D-19) : la soirée d'hier (w4, w5) a ouvert le carreau du jour 12.
  const today = ['tenue', 'tenue', 'encours', 'tenue', 'tenue'];
  const inner = `
<div style="${s({ padding: '64px 24px 0', display: 'flex', flexDirection: 'column', gap: '28px' })}">
  <header style="${s({ display: 'flex', flexDirection: 'column', gap: '2px' })}">
    ${h1(L('Ramadan, jour 12', 'Ramadan, day 12'), { size: 30 })}
    ${p(L('Vendredi 19 février, Paris', 'Friday 19 February, Paris'), { size: 15, color: C.encre2 })}
  </header>

  <section aria-label="${L('Fenêtre en cours', 'Current window')}" style="${s({ display: 'flex', gap: '20px', alignItems: 'center' })}">
    ${tile(136, today, { label: L("Carreau du jour : quatre fenêtres tenues depuis hier soir, la fenêtre d'Asr en cours", "Today's tile: four windows held since yesterday evening, the Asr window in progress") })}
    <div style="${s({ display: 'flex', flexDirection: 'column', gap: '6px' })}">
      <h2 style="${s({ margin: '0', fontFamily: F.kufi, fontWeight: '600', fontSize: '24px', lineHeight: '1.15', wordSpacing: '0.08em', color: C.w3 })}">${L('Asr à Maghrib', 'Asr to Maghrib')}</h2>
      ${p(L('Iftar à 18 h 17, dans 1 h 38', 'Iftar 6:17 pm, in 1h 38m'), { size: 15 })}
      <div style="${s({ display: 'flex', alignItems: 'center', gap: '6px', color: C.encre2, fontSize: '14px' })}">${icon('lock', 16, C.encre2, 2)}<span>${L('Verrou de Maghrib, mode ferme', 'Maghrib lock, firm\u00a0mode')}</span></div>
    </div>
  </section>

  ${p(L('4 fenêtres tenues depuis hier soir, 43 depuis le début du mois.', '4 windows held since yesterday evening, 43 so far this month.'), { size: 15, color: C.encre2, margin: '-8px 0 0' })}

  <button type="button" style="${s({ display: 'flex', alignItems: 'center', gap: '18px', padding: '18px', background: C.blanc, border: 'none', borderRadius: '24px', textAlign: 'left', cursor: 'pointer', fontFamily: F.texte, color: C.encre, boxShadow: '0 1px 0 ' + C.chauxProfond })}">
    <span style="${s({ position: 'relative', width: '104px', height: '104px', flexShrink: '0' })}">
      ${octagon(104, C.encre)}
      <span style="${s({ position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.kufi, fontWeight: '700', fontSize: '28px', color: '#FFFFFF' })}">Stop</span>
    </span>
    <span style="${s({ display: 'flex', flexDirection: 'column', gap: '4px' })}">
      <span style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '20px', lineHeight: '1.2', wordSpacing: '0.08em' })}">${L('Tu sens que tu glisses ?', 'Feel yourself slipping?')}</span>
      <span style="${s({ fontSize: '14.5px', lineHeight: '1.45', color: C.encre2 })}">${L('Quelques minutes pour reprendre la main. Tes apps à risque se mettent en pause.', 'A few minutes to take back control. Your risky apps go on pause.')}</span>
    </span>
  </button>

  <div style="${s({ display: 'flex', flexDirection: 'column' })}">
    <a href="#" style="${s({ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 0', borderTop: '1px solid ' + C.chauxProfond, textDecoration: 'none', color: C.encre })}">
      <span style="${s({ width: '40px', height: '40px', flexShrink: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.kufi, fontWeight: '600', fontSize: '18px', color: C.w3, border: '1.5px solid ' + C.w3, borderRadius: '10px' })}">12</span>
      <span style="${s({ flex: '1', display: 'flex', flexDirection: 'column' })}"><span style="${s({ fontWeight: '600', fontSize: '16px' })}">${L('L’envie monte, puis redescend', 'The urge rises, then falls')}</span><span style="${s({ fontSize: '14px', color: C.encre2 })}">${L('Leçon du jour, 2 minutes', 'Today’s lesson, 2 minutes')}</span></span>
      ${icon('chevron', 20, C.encre2)}
    </a>
    <a href="#" style="${s({ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 0', borderTop: '1px solid ' + C.chauxProfond, borderBottom: '1px solid ' + C.chauxProfond, textDecoration: 'none', color: C.encre })}">
      <span style="${s({ width: '40px', height: '40px', flexShrink: '0', display: 'flex', alignItems: 'center', justifyContent: 'center' })}">${icon('cercle', 26, C.w5, 1.9)}</span>
      <span style="${s({ flex: '1', display: 'flex', flexDirection: 'column' })}"><span style="${s({ fontWeight: '600', fontSize: '16px' })}">${L('Les cousins : 5 sur 6 ont tenu la nuit', 'Cousins: 5 of 6 held the night')}</span><span style="${s({ fontSize: '14px', color: C.encre2 })}">${L('Engagement après tarawih', 'After-tarawih commitment')}</span></span>
      ${icon('chevron', 20, C.encre2)}
    </a>
  </div>
</div>
${tabBar(0)}`;
  return screen(inner);
}

function stopRespirer() {
  const bg = C.encre;
  const rings = [260, 196, 132].map((sz, i) => {
    const off = (260 - sz) / 2;
    const fill = i === 2 ? C.w3 : 'none';
    const stroke = i === 2 ? 'none' : `rgba(255,255,255,${i === 0 ? 0.16 : 0.32})`;
    return `<polygon points="${octPoints(130, 130, sz / 2)}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  }).join('');
  const seg = (n) => [0, 1, 2, 3].map((i) => `<span style="${s({ flex: '1', height: '4px', borderRadius: '2px', background: i < n ? C.w3 : 'rgba(255,255,255,0.2)' })}"></span>`).join('');
  const inner = `
<div style="${s({ padding: '60px 24px 0', display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box' })}">
  <div style="${s({ display: 'flex', justifyContent: 'space-between', alignItems: 'center' })}">
    ${p(L('Stop, étape 1 sur 4 : respirer', 'Stop, step 1 of 4: breathe'), { size: 14, color: C.nuitTexte2 })}
    <button type="button" aria-label="${L('Quitter le protocole', 'Exit the protocol')}" style="${s({ width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '12px', cursor: 'pointer' })}">${icon('close', 20, '#FFFFFF', 2)}</button>
  </div>
  <div role="progressbar" aria-label="${L('Étape 1 sur 4', 'Step 1 of 4')}" aria-valuemin="1" aria-valuemax="4" aria-valuenow="1" style="${s({ marginTop: '14px', display: 'flex', gap: '6px' })}">${seg(1)}</div>

  <div style="${s({ marginTop: '44px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '28px' })}">
    <div style="${s({ position: 'relative', width: '260px', height: '260px' })}">
      <svg width="260" height="260" viewBox="0 0 260 260" aria-hidden="true" style="display: block">${rings}</svg>
      <span style="${s({ position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.kufi, fontWeight: '600', fontSize: '26px', color: '#FFFFFF' })}">${L('Expire', 'Exhale')}</span>
    </div>
    <div style="${s({ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' })}">
      ${h1(L('On s’arrête un instant.', 'Let’s stop for a moment.'), { size: 26, color: '#FFFFFF' })}
      ${p(L('Inspire par le nez, puis encore un peu. Expire longuement par la bouche, jusqu’au bout.', 'Inhale through your nose, then a little more. Exhale slowly through your mouth, all the way out.'), { size: 16, color: C.nuitTexte, max: '300px' })}
      ${p(L('Encore 47 secondes', '47 seconds left'), { size: 14, color: C.nuitTexte2 })}
    </div>
  </div>

  <div style="${s({ marginTop: 'auto', paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '14px' })}">
    <div style="${s({ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '14px', color: C.nuitTexte })}">${icon('lock', 18, C.nuitTexte, 2)}<span>${L('Instagram, TikTok et YouTube sont en pause pendant 10 minutes.', 'Instagram, TikTok and YouTube are paused for 10 minutes.')}</span></div>
    ${btn(L('Étape suivante', 'Next step'), { kind: 'quiet', dark: true })}
  </div>
</div>`;
  return screen(inner, { bg, fg: '#FFFFFF' });
}

function stopTracer() {
  // étoile à huit branches : deux carrés superposés
  const cx = 150, cy = 150, R = 112;
  const sq1 = [[cx - R * 0.707, cy - R * 0.707], [cx + R * 0.707, cy - R * 0.707], [cx + R * 0.707, cy + R * 0.707], [cx - R * 0.707, cy + R * 0.707]];
  const sq2 = [[cx, cy - R], [cx + R, cy], [cx, cy + R], [cx - R, cy]];
  const poly = (pts) => pts.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
  const traced = [sq2[0], sq2[1], sq2[2], [cx - R * 0.45, cy + R * 0.55]];
  const dots = sq1.concat(sq2).map((q) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="6" fill="#FFFFFF" fill-opacity="0.9"/>`).join('');
  const svg = `<svg width="300" height="300" viewBox="0 0 300 300" role="img" aria-label="${L('Motif à repasser : étoile à huit branches, à moitié tracée', 'Pattern to trace: eight-pointed star, half traced')}" style="display: block">
    <polygon points="${poly(sq1)}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="10" stroke-linejoin="round"/>
    <polygon points="${poly(sq2)}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="10" stroke-linejoin="round"/>
    <polyline points="${poly(traced)}" fill="none" stroke="${C.w3}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}
    <circle cx="${(cx - R * 0.45).toFixed(1)}" cy="${(cy + R * 0.55).toFixed(1)}" r="22" fill="#FFFFFF" fill-opacity="0.18" stroke="#FFFFFF" stroke-width="2"/>
  </svg>`;
  const opts = [['pen', L('Tracer le motif', 'Trace the star'), true], ['walk', L('Marcher 5 min', 'Walk 5 min'), false], ['water', L('Faire mes ablutions', 'Make wudu'), false], ['door', L('Changer de pièce', 'Change rooms'), false]];
  const chips = opts.map(([ic, t, on]) => `<button type="button" aria-pressed="${on}" style="${s({ display: 'flex', alignItems: 'center', gap: '8px', height: '44px', padding: '0 14px', borderRadius: '12px', border: on ? 'none' : '1.5px solid rgba(255,255,255,0.3)', background: on ? '#FFFFFF' : 'transparent', color: on ? C.encre : '#FFFFFF', fontFamily: F.texte, fontSize: '14.5px', fontWeight: on ? '600' : '400', cursor: 'pointer' })}">${icon(ic, 18, on ? C.encre : '#FFFFFF', 2)}${t}</button>`).join('');
  const inner = `
<div style="${s({ padding: '60px 0 0', display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box' })}">
  <div style="${s({ padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' })}">
    ${p(L('Stop, étape 3 sur 4 : changer de geste', 'Stop, step 3 of 4: change activity'), { size: 14, color: C.nuitTexte2 })}
    ${p(L('2 min 10', '2:10'), { size: 14, color: C.nuitTexte2 })}
  </div>
  <div style="${s({ padding: '12px 24px 0', display: 'flex', flexDirection: 'column', gap: '8px' })}">
    ${h1(L('Change de geste.', 'Change what you’re doing.'), { size: 26, color: '#FFFFFF' })}
    ${p(L('Une envie se nourrit d’images. Occupe tes yeux et tes mains, elle aura moins de prise.', 'An urge feeds on images. Keep your eyes and hands busy, and it will have less hold on you.'), { size: 15.5, color: C.nuitTexte })}
  </div>
  <div style="${s({ marginTop: '18px', padding: '0 24px', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' })}">${chips}</div>
  <div style="${s({ marginTop: '18px', display: 'flex', justifyContent: 'center' })}">${svg}</div>
  ${p(L('Repasse l’étoile du doigt, en suivant les points.', 'Trace the star with your finger, dot to dot.'), { size: 14.5, color: C.nuitTexte2, margin: '10px 24px 0' })}
  <div style="${s({ marginTop: 'auto', padding: '0 24px 40px', display: 'flex', gap: '10px' })}">
    ${btn(L('Toujours là', 'Still there'), { kind: 'secondary', dark: true, flex: '1', w: 'auto' })}
    ${btn(L('C’est passé', 'It’s passed'), { kind: 'primary', dark: true, flex: '1', w: 'auto' })}
  </div>
</div>`;
  return screen(inner, { bg: C.encre, fg: '#FFFFFF' });
}

function apresEcart() {
  // Vendredi 19 février, 18 h 17 : la fenêtre d'Asr du jour 12 est restée en terre ; le Maghrib ouvre le carreau du jour 13 (D-19).
  const hier = ['tenue', 'tenue', 'terre', 'tenue', 'tenue'];
  const neuf = ['avenir', 'avenir', 'avenir', 'encours', 'avenir'];
  const feel = [[L('Ça va', 'Okay'), false], [L('Lourd', 'Heavy'), true], [L('Très mal', 'Really bad'), false]];
  const pills = feel.map(([t, on]) => `<button type="button" aria-pressed="${on}" style="${s({ flex: '1', height: '48px', borderRadius: '12px', border: on ? '2px solid ' + C.encre : '1.5px solid ' + C.trait, background: on ? C.blanc : 'transparent', fontFamily: F.texte, fontSize: '15.5px', fontWeight: on ? '600' : '400', color: C.encre, cursor: 'pointer' })}">${t}</button>`).join('');
  const col = (tl, jour, swatch, txt) => `<div style="${s({ flex: '1', display: 'flex', flexDirection: 'column', gap: '8px' })}">
      ${tl}
      <span style="${s({ fontWeight: '600', fontSize: '14px', color: C.encre })}">${jour}</span>
      <span style="${s({ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: C.encre2, marginTop: '-6px' })}">${swatch}${txt}</span>
    </div>`;
  const inner = `
<div style="${s({ padding: '60px 24px 0', display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box' })}">
  <div style="${s({ display: 'flex', gap: '20px', alignItems: 'flex-start' })}">
    ${col(tile(104, hier, { label: L("Carreau du jour 12 : la fenêtre d'Asr est restée en terre", "Day 12 tile: the Asr window was left as clay") }), L('Jour 12', 'Day 12'), `<span style="${s({ width: '14px', height: '14px', background: C.terre, borderRadius: '3px', flexShrink: '0' })}"></span>`, L('Asr : en terre', 'Asr: left as clay'))}
    ${col(tile(104, neuf, { label: L('Carreau du jour 13 : la fenêtre de Maghrib est en cours', 'Day 13 tile: the Maghrib window is in progress') }), L('Jour 13', 'Day 13'), `<span style="${s({ width: '14px', height: '14px', background: 'rgba(107,45,92,0.3)', border: '2px solid ' + C.w4, borderRadius: '3px', boxSizing: 'border-box', flexShrink: '0' })}"></span>`, L('Maghrib : en cours', 'Maghrib: in progress'))}
  </div>

  <div style="${s({ marginTop: '28px', display: 'flex', flexDirection: 'column', gap: '12px' })}">
    ${h1(L('La fenêtre d’Asr est passée.', 'The Asr window is over.'), { size: 28 })}
    ${p(L('Celle de Maghrib a commencé à 18 h 17 et ouvre un nouveau carreau. Les 43 fenêtres que tu as tenues ce mois-ci restent tenues : un écart n’efface rien.', 'The Maghrib window began at 6:17 pm and opens a new tile. The 43 windows you held this month stay held: a slip erases nothing.'), { size: 16.5 })}
    ${p(L('Tiens celle-ci, et la fenêtre d’Asr recevra un filet d’or.', 'Hold this one, and the Asr window will get a gold edge.'), { size: 16.5, color: C.w4, weight: '500' })}
  </div>

  <fieldset style="${s({ margin: '30px 0 0', padding: '0', border: 'none', display: 'flex', flexDirection: 'column', gap: '12px' })}">
    <legend style="${s({ padding: '0', marginBottom: '12px', fontWeight: '600', fontSize: '16px' })}">${L('Comment te sens-tu, là ?', 'How are you feeling right now?')}</legend>
    <div style="${s({ display: 'flex', gap: '10px' })}">${pills}</div>
  </fieldset>

  <div style="${s({ marginTop: 'auto', paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '6px' })}">
    ${btn(L('Préparer la fenêtre de Maghrib', 'Get ready for the Maghrib window'))}
    ${btn(L('Plus tard', 'Later'), { kind: 'text' })}
  </div>
</div>`;
  return screen(inner);
}

module.exports = {
  '01-accueil': { title: L('Accueil, fenêtre en cours', 'Home, current window'), html: accueil },
  '02-stop-respirer': { title: L('Stop, étape 1 : respirer', 'Stop, step 1: breathe'), html: stopRespirer },
  '03-stop-tracer': { title: L('Stop, étape 3 : changer de geste', 'Stop, step 3: change activity'), html: stopTracer },
  '04-apres-ecart': { title: L('Après un écart', 'After a slip'), html: apresEcart },
};
