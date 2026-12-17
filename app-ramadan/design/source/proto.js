// Maquette cliquable : les écrans des planches, reliés entre eux, dans une seule page.
// Ce n'est pas l'app : aucune donnée n'est enregistrée ni envoyée. Elle sert à parcourir
// les écrans au doigt, sur un téléphone, avant le code (17 décembre 2026).
// Usage : node proto.js  (APP_LANG=en pour l'anglais). Sortie : ../maquette/index.html (ou index-en.html).
const fs = require('fs');
const path = require('path');
const lib = require('./lib');
const { L, C, APP } = lib;
const EN = process.env.APP_LANG === 'en';

const screens = {};
for (const m of ['./screens1', './screens2', './screens3', './screens4']) Object.assign(screens, require(m));

// Groupes du menu, dans l'ordre d'un premier usage.
const GROUPES = [
  [L('Première ouverture', 'First launch'), ['13-accueil-fenetres', '14-choix-habitudes', '16-securite-alcool']],
  [L('Dans l’app', 'In the app'), ['01-accueil', '09-mosaique', '11-cercle', '12-lecon', '15-reglages-verrou']],
  [L('Le bouton Stop', 'The Stop button'), ['02-stop-respirer', '03-stop-tracer', '04-apres-ecart']],
  [L('Moments du téléphone, simulés', 'Phone moments, simulated'), ['05-bouclier-priere', '06-pose', '07-intention', '08-ecran-verrouille']],
  [L('Fin du mois', 'End of the month'), ['10-carte-aid']],
];
const DEPART = '13-accueil-fenetres';

const sections = GROUPES.flatMap(([, keys]) => keys).map((k) => {
  const d = screens[k];
  if (!d) throw new Error('écran introuvable : ' + k);
  return `<section class="scr" id="s-${k}" data-k="${k}" data-h="${d.h || 844}" hidden>${d.html()}</section>`;
}).join('\n');

const titres = Object.fromEntries(GROUPES.flatMap(([, keys]) => keys).map((k) => [k, screens[k].title]));
const menu = GROUPES.map(([g, keys]) => `<h3>${g}</h3><ul>${keys.map((k) => `<li><a href="#e-${k}" data-k="${k}">${screens[k].title}</a></li>`).join('')}</ul>`).join('');

