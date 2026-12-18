// Banc d'essai local de Rihla : une base partagée en mémoire (côté Node) qui imite
// claude.use("db") et claude.use("user"), avec les règles d'accès de la page.
// Rien de ce fichier n'est publié.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const RULES = [
  { path: "demandes", read: "view", write: "admin" }, { path: "demandes/{self}", read: "view", write: "interact" },
  { path: "voyages", read: "view", write: "admin" }, { path: "voyages/{self}", read: "view", write: "interact" },
  { path: "offres", read: "view", write: "admin" }, { path: "offres/{self}", read: "view", write: "interact" },
  { path: "contacts", read: "admin", write: "self" }, { path: "contacts/{self}", read: "view", write: "interact" },
  { path: "preuves", read: "admin", write: "self" }, { path: "preuves/{self}", read: "view", write: "interact" },
  { path: "config", read: "view", write: "admin" }, { path: "suivi", read: "view", write: "admin" }, { path: "idees", read: "view", write: "admin" },
  { path: "avis", read: "view", write: "admin" }, { path: "avis/{self}", read: "view", write: "interact" },
  ...["cles", "live", "msg"].flatMap(c => [{ path: c, read: "view", write: "self" }, { path: c + "/{self}", read: "view", write: "interact" }]),
];
const LV = { view: 0, interact: 1, admin: 2, owner: 3 };

function allowed(kind, p, who) {
  const segs = p.split("/");
  if (segs[0] === "data" && segs[1] === "users") return segs.length >= 3 && segs[2] === who.id;
  let pre = { read: "view", write: "interact" }, selfR = null;
  for (let i = 1; i <= segs.length; i++) for (const r of RULES) {
    const rs = r.path.split("/"); if (rs.length !== i) continue;
    let match = true, isSelf = false;
    for (let j = 0; j < i; j++) { if (rs[j] === "{self}") { isSelf = true; if (segs[j] !== who.id) match = false; } else if (rs[j] !== segs[j]) match = false; }
    if (!match) continue;
    const nr = { read: r.read || pre.read, write: r.write || pre.write };
    if (isSelf) selfR = nr; else pre = nr;
  }
  const lv = LV[who.level];
  const ok = need => need !== "self" && lv >= LV[need];
  return ok(pre[kind]) || (!!selfR && ok(selfR[kind]));
}
const clone = o => JSON.parse(JSON.stringify(o));
function merge(a, b) { const o = { ...a }; for (const k in b) { const v = b[k]; o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? merge(a[k], v) : v; } return o; }

function initMock(P) {
  const subs = new Set();
  const call = async (op, p, data) => { const r = JSON.parse(await window.__dbcall(JSON.stringify({ op, path: p, data }))); if (r.error) throw { code: r.error, message: r.error }; return r.result; };
  const deepFreeze = o => { if (o && typeof o === "object") { Object.values(o).forEach(deepFreeze); Object.freeze(o); } return o; };
  const nseg = p => p.split("/").length;
  const docSnap = (p, d) => { const v = d == null ? undefined : deepFreeze(JSON.parse(JSON.stringify(d))); return Object.freeze({ id: p.split("/").pop(), exists: d != null, data: () => v, metadata: { fromCache: false, hasPendingWrites: false } }); };
  const colSnap = rows => { const docs = rows.map(([p, d]) => docSnap(p, d)); return Object.freeze({ docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: { fromCache: false, hasPendingWrites: false } }); };
  async function pull(s) { if (!s.alive) return; try { const r = s.doc ? docSnap(s.path, await call("get", s.path)) : colSnap(await call("list", s.path)); if (s.alive) s.next(r); } catch (e) { if (s.alive) { s.alive = false; subs.delete(s); s.err && s.err(e); } } }
  const sub = (doc, p, next, err) => { const s = { doc, path: p, next, err, alive: true }; subs.add(s); setTimeout(() => pull(s), 40); return () => { s.alive = false; subs.delete(s); }; };
  function docRef(p) {
    if (nseg(p) % 2) throw new TypeError("document path needs an even number of segments: " + p);
    return Object.freeze({ id: p.split("/").pop(), path: p, get: async () => docSnap(p, await call("get", p)), set: async d => { await call("set", p, d); }, update: async d => { await call("update", p, d); }, delete: async () => { await call("delete", p); }, onSnapshot: (n, e) => sub(true, p, n, e), collection: c => colRef(p + "/" + c) });
  }
  function colRef(p) {
    if (nseg(p) % 2 === 0) throw new TypeError("collection path needs an odd number of segments: " + p);
    return Object.freeze({ path: p, doc: id => docRef(p + "/" + (id || Math.random().toString(36).slice(2))), get: async () => colSnap(await call("list", p)), onSnapshot: (n, e) => sub(false, p, n, e), where() { throw new Error("where: not mocked"); }, orderBy() { throw new Error("orderBy: not mocked"); }, limit() { throw new Error("limit: not mocked"); } });
  }
  window.__notify = () => { for (const s of subs) pull(s); };
  const db = Object.freeze({ doc: docRef, collection: colRef });
  const canEdit = P.level === "owner" || P.level === "admin";
  const user = Object.freeze({
    me: async () => ({ id: P.id, name: P.name, avatarUrl: "", color: "#888", email: null, isOwner: P.level === "owner", canEdit }),
    id: async () => P.id, isOwner: async () => P.level === "owner", canEdit: async () => canEdit,
    can: async n => (n === "data.write" ? P.level !== "view" : null),
    profiles: async ids => JSON.parse(await window.__profiles(JSON.stringify(ids))),
  });
  if (P.theme) document.documentElement.dataset.theme = P.theme;
  window.claude = Object.freeze({ use: name => new Promise(r => setTimeout(() => r(name === "db" ? (P.noDb ? null : db) : name === "user" ? user : null), 80)) });
}

