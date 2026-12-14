const lib = require('./lib');
const { APP, L, C, F, s, tile, mosaic, octagon, icon, tabBar, btn, screen, h1, p } = lib;

// Mois simulé, cohérent avec l'accueil : jours 1 à 11 passés (jour 5 en dispense),
// jour 12 en cours. Le jour va de Maghrib à Maghrib (D-19) : la soirée d'hier (w4, w5)
// a ouvert le carreau du jour 12. 39 fenêtres tenues avant ce carreau, 4 depuis hier soir = 43.
// Nuits : 6 tenues sur les 10 dernières (jours 2 à 4 et 6 à 12), comme l'observation de l'écran.
function moisCourant() {
  const days = [];
  for (let d = 1; d <= 30; d++) days.push(d <= 11 ? ['tenue', 'tenue', 'tenue', 'tenue', 'tenue'] : ['avenir', 'avenir', 'avenir', 'avenir', 'avenir']);
  days[4] = ['dispense', 'dispense', 'dispense', 'dispense', 'dispense'];
  const ecarts = [
    [1, 4, 'terre'], [2, 4, 'reprise'], [3, 4, 'reprise'], [6, 4, 'terre'],
    [2, 2, 'reprise'], [4, 3, 'reprise'], [7, 1, 'reprise'], [9, 3, 'terre'], [3, 0, 'reprise'],
    [8, 4, 'terre'], [10, 1, 'reprise'],
  ];
  for (const [d, w, st] of ecarts) days[d - 1][w] = st;
  days[11] = ['tenue', 'tenue', 'encours', 'tenue', 'tenue'];
  return days;
}
function moisFini() {
  const r = lib.rng(29);
  const days = [];
  for (let d = 1; d <= 30; d++) {
    if (d === 5) { days.push(['dispense', 'dispense', 'dispense', 'dispense', 'dispense']); continue; }
    const st = [];
    const base = [0.95, 0.92, 0.9, 0.86, 0.7];
    for (let w = 0; w < 5; w++) {
      const pr = Math.min(0.98, base[w] + (d > 10 ? 0.05 : 0) + (d > 20 ? 0.04 : 0));
      st.push(r() < pr ? 'tenue' : (r() < 0.6 ? 'reprise' : 'terre'));
    }
    days.push(st);
  }
  return days;
}

function legende(dark) {
  const it = [
    ['tenue', L('Tenue', 'Held')], ['reprise', L('Reprise', 'Regained')], ['terre', L('En terre', 'Clay')], ['dispense', L('Dispense', 'Paused')],
  ];
  return it.map(([st, lab]) => `<span style="${s({ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13.5px', color: dark ? C.nuitTexte : C.encre2 })}">${tile(18, [st, st, st, st, st], { label: lab, glaze: false, gap: 0.8 })}${lab}</span>`).join('');
}

function mosaique() {
  const days = moisCourant();
  const n = lib.compte(days);
  const stat = (num, lab, col) => `<div style="${s({ display: 'flex', flexDirection: 'column' })}"><span style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '26px', lineHeight: '1.1', color: col || C.encre })}">${num}</span><span style="${s({ fontSize: '13.5px', color: C.encre2 })}">${lab}</span></div>`;
  const inner = `
<div style="${s({ padding: '60px 24px 0', display: 'flex', flexDirection: 'column', gap: '18px' })}">
  <header style="${s({ display: 'flex', flexDirection: 'column', gap: '2px' })}">
    ${h1(L('Ton mois', 'Your month'), { size: 30 })}
    ${p(L('Ramadan 1448, un carreau par jour', 'Ramadan 1448, one tile a day'), { size: 15, color: C.encre2 })}
  </header>
  <div style="${s({ display: 'flex', gap: '28px' })}">
    ${stat(n.tenue, L('fenêtres tenues', 'windows held'))}
    ${stat(n.reprise, L('reprises', 'regained'), '#8A5A00')}
    ${stat('1', L('jour de dispense', 'paused day'))}
  </div>
  <div style="${s({ display: 'flex', justifyContent: 'center' })}">${mosaic(days, 5, 68, { label: L('Ton mois : 12 jours sur 30', 'Your month: 12 of 30 days') })}</div>
  <div style="${s({ display: 'flex', gap: '14px', flexWrap: 'wrap' })}">${legende(false)}</div>
  <a href="#" style="${s({ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 0', borderTop: '1px solid ' + C.chauxProfond, textDecoration: 'none', color: C.encre })}">
    ${icon('moon', 24, C.w5, 1.9)}
    <span style="${s({ flex: '1', fontSize: '15px', lineHeight: '1.4' })}">${L('La nuit est ta fenêtre la plus fragile : 6 sur 10.', 'Night is your hardest window: 6\u00a0out\u00a0of\u00a010.')}</span>
    ${icon('chevron', 20, C.encre2)}
  </a>
</div>
${tabBar(1)}`;
  return { html: screen(inner), counts: n };
}