// Liens entre écrans : texte (ou aria-label) du début de l'élément -> écran, ou action.
// « t: » affiche un message dans le téléphone ; « choix » marque l'option touchée.
const R = EN ? {
  '13-accueil-fenetres': [['Continue', '14-choix-habitudes']],
  '14-choix-habitudes': [['Alcohol', '16-securite-alcool'], ['Continue with', '01-accueil']],
  '16-securite-alcool': [['I understand', '01-accueil'], ['Why this question', 't:Some answers call for medical help before stopping. Nothing is sent.'], ['Alcohol Info Service', 't:Prototype: nothing is dialled.'], ['Find a free', 't:Prototype: the list of places opens here.']],
  '01-accueil': [['Stop', '02-stop-respirer'], ['Cravings rise', '12-lecon'], ['Cousins', '11-cercle']],
  '02-stop-respirer': [['Next step', '03-stop-tracer'], ['Exit the protocol', '01-accueil']],
  '03-stop-tracer': [['Trace the pattern', 'choix'], ['Walk', 'choix'], ['Do my wudu', 'choix'], ['Change rooms', 'choix'], ['Still there', '02-stop-respirer'], ['It passed', '01-accueil|t:Well done. The urge passed.']],
  '04-apres-ecart': [['Okay', 'choix'], ['Heavy', 'choix'], ['Very bad', 'choix'], ['Prepare the Maghrib', '01-accueil|t:Maghrib window ready.'], ['Later', '01-accueil']],
  '05-bouclier-priere': [['Close Instagram', '06-pose'], ['I prayed', '01-accueil|t:Prayer noted.']],
  '06-pose': [['Emergency exit', '01-accueil']],
  '07-intention': [['I won’t go', '01-accueil|t:Good choice.'], ['Continue', 't:Prototype: Instagram would open here.']],
  '08-ecran-verrouille': [['Stop: start', '02-stop-respirer']],
  '11-cercle': [['Encourage', 't:Encouragement sent to the group.'], ['Invite', 't:Prototype: the invite link opens here.']],
  '12-lecon': [['Write to Sara', '11-cercle']],
  '15-reglages-verrou': [['Change method', 't:Prototype: the method list opens here.']],
} : {
  '13-accueil-fenetres': [['Continuer', '14-choix-habitudes']],
  '14-choix-habitudes': [['L’alcool', '16-securite-alcool'], ['Continuer avec', '01-accueil']],
  '16-securite-alcool': [['J’ai compris', '01-accueil'], ['Pourquoi cette question', 't:Certaines réponses demandent un avis médical avant d’arrêter. Rien n’est envoyé.'], ['Alcool Info Service', 't:Maquette : aucun appel n’est passé.'], ['Trouver une consultation', 't:Maquette : la liste des lieux s’ouvre ici.']],
  '01-accueil': [['Stop', '02-stop-respirer'], ['L’envie monte', '12-lecon'], ['Les cousins', '11-cercle']],
  '02-stop-respirer': [['Étape suivante', '03-stop-tracer'], ['Quitter le protocole', '01-accueil']],
  '03-stop-tracer': [['Tracer le motif', 'choix'], ['Marcher', 'choix'], ['Faire mes ablutions', 'choix'], ['Changer de pièce', 'choix'], ['Toujours là', '02-stop-respirer'], ['C’est passé', '01-accueil|t:Bravo. L’envie est passée.']],
  '04-apres-ecart': [['Ça va', 'choix'], ['Lourd', 'choix'], ['Très mal', 'choix'], ['Préparer la fenêtre', '01-accueil|t:Fenêtre de Maghrib prête.'], ['Plus tard', '01-accueil']],
  '05-bouclier-priere': [['Fermer Instagram', '06-pose'], ['J’ai prié', '01-accueil|t:Prière notée.']],
  '06-pose': [['Sortie de secours', '01-accueil']],
  '07-intention': [['Je n’y vais pas', '01-accueil|t:Bon choix.'], ['Continuer', 't:Maquette : Instagram s’ouvrirait ici.']],
  '08-ecran-verrouille': [['Stop : lancer', '02-stop-respirer']],
  '11-cercle': [['Encourager', 't:Encouragement envoyé à la cordée.'], ['Inviter', 't:Maquette : le lien d’invitation s’ouvre ici.']],
  '12-lecon': [['Écrire à Sara', '11-cercle']],
  '15-reglages-verrou': [['Changer de méthode', 't:Maquette : la liste des méthodes s’ouvre ici.']],
};
const ONGLETS = ['01-accueil', '09-mosaique', '11-cercle', '15-reglages-verrou'];

const titre = L(`${APP.name}, maquette cliquable`, `${APP.name}, clickable prototype`);
const T = {
  note: L('Les écrans dessinés, reliés entre eux. Ce n’est pas encore l’app : rien n’est enregistré ni envoyé.', 'The drawn screens, linked together. This is not the app yet: nothing is saved or sent.'),
  aide: L('Touche les boutons comme dans l’app. Touche ailleurs pour voir ce qui réagit.', 'Tap the buttons as in the app. Tap elsewhere to see what responds.'),
  ecrans: L('Écrans', 'Screens'),
  fermer: L('Fermer', 'Close'),
  inspire: L('Inspire', 'Inhale'), encore: L('Encore un peu', 'A little more'), expire: L('Expire', 'Exhale'),
  sec: (n) => L(`Encore ${n} secondes`, `${n} seconds left`),
  pret: L('Tu peux passer à l’étape suivante.', 'You can go to the next step.'),
  cont: (n) => (n > 0 ? L(`Continuer, ${n} s`, `Continue (${n} s)`) : L('Continuer', 'Continue')),
  search: L(
    'Maquette cliquable de l’app Deen4parents : les écrans dessinés de l’app, reliés entre eux pour les parcourir au doigt comme une vraie app. On passe de la première ouverture à l’accueil, au bouton Stop, au mois en carreaux de zellige et à la cordée. Prototype d’app mobile, maquette interactive.',
    'Clickable prototype of the Deen4parents app: the drawn screens of the app, linked so you can tap through them like a real app. It goes from the first launch to the home screen, the Stop button, the month of zellige tiles and the group. Mobile app prototype, interactive mock-up.'),
};