async function launch(opts = {}) {
  const S = process.env.S || path.resolve(__dirname, "../..");
  const file = opts.file || path.join(S, "rihla/index.html");
  const outDir = opts.out || path.join(S, "rihla/shots");
  fs.mkdirSync(outDir, { recursive: true });
  const store = new Map(Object.entries(opts.seed || {}));
  const people = new Map();
  const pages = new Set();
  const errors = [];
  const browser = await chromium.launch();
  const wrap = () => '<!doctype html><html lang="fr"><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body{margin:0}</style></head><body>' + fs.readFileSync(file, "utf8") + "</body></html>";
  async function notifyAll() { for (const p of pages) { try { await p.evaluate(() => window.__notify && window.__notify()); } catch {} } }
  function dbcall(who, raw) {
    const { op, path: p, data } = JSON.parse(raw);
    const out = r => JSON.stringify(r);
    if (op === "get") return out({ result: allowed("read", p, who) ? store.get(p) ?? null : null });
    if (op === "list") { const n = p.split("/").length + 1; const rows = [...store.entries()].filter(([k]) => k.startsWith(p + "/") && k.split("/").length === n && allowed("read", k, who)).sort(([a], [b]) => a.localeCompare(b)); return out({ result: rows }); }
    if (!allowed("write", p, who)) return out({ error: "invalid_argument" });
    if (op === "set") { if (!data || typeof data !== "object" || Array.isArray(data)) return out({ error: "invalid_argument" }); if (JSON.stringify(data).length > 256 * 1024) return out({ error: "invalid_argument" }); store.set(p, clone(data)); }
    else if (op === "update") { if (!store.has(p)) return out({ error: "invalid_argument" }); store.set(p, merge(store.get(p), clone(data))); }
    else if (op === "delete") store.delete(p);
    setTimeout(notifyAll, 20);
    return out({ result: null });
  }
  async function open(who, o = {}) {
    people.set(who.id, who.name);
    const ctx = await browser.newContext({ ...(o.geo ? { geolocation: o.geo, permissions: ["geolocation"] } : {}), viewport: o.viewport || { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: o.dark ? "dark" : "light", locale: "fr-FR", timezoneId: "Africa/Casablanca", hasTouch: true, isMobile: o.desktop ? false : true });
    await ctx.addInitScript(initMock, { ...who, theme: o.theme || null, noDb: !!o.noDb });
    await ctx.route("https://rihla.test/**", route => route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: wrap() }));
    const page = await ctx.newPage();
    page.on("pageerror", e => errors.push(`[${who.name}] pageerror: ${e.message}\n${(e.stack||"").split("\n").slice(1,4).join("\n")}`));
    page.on("console", m => { if (m.type() === "error" || m.type() === "warning") errors.push(`[${who.name}] console.${m.type()}: ${m.text()}`); });
    await page.exposeFunction("__dbcall", raw => dbcall(who, raw));
    await page.exposeFunction("__profiles", raw => JSON.stringify(Object.fromEntries(JSON.parse(raw).map(id => [id, { id, name: people.get(id) || "" }]))));
    await page.goto("https://rihla.test/" + (o.hash || ""));
    await page.waitForTimeout(400);
    pages.add(page);
    page.who = who;
    return page;
  }
  let n = 0;
  async function shot(page, name, full) {
    await page.waitForTimeout(250);
    const f = path.join(outDir, String(++n).padStart(2, "0") + "-" + name + ".png");
    await page.screenshot({ path: f, fullPage: !!full });
    return f;
  }
  async function overflow(page) {
    return page.evaluate(() => {
      const W = document.documentElement.clientWidth, bad = [];
      for (const el of document.querySelectorAll("body *")) { const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1) && getComputedStyle(el).position !== "fixed") bad.push((el.id ? "#" + el.id : el.tagName.toLowerCase() + "." + el.className).slice(0, 60) + " " + Math.round(r.left) + "→" + Math.round(r.right)); }
      return { W, scroll: document.documentElement.scrollWidth, bad: bad.slice(0, 8) };
    });
  }
  return { browser, store, open, shot, errors, overflow, notifyAll, close: () => browser.close() };
}
module.exports = { launch, RULES, allowed };
