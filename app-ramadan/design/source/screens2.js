const { APP, L, LANG, C, F, s, tile, octagon, icon, btn, screen, h1, p } = require('./lib');
const AUB = '#101C3D'; // Nuit : fond du bouclier et du téléphone posé (charte, section 3)

// Bouclier iOS : vue système. On n'y contrôle que : fond, icône, titre, sous-titre, deux libellés de boutons.
function bouclier() {
  const inner = `
<div style="${s({ height: '100%', boxSizing: 'border-box', padding: '0 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' })}">
  <div style="${s({ marginTop: '210px' })}">${tile(84, ['tenue', 'tenue', 'tenue', 'encours', 'avenir'], { dark: true, label: L('Icône du bouclier : carreau du jour', 'Shield icon: today’s tile') })}</div>
  <h1 style="${s({ margin: '28px 0 0', fontFamily: F.texte, fontWeight: '700', fontSize: '24px', lineHeight: '1.25', color: '#FFFFFF' })}">${L('C’est l’heure de Maghrib.', 'It’s time for Maghrib.')}</h1>
  ${p(L('Instagram est en pause jusqu’à ta prière. Pose le téléphone, il t’attendra. Les appels et l’urgence restent disponibles.', 'Instagram is paused until you pray. Put the phone down. It’ll wait for you. Calls and emergency services stay available.'), { size: 16.5, color: C.nuitTexte, margin: '12px 0 0', max: '300px' })}
  <div style="${s({ marginTop: 'auto', paddingBottom: '48px', width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' })}">
    ${btn(L('Fermer Instagram', 'Close Instagram'), { bg: '#FFFFFF', fg: AUB })}
    ${btn(L('J’ai prié', 'I’ve prayed'), { kind: 'text', dark: true })}
  </div>
</div>`;
  return screen(inner, { bg: AUB, fg: '#FFFFFF' });
}

function pose() {
  const segs = 6, done = 4, R = 120, cx = 130, cy = 130;
  // anneau octogonal découpé en 6 arcs : on trace des portions de périmètre
  const pts = [];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI / 8 + (i * Math.PI) / 4; pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
  const perim = [];
  for (let i = 0; i < 8; i++) perim.push([pts[i], pts[i + 1]]);
  const len = perim.reduce((a, [p0, p1]) => a + Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), 0);
  function pathFrac(f0, f1) {
    let acc = 0, d = '';
    for (const [p0, p1] of perim) {
      const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const a0 = acc / len, a1 = (acc + l) / len;
      const s0 = Math.max(f0, a0), s1 = Math.min(f1, a1);
      if (s1 > s0) {
        const t0 = (s0 - a0) / (a1 - a0), t1 = (s1 - a0) / (a1 - a0);
        const q0 = [p0[0] + (p1[0] - p0[0]) * t0, p0[1] + (p1[1] - p0[1]) * t0];
        const q1 = [p0[0] + (p1[0] - p0[0]) * t1, p0[1] + (p1[1] - p0[1]) * t1];
        d += (d ? ' L' : 'M') + q0[0].toFixed(1) + ' ' + q0[1].toFixed(1) + ' L' + q1[0].toFixed(1) + ' ' + q1[1].toFixed(1);
      }
      acc += l;
    }
    return d;
  }
  let arcs = '';
  for (let i = 0; i < segs; i++) {
    const g = 0.012;
    arcs += `<path d="${pathFrac(i / segs + g, (i + 1) / segs - g)}" fill="none" stroke="${i < done ? '#FFFFFF' : 'rgba(255,255,255,0.22)'}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  const inner = `
<div style="${s({ height: '100%', boxSizing: 'border-box', padding: '60px 24px 0', display: 'flex', flexDirection: 'column' })}">
  ${p(L('Maghrib, mode ferme', 'Maghrib, firm mode'), { size: 14, color: C.nuitTexte2 })}
  <div style="${s({ marginTop: '52px', display: 'flex', justifyContent: 'center' })}">
    <div style="${s({ position: 'relative', width: '260px', height: '260px' })}">
      <svg width="260" height="260" viewBox="0 0 260 260" role="img" aria-label="${L('Posé depuis 4 minutes sur 6', 'Face down for 4 of 6 minutes')}" style="display: block">${arcs}</svg>
      <div style="${s({ position: 'absolute', inset: '0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' })}">
        <span style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '56px', lineHeight: '1', color: '#FFFFFF' })}">4</span>
        <span style="${s({ fontSize: '15px', color: C.nuitTexte })}">${L('minutes sur 6', 'of 6 minutes')}</span>
      </div>
    </div>
  </div>
  <div style="${s({ marginTop: '44px', display: 'flex', flexDirection: 'column', gap: '12px' })}">
    ${h1(L('Pose-le, écran contre le tapis.', 'Set it face down on the mat.'), { size: 27, color: '#FFFFFF' })}
    ${p(L('Le compte avance tant que le téléphone reste à plat, écran vers le bas. À 6 minutes, tes apps se rouvrent.', 'The timer keeps running as long as the phone stays flat, face down. At 6 minutes, your apps reopen.'), { size: 16, color: C.nuitTexte })}
    ${p(L('Il n’y a rien à prouver : ta prière reste entre toi et Allah.', 'There’s nothing to prove: your prayer stays between you and Allah.'), { size: 16, color: '#FFFFFF', weight: '500' })}
  </div>
  <div style="${s({ marginTop: 'auto', paddingBottom: '40px' })}">${btn(L('Sortie de secours', 'Emergency exit'), { kind: 'text', dark: true })}</div>