const GF = 'https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300..700&family=Reem+Kufi:wght@400..700&display=swap';

const page = `<!DOCTYPE html>
<html lang="${EN ? 'en' : 'fr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titre}</title>
<meta name="claude:search" content="${T.search}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${GF}">
<style>
:root{color-scheme:light dark;--bg:light-dark(${C.chauxProfond},#0B1430);--ink:light-dark(${C.encre},${C.nuitTexte});--ink2:light-dark(${C.encre2},${C.nuitTexte2});--card:light-dark(#fff,${C.nuit})}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 'Readex Pro',system-ui,sans-serif;overflow:hidden}
button{font:inherit}
.app{display:grid;grid-template-columns:minmax(0,1fr) 340px;height:100%}
.stage{position:relative;overflow:hidden}
.phone{position:absolute;left:50%;top:50%;width:390px;border-radius:44px;overflow:hidden;box-shadow:0 0 0 10px #13203A,0 24px 60px rgba(0,0,0,.35);transform-origin:center center;background:#000}
.scr[hidden]{display:none}
.scr{position:relative;width:390px}
.scr.in{animation:in .22s ease-out}
@keyframes in{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}
[data-go]{cursor:pointer}
.hint [data-go]{outline:3px solid ${C.w2};outline-offset:2px;border-radius:12px}
[data-on]{outline:3px solid ${C.w1};outline-offset:2px}
.toast{position:absolute;left:20px;right:20px;bottom:104px;z-index:9;padding:12px 16px;border-radius:14px;background:${C.encre};color:#fff;font-size:15px;line-height:1.4;box-shadow:0 8px 24px rgba(0,0,0,.3);opacity:0;transform:translateY(8px);transition:opacity .2s,transform .2s;pointer-events:none}
.toast.on{opacity:1;transform:none}
aside{background:var(--card);padding:28px 24px;overflow:auto;border-left:1px solid light-dark(${C.trait},rgba(255,255,255,.08))}
aside h1{font:600 30px/1.1 'Reem Kufi','Readex Pro',sans-serif;margin:0 0 10px}
aside p{margin:0 0 10px;color:var(--ink2);font-size:15px}
aside h3{font-size:14px;font-weight:600;margin:22px 0 6px;color:var(--ink2)}
aside ul{list-style:none;margin:0;padding:0}
aside li a{display:block;padding:9px 10px;border-radius:10px;color:var(--ink);text-decoration:none;font-size:15px;line-height:1.3}
aside li a:hover{background:light-dark(${C.chaux},rgba(255,255,255,.06))}
aside li a[aria-current]{background:${C.encre};color:#fff}
:root[data-theme=dark] aside li a[aria-current],:root:not([data-theme=light]) aside li a[aria-current]{background:light-dark(${C.encre},#fff);color:light-dark(#fff,${C.encre})}
a:focus-visible,button:focus-visible,label:focus-visible,[data-go]:focus-visible{outline:3px solid ${C.w5};outline-offset:2px}
.fab,.close{display:none}
@media(max-width:820px){
 .app{grid-template-columns:1fr}
 .phone{border-radius:0;box-shadow:none}
 .fab{display:flex;position:fixed;top:10px;right:10px;z-index:20;align-items:center;gap:6px;height:44px;padding:0 16px;border:0;border-radius:22px;background:rgba(19,32,58,.82);color:#fff;font-size:15px;font-weight:600;backdrop-filter:blur(6px)}
 aside{position:fixed;inset:auto 0 0 0;max-height:82%;z-index:30;border-radius:22px 22px 0 0;border:0;box-shadow:0 -12px 40px rgba(0,0,0,.35);transform:translateY(105%);transition:transform .25s ease-out}
 aside.open{transform:none}
 .close{display:block;position:sticky;top:0;float:right;height:44px;padding:0 16px;border:0;border-radius:22px;background:light-dark(${C.chaux},rgba(255,255,255,.1));color:var(--ink);font-weight:600}
}
@media(prefers-reduced-motion:reduce){.scr.in{animation:none}.toast,aside{transition:none}.breath{animation:none!important}}
.breath{transform-box:fill-box;transform-origin:center;animation:breath 11s ease-in-out infinite}
@keyframes breath{0%{transform:scale(.82)}36%{transform:scale(1)}45%{transform:scale(1.04)}100%{transform:scale(.82)}}
</style>
</head>
<body>
<div class="app">
 <main class="stage" id="stage" aria-label="${L('Téléphone', 'Phone')}">
  <div class="phone" id="phone">
${sections}
   <div class="toast" id="toast" role="status" aria-live="polite"></div>
  </div>
 </main>
 <aside id="menu" aria-label="${T.ecrans}">
  <button type="button" class="close" id="close">${T.fermer}</button>
  <h1>${APP.name}</h1>
  <p>${T.note}</p>
  <p>${T.aide}</p>
  <nav>${menu}</nav>
 </aside>
</div>
<button type="button" class="fab" id="fab" aria-controls="menu" aria-expanded="false">${T.ecrans}</button>
<script>
{
const R = ${JSON.stringify(R)};
const ONGLETS = ${JSON.stringify(ONGLETS)};
const DEPART = ${JSON.stringify(DEPART)};
const T = ${JSON.stringify({ inspire: T.inspire, encore: T.encore, expire: T.expire, pret: T.pret })};
const SEC = ${JSON.stringify(L('Encore {n} secondes', '{n} seconds left'))};
const CONT = ${JSON.stringify([L('Continuer, {n} s', 'Continue ({n} s)'), L('Continuer', 'Continue')])};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const norm = (e) => (e.textContent || '').replace(/\\s+/g, ' ').trim();
const phone = $('#phone'), stage = $('#stage'), toast = $('#toast'), menu = $('#menu'), fab = $('#fab');
let cur = null, timers = [], toastT = 0;

function trouve(root, txt) {
  const vise = $$('button, a, label', root).find((e) => norm(e).startsWith(txt) || (e.getAttribute('aria-label') || '').startsWith(txt));
  if (vise) return vise;
  let e = $$('div, span, p', root).filter((x) => norm(x).startsWith(txt)).pop();
  while (e && e.parentElement && e.parentElement !== root && norm(e.parentElement).startsWith(txt)) e = e.parentElement;
  return e || null;
}

// Relie chaque écran une fois pour toutes.
for (const sec of $$('.scr')) {
  const k = sec.dataset.k;
  for (const [txt, go] of R[k] || []) {
    const e = trouve(sec, txt);
    if (!e) { console.warn('lien introuvable', k, txt); continue; }
    e.dataset.go = go;
    if (!/^(BUTTON|A|LABEL)$/.test(e.tagName)) { e.tabIndex = 0; e.setAttribute('role', 'button'); }
  }
  $$('nav a', sec).forEach((a, i) => { if (ONGLETS[i]) a.dataset.go = ONGLETS[i]; });
  for (const b of $$('button[disabled]', sec)) if (!b.closest('[data-k="07-intention"]')) b.disabled = false;
}

function dit(msg) {
  toast.textContent = msg; toast.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 2600);
}

function agit(e, go) {
  for (const part of go.split('|')) {
    if (part === 'choix') {
      const freres = $$('[data-go="choix"]', e.closest('.scr'));
      const deja = e.hasAttribute('data-on');
      freres.forEach((f) => { f.removeAttribute('data-on'); f.setAttribute('aria-pressed', 'false'); });
      if (!deja) { e.setAttribute('data-on', ''); e.setAttribute('aria-pressed', 'true'); }
    } else if (part.startsWith('t:')) setTimeout(() => dit(part.slice(2)), 80);
    else if (e.disabled) return;
    else location.hash = 'e-' + part;
  }
}

phone.addEventListener('click', (ev) => {
  const a = ev.target.closest('a'); if (a) ev.preventDefault();
  const e = ev.target.closest('[data-go]');
  if (e && phone.contains(e)) {
    if (e.tagName === 'LABEL' && !/^[0-9]/.test(e.dataset.go)) return;
    if (e.tagName === 'LABEL') ev.preventDefault();
    agit(e, e.dataset.go); return;
  }
  if (ev.target.closest('label')) return;
  cur.classList.add('hint'); setTimeout(() => cur && cur.classList.remove('hint'), 900);
});
phone.addEventListener('keydown', (ev) => {
  const e = ev.target.closest('[data-go]');
  if (e && e.getAttribute('role') === 'button' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); agit(e, e.dataset.go); }
});

function ajuste() {
  const w = stage.clientWidth, h = stage.clientHeight, sh = cur ? +cur.dataset.h : 844;
  const marge = w < 820 ? 0 : 56;
  const k = Math.min((w - marge) / 390, (h - marge) / sh, w < 820 ? 2 : 1);
  phone.style.height = sh + 'px';
  phone.style.transform = 'translate(-50%, -50%) scale(' + k + ')';
}
new ResizeObserver(ajuste).observe(stage);

// Petits mouvements : respiration de Stop, attente de 5 s avant d'ouvrir une app.
function vivant(sec) {
  timers.forEach(clearInterval); timers = [];
  const k = sec.dataset.k;
  if (k === '02-stop-respirer') {
    const svg = $('svg', sec); if (svg) svg.classList.add('breath');
    const lab = $$('span', sec).find((x) => norm(x) === T.expire || norm(x) === T.inspire || norm(x) === T.encore);
    const cpt = $$('p', sec).find((x) => /\\d+/.test(norm(x)) && norm(x).length < 30);
    let t = 0, reste = 60;
    const pas = () => {
      const ph = t % 11; if (lab) lab.textContent = ph < 4 ? T.inspire : ph < 5 ? T.encore : T.expire;
      if (cpt) cpt.textContent = reste > 0 ? SEC.replace('{n}', reste) : T.pret;
      t++; if (reste > 0) reste--;
    };
    pas(); timers.push(setInterval(pas, 1000));
  }
  if (k === '07-intention') {
    const b = $$('button', sec).find((x) => (x.dataset.go || '').startsWith('t:') && x !== $$('button', sec)[0]);
    const lab = b && ($('span', b) || b);
    let n = 5;
    if (b) { b.disabled = true; b.style.opacity = '0.55'; }
    const pas = () => {
      if (!b) return;
      lab.textContent = n > 0 ? CONT[0].replace('{n}', n) : CONT[1];
      if (n <= 0) { b.disabled = false; b.style.opacity = '1'; }
      n--;
    };
    pas(); timers.push(setInterval(pas, 1000));
  }
}

function montre() {
  let k = location.hash.replace(/^#e-/, '');
  if (!$('#s-' + k)) k = DEPART;
  const sec = $('#s-' + k);
  if (cur === sec) return;
  if (cur) { cur.hidden = true; cur.classList.remove('in', 'hint'); }
  sec.hidden = false; sec.classList.remove('in'); void sec.offsetWidth; sec.classList.add('in');
  cur = sec; toast.classList.remove('on');
  $$('[data-on]', sec).forEach((f) => { f.removeAttribute('data-on'); f.setAttribute('aria-pressed', 'false'); });
  $$('aside a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.k === k));
  vivant(sec); ajuste(); ferme();
}
function ouvre() { menu.classList.add('open'); fab.setAttribute('aria-expanded', 'true'); }
function ferme() { menu.classList.remove('open'); fab.setAttribute('aria-expanded', 'false'); }
fab.addEventListener('click', ouvre);
$('#close').addEventListener('click', ferme);
addEventListener('hashchange', montre);
montre();
}
</script>
</body>
</html>
`;

const dest = path.join(__dirname, '..', 'maquette', EN ? 'index-en.html' : 'index.html');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, page);
console.log(dest, Math.round(page.length / 1024) + ' Ko', Object.keys(titres).length + ' écrans');