function carteAid() {
  // Carte partagée : seules les pièces tenues sont émaillées. Écarts, reprises et pauses
  // apparaissent toutes de la même façon, pour ne rien révéler (ni écart, ni dispense).
  const days = moisFini().map((d) => d.map((x) => (x === 'tenue' ? 'tenue' : 'avenir')));
  const n = lib.compte(days);
  const inner = `
<div style="${s({ height: '100%', boxSizing: 'border-box', padding: '44px 32px 32px', display: 'flex', flexDirection: 'column', color: '#FFFFFF' })}">
  ${p(L('Mon Ramadan 1448', 'My Ramadan 1448'), { size: 17, color: C.nuitTexte, weight: '500' })}
  <div style="${s({ marginTop: '6px', display: 'flex', alignItems: 'baseline', gap: '10px' })}">
    <span style="${s({ fontFamily: F.kufi, fontWeight: '700', fontSize: '64px', lineHeight: '1' })}">${n.tenue}</span>
    <span style="${s({ fontSize: '18px', lineHeight: '1.25', color: C.nuitTexte })}">${L('fenêtres tenues<br>pendant le Ramadan', 'windows held<br>during Ramadan')}</span>
  </div>
  <div style="${s({ marginTop: '28px', display: 'flex', justifyContent: 'center' })}">${mosaic(days, 5, 60, { dark: true, gouttiere: 0, label: L('Le mois complet', 'The whole month') })}</div>
  <div style="${s({ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '8px' })}">
    ${tile(30, ['tenue', 'tenue', 'tenue', 'tenue', 'tenue'], { dark: true, label: 'Logo', glaze: false })}
    <span style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '20px' })}">${APP.name}</span>
    <span style="${s({ marginLeft: 'auto', fontSize: '14px', color: C.nuitTexte2, whiteSpace: 'nowrap' })}">${L('Cinq départs par jour', 'Five fresh starts a day')}</span>
  </div>
</div>`;
  return { html: screen(inner, { bg: C.nuit, fg: '#FFFFFF' }).replace('height: 844px', 'height: 693px'), counts: n };
}

function cercle() {
  const members = [['Y', C.w5], ['S', C.w3], ['B', C.w4], ['I', C.w1], ['K', C.w2], ['N', C.w5]];
  const avatars = members.map(([ini, col]) => `<span style="${s({ position: 'relative', width: '40px', height: '40px' })}">${octagon(40, col)}<span style="${s({ position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '600', fontSize: '15px', color: col === C.w1 || col === C.w2 ? C.encre : '#FFFFFF' })}">${ini}</span></span>`).join('');
  const nuits = [[6, L('sam.', 'Sat')], [5, L('dim.', 'Sun')], [6, L('lun.', 'Mon')], [4, L('mar.', 'Tue')], [6, L('mer.', 'Wed')], [6, L('jeu.', 'Thu')], [5, L('ven.', 'Fri')]];
  const week = nuits.map(([k, j], i) => {
    const last = i === nuits.length - 1;
    return `<div style="${s({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' })}">${octagon(36, k >= 4 ? C.w5 : 'none', { stroke: k >= 4 ? null : C.trait })}<span style="${s({ fontSize: '13px', fontWeight: last ? '600' : '400', color: last ? C.encre : C.encre2 })}">${k}/6</span><span style="${s({ fontSize: '12px', color: C.encre2 })}">${j}</span></div>`;
  }).join('');
  const inner = `
<div style="${s({ padding: '60px 24px 0', display: 'flex', flexDirection: 'column', gap: '22px' })}">
  <header style="${s({ display: 'flex', flexDirection: 'column', gap: '10px' })}">
    ${h1(L('Les cousins', 'Cousins'), { size: 30 })}
    <div style="${s({ display: 'flex', gap: '6px' })}">${avatars}</div>
  </header>
  <section style="${s({ padding: '18px', borderRadius: '20px', background: C.blanc, display: 'flex', flexDirection: 'column', gap: '10px' })}">
    <h2 style="${s({ margin: '0', fontFamily: F.kufi, fontWeight: '600', fontSize: '21px', lineHeight: '1.25', wordSpacing: '0.08em' })}">${L('Après tarawih, pas de réseaux jusqu’au suhoor.', 'After tarawih, no social media until suhoor.')}</h2>
    <div style="${s({ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14.5px', color: C.w3, fontWeight: '500' })}">${icon('check', 18, C.w3, 2.4)}<span>${L('Actif : il fallait 5 membres, vous êtes 6.', 'Active: 5 members needed, there are 6.')}</span></div>
    <div style="${s({ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '4px' })}">
      <span style="${s({ fontFamily: F.kufi, fontWeight: '700', fontSize: '40px', lineHeight: '1', color: C.w5 })}">${L('5 sur 6', '5 of 6')}</span>
      <span style="${s({ fontSize: '15px', color: C.encre2 })}">${L('ont tenu la nuit dernière', 'held last night')}</span>
    </div>
  </section>
  <section aria-label="${L('Nuits de la semaine', 'Nights this week')}" style="${s({ display: 'flex', justifyContent: 'space-between' })}">${week}</section>
  ${p(L('La cordée voit combien ont tenu, jamais qui. Ce que chacun combat reste privé.', 'The group sees how many held, never who. What each of you is up against stays private.'), { size: 14.5, color: C.encre2 })}
  <div style="${s({ display: 'flex', gap: '10px' })}">
    ${btn(L('Encourager', 'Encourage'), { icon: 'heart', flex: '1', w: 'auto' })}
    ${btn(L('Inviter', 'Invite'), { kind: 'secondary', icon: 'link', flex: '1', w: 'auto' })}
  </div>
</div>
${tabBar(2)}`;
  return screen(inner);
}