</div>`;
  return screen(inner, { bg: AUB, fg: '#FFFFFF' });
}

function intention() {
  const opts = [[L('Répondre à quelqu’un', 'Reply to someone'), false], [L('Publier quelque chose', 'Post something'), false], [L('Chercher une information', 'Look something up'), false], [L('Rien de précis, par réflexe', 'Nothing specific, out of habit'), true]];
  const rows = opts.map(([t, on]) => `<label style="${s({ display: 'flex', alignItems: 'center', gap: '14px', minHeight: '54px', padding: '0 16px', borderRadius: '14px', background: on ? C.blanc : 'transparent', border: on ? '2px solid ' + C.encre : '1.5px solid ' + C.trait, fontSize: '16px', fontWeight: on ? '600' : '400', cursor: 'pointer' })}"><input type="radio" name="intention"${on ? ' checked' : ''} style="${s({ width: '20px', height: '20px', margin: '0', accentColor: C.encre })}">${t}</label>`).join('');
  const inner = `
<div style="${s({ height: '100%', boxSizing: 'border-box', padding: '64px 24px 0', display: 'flex', flexDirection: 'column' })}">
  <div style="${s({ display: 'flex', flexDirection: 'column', gap: '8px' })}">
    ${h1(L('Tu ouvres Instagram.', 'Heading to Instagram.'), { size: 30 })}
    ${p(L('Pour quoi faire ? Ton intention t’attendra à la sortie.', 'What for? Your intention will be waiting for you on the way out.'), { size: 16.5, color: C.encre2 })}
  </div>
  <fieldset style="${s({ margin: '28px 0 0', padding: '0', border: 'none', display: 'flex', flexDirection: 'column', gap: '10px' })}">
    <legend style="${s({ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' })}">${L('Intention', 'Intention')}</legend>
    ${rows}
  </fieldset>
  <div style="${s({ marginTop: '22px', display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '14.5px', color: C.encre2 })}">${icon('clock', 18, C.encre2, 2)}<span>${L('Si tu continues : 10 minutes, puis Instagram se remet en pause.', 'If you continue: 10 min, then Instagram pauses again.')}</span></div>
  <div style="${s({ marginTop: 'auto', paddingBottom: '40px', display: 'flex', gap: '10px' })}">
    ${btn(L('Je n’y vais pas', 'I won’t open it'), { flex: '1', w: 'auto' })}
    ${btn(L('Continuer, 5 s', 'Continue (5 s)'), { kind: 'quiet', flex: '1', w: 'auto', disabled: true })}
  </div>
</div>`;
  return screen(inner);
}

function verrouille() {
  const wall = '#1A2547';
  const inner = `
<div style="${s({ height: '100%', boxSizing: 'border-box', padding: '72px 22px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#FFFFFF' })}">
  ${p(L('Vendredi 19 février', 'Friday 19 February'), { size: 19, color: '#FFFFFF', weight: '500' })}
  <div style="${s({ fontFamily: F.texte, fontWeight: '300', fontSize: '96px', lineHeight: '1', letterSpacing: '-0.02em', marginTop: '2px' })}">${LANG === 'en' ? '4:39' : '16:39'}</div>
  <div style="${s({ marginTop: '18px', width: '320px', display: 'flex', alignItems: 'center', gap: '14px', padding: '12px 16px', borderRadius: '20px', background: 'rgba(255,255,255,0.14)', boxSizing: 'border-box' })}">
    ${tile(46, ['tenue', 'tenue', 'encours', 'avenir', 'avenir'], { dark: true, label: L('Carreau du jour', 'Today’s tile') })}
    <div style="${s({ display: 'flex', flexDirection: 'column', lineHeight: '1.3' })}">
      <span style="${s({ fontWeight: '600', fontSize: '16px' })}">${L('Asr à Maghrib', 'Asr to Maghrib')}</span>
      <span style="${s({ fontSize: '14px', color: C.nuitTexte })}">${L('Iftar dans 1 h 38', 'Iftar in 1h 38m')}</span>
    </div>
  </div>
  <div style="${s({ marginTop: 'auto', marginBottom: '22px', width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' })}">
    <div style="${s({ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '14px 16px', borderRadius: '20px', background: 'rgba(255,255,255,0.16)' })}">
      <span style="${s({ width: '32px', height: '32px', flexShrink: '0', borderRadius: '8px', background: C.chaux, display: 'flex', alignItems: 'center', justifyContent: 'center' })}">${tile(24, ['tenue', 'tenue', 'tenue', 'tenue', 'tenue'], { label: L('Icône de l’app', 'App icon'), glaze: false })}</span>
      <span style="${s({ display: 'flex', flexDirection: 'column', fontSize: '15px', lineHeight: '1.35' })}"><span style="${s({ fontWeight: '600' })}">${APP.name}</span><span>${L('Ta fenêtre de Maghrib commence à 18 h 17.', 'Your Maghrib window starts at 6:17\u00a0pm.')}</span></span>
    </div>
  </div>
  <div style="${s({ width: '100%', display: 'flex', justifyContent: 'space-between', paddingBottom: '46px', padding: '0 24px 46px', boxSizing: 'border-box' })}">
    <button type="button" aria-label="${L('Stop : lancer le protocole', 'Stop: start the protocol')}" style="${s({ width: '54px', height: '54px', borderRadius: '27px', border: 'none', background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' })}">${octagon(28, '#FFFFFF')}</button>
    <button type="button" aria-label="${L('Appareil photo', 'Camera')}" style="${s({ width: '54px', height: '54px', borderRadius: '27px', border: 'none', background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' })}">${icon('camera', 24, '#FFFFFF', 1.8)}</button>
  </div>
</div>`;
  return screen(inner, { bg: wall, fg: '#FFFFFF' });
}

module.exports = {
  '05-bouclier-priere': { title: L('Bouclier à l’heure de la prière', 'Shield at prayer time'), html: bouclier },
  '06-pose': { title: L('Téléphone posé pendant la prière', 'Phone face down during prayer'), html: pose },
  '07-intention': { title: L('Intention avant d’ouvrir une app', 'Intention before opening an app'), html: intention },
  '08-ecran-verrouille': { title: L('Écran verrouillé, widget et bouton Stop', 'Lock screen, widget and Stop button'), html: verrouille },
};