function lecon() {
  const q = [[L('Une phrase qui fait culpabiliser', 'A line that makes you feel guilty'), false], [L('Le choix explicite de ne pas y aller', 'A clear choice not to open the app'), true], [L('Un compte à rebours plus long', 'A longer countdown'), false]];
  const rows = q.map(([t, ok]) => `<div style="${s({ display: 'flex', alignItems: 'center', gap: '10px', minHeight: '46px', padding: '0 14px', borderRadius: '12px', border: ok ? '2px solid ' + C.w3 : '1.5px solid ' + C.trait, background: ok ? '#E3F0EA' : 'transparent', fontSize: '15px', fontWeight: ok ? '600' : '400', color: C.encre })}">${ok ? icon('check', 18, C.w3, 2.4) : '<span style="width: 18px; flex-shrink: 0"></span>'}${t}</div>`).join('');
  const inner = `
<div style="${s({ padding: '56px 24px 0', display: 'flex', flexDirection: 'column', gap: '18px' })}">
  <div style="${s({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' })}">
    ${p(L('Leçon 12 sur 30, 2 minutes', 'Lesson 12 of 30, 2 minutes'), { size: 14, color: C.encre2 })}
    <button type="button" aria-label="${L('Fermer la leçon', 'Close lesson')}" style="${s({ width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.chauxProfond, border: 'none', borderRadius: '12px', cursor: 'pointer' })}">${icon('close', 20, C.encre, 2)}</button>
  </div>
  <section style="${s({ display: 'flex', flexDirection: 'column', gap: '8px' })}">
    ${p(L('D’abord, une leçon passée : qu’est-ce qui rend un écran d’attente efficace ?', 'First, from an earlier lesson: what makes a waiting screen effective?'), { size: 15.5, weight: '600' })}
    ${rows}
  </section>
  <section style="${s({ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '6px', borderTop: '1px solid ' + C.chauxProfond })}">
    ${h1(L('L’envie monte, puis redescend.', 'The urge rises, then falls.'), { size: 25 })}
    ${p(L('Une envie ressemble à une vague. Elle grossit, atteint un sommet, puis retombe, souvent en quelques minutes. Tu n’as pas à la faire disparaître : seulement à ne pas lui obéir pendant qu’elle passe.', 'An urge is like a wave. It swells, peaks, then subsides, often within a few minutes. You don’t have to make it go away: just don’t give in to it while it passes.'), { size: 16 })}
    <div style="${s({ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '16px' })}">
      <span lang="ar" dir="rtl" style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '34px', lineHeight: '1.2', color: C.w3, flexShrink: '0' })}">الصبر</span>
      <span style="${s({ fontSize: '15.5px', lineHeight: '1.45' })}">${L('La patience, ce n’est pas ne rien ressentir. C’est tenir pendant que ça passe.', 'Patience isn’t feeling nothing. It’s holding on while it passes.')}</span>
    </div>
  </section>
  <section style="${s({ display: 'flex', flexDirection: 'column', gap: '10px' })}">
    ${p(L('Transmets-la : explique cette idée en une phrase à ton binôme. On retient mieux ce qu’on enseigne.', 'Pass it on: explain this idea to your buddy in one sentence. We remember best what we teach.'), { size: 14.5, color: C.encre2 })}
    ${btn(L('Écrire à Sara', 'Message Sara'), { icon: 'send' })}
  </section>
</div>`;
  return screen(inner);
}

let lastCounts = {};
module.exports = {
  '09-mosaique': { title: L('Ton mois', 'Your month'), html: () => { const r = mosaique(); lastCounts.mois = r.counts; return r.html; } },
  '10-carte-aid': { title: L('Carte de l’Aïd à partager', 'Eid card to share'), h: 693, html: () => { const r = carteAid(); lastCounts.aid = r.counts; return r.html; } },
  '11-cercle': { title: L('La cordée', 'The group'), html: cercle },
  '12-lecon': { title: L('Leçon du jour', 'Today’s lesson'), html: lecon },
};
Object.defineProperty(module.exports, '_counts', { value: lastCounts, enumerable: false });
