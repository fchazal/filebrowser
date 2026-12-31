// "Files": an interface close to Google Drive, on top of the FileBrowser Quantum engine.
// Plain JavaScript, no build step. Everything goes through the engine's own API, with the user's rights.
const shell = document.getElementById('t-shell').content;
document.querySelector('.loader')?.remove(); document.getElementById('app')?.remove();
document.body.prepend(document.importNode(shell, true));

const $ = id => document.getElementById(id), h = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const cfg = JSON.parse($('app-config').textContent), BASE = cfg.baseURL || '/';
// Hidden folder kept in the data itself: trash, and the starred files of each user.
const BOX = '.files/';
// Folders that are separate disks: they get their own trash, otherwise deleting a film would copy it to the other disk.
const DISKS = ['/Media/Video/'];
document.title = cfg.name;

const P = {
  plus: 'M12 5v14M5 12h14', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', drive: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.200.8 3.500 2.600 3.500 5.500', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2', star: 'M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6L3.400 9.800l6-.8z', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', disk: 'M4 14h16v5H4zM4 14l3-9h10l3 9M16.500 16.500h.01', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', x: 'M6 6l12 12M18 6L6 18', chev: 'M9 6l6 6-6 6', left: 'M15 6l-6 6 6 6', down: 'M6 9l6 6 6-6', up: 'M12 19V5M6 11l6-6 6 6', dn: 'M12 5v14M6 13l6 6 6-6', list: 'M4 6h16M4 12h16M4 18h16', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01', more: 'M12 5.500v.01M12 12v.01M12 18.500v.01', dl: 'M12 4v11M7 11l5 5 5-5M5 20h14', link: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1-1', share: 'M9.500 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-4 3-6 6.500-6 1.500 0 2.800.4 3.900 1M18 14v6M15 17h6', edit: 'M4 20h4L19 9l-4-4L4 16z', move: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 13h6M12.500 10.500L15 13l-2.500 2.500', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', upf: 'M12 16V5M7 10l5-5 5 5M5 20h14', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', check: 'M5 12.500l4.500 4.500L19 7.500', gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1.500-2-3.500-2.300.9-1.700-1L14.500 4h-5L9 6.900l-1.700 1L5 7 3 10.500 5 12l-2 1.500L5 17l2.300-.9 1.700 1 .5 2.900h5l.5-2.900 1.700-1 2.300.9 2-3.500z', out: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9', refresh: 'M20 11a8 8 0 1 0-2.300 6M20 5v6h-6', color: 'M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 1.900-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10zM7.500 11.500h.01M10.500 7.500h.01M15 7.800h.01', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20.500c0-4 3.500-6 8-6s8 2 8 6', group: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6.500 19c0-3.300 2.300-5 5.500-5s5.500 1.700 5.500 5M5 12a2.300 2.300 0 1 0 0-4.600M2 17.500c0-2 .8-3.200 2.300-3.700M19 12a2.300 2.300 0 1 1 0-4.600M22 17.500c0-2-.8-3.200-2.300-3.700', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2', key: 'M8 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 11h9v3M17.500 11v3', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
};
const I = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const T = { doc: ['Document', '#2b6fdc'], sheet: ['Spreadsheet', '#1c9552'], slide: ['Presentation', '#e08a00'], pdf: ['PDF', '#d8402f'], img: ['Image', '#8a4fd0'], video: ['Video', '#c9336a'], audio: ['Audio', '#0f8b94'], text: ['Text', '#5d6b7c'], other: ['File', '#8a94a1'], zip: ['Archive', '#7a6652'], folder: ['Folder', '#5f6b7a'] };
const EXT = { docx: 'doc', doc: 'doc', odt: 'doc', rtf: 'doc', ods: 'sheet', xls: 'sheet', ppt: 'slide', odp: 'slide', xlsx: 'sheet', csv: 'sheet', pptx: 'slide', pdf: 'pdf', jpg: 'img', jpeg: 'img', png: 'img', gif: 'img', webp: 'img', svg: 'img', heic: 'img', avif: 'img', tif: 'img', tiff: 'img', bmp: 'img', raw: 'img', cr2: 'img', nef: 'img', arw: 'img', dng: 'img', mp4: 'video', mkv: 'video', mov: 'video', webm: 'video', avi: 'video', m4v: 'video', wmv: 'video', mpg: 'video', mp3: 'audio', flac: 'audio', wav: 'audio', m4a: 'audio', aac: 'audio', ogg: 'audio', opus: 'audio', zip: 'zip', gz: 'zip', tar: 'zip', '7z': 'zip', rar: 'zip', xz: 'zip', bz2: 'zip', zst: 'zip', iso: 'zip', dmg: 'zip' };
const TEXT = /^(txt|md|log|json|ya?ml|toml|ini|conf|cfg|env|sh|bash|zsh|py|js|ts|css|html?|xml|sql|go|rs|c|h|cpp|java|php|rb|vue|tex|srt|vtt|nfo)$/;
const extOf = n => n.includes('.') ? n.split('.').pop().toLowerCase() : '';
const kindOf = (n, mime = '') => { const e = extOf(n); return Object.hasOwn(EXT, e) ? EXT[e] : TEXT.test(e) || mime.startsWith('text/') ? 'text' : ['image', 'video', 'audio'].includes(mime.split('/')[0]) ? { image: 'img', video: 'video', audio: 'audio' }[mime.split('/')[0]] : 'other'; };
const G = { doc: '<path d="M6 7h8M6 10h8M6 13h5"/>', sheet: '<path d="M5.500 6.500h9v7h-9zM5.500 10h9M10 6.500v7"/>', slide: '<path d="M5.500 6.500h9v6h-9z"/>', pdf: '<path d="M6 13c4-1 5-6 3.500-7S7 12 14 11.500"/>', img: '<path d="M5 14l3.500-5 2.500 3 1.500-1.800L15 14zM13 7h.01"/>', video: '<path d="M8 6.500l5.500 3.500L8 13.500z" fill="#fff"/>', audio: '<path d="M8 13.500V6.500l5-1v7"/>', text: '<path d="M6 7h8M6 10h8M6 13h8"/>', other: '<path d="M7 5.500h4l2.500 2.500v6.500H7zM11 5.500V8h2.500"/>', zip: '<path d="M10 4v2M10 8v2M10 12v3"/>' };
// Mid tones, readable on both the light and the dark background.
const COLORS = { red: ['Red', '#e0503f'], orange: ['Orange', '#ee8130'], yellow: ['Yellow', '#e0ab0c'], green: ['Green', '#2fa35c'], teal: ['Teal', '#14a3a0'], sky: ['Sky blue', '#3aa0e8'], blue: ['Blue', '#3f6fe0'], purple: ['Purple', '#8c5bdc'], pink: ['Pink', '#e0609c'], brown: ['Brown', '#a07355'] };
let colors = {};   // folder path -> name of a colour
const ic = f => f.kind === 'folder' ? `<svg class="ty" viewBox="0 0 20 20" aria-hidden="true"><path d="M1.500 5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" fill="${COLORS[colors[f.id]]?.[1] || 'light-dark(#5f6b7a,#b4bcc7)'}"/>${f.shared ? '<circle cx="10" cy="9.500" r="1.700" fill="var(--panel)"/><path d="M6.800 14c0-3 6.400-3 6.400 0z" fill="var(--panel)"/>' : ''}</svg>` : `<svg class="ty" viewBox="0 0 20 20" aria-hidden="true"><rect x="1" y="1" width="18" height="18" rx="3.500" fill="${T[f.kind][1]}"/><g fill="none" stroke="#fff" stroke-width="1.400" stroke-linecap="round" stroke-linejoin="round">${G[f.kind]}</g></svg>`;


/* ---- engine ---- */
class Refused extends Error { constructor(status, text) { super(text); this.status = status; } }
const url = (path, params = {}) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries(params)) for (const x of [].concat(v)) if (x !== undefined && x !== '') q.append(k, x); return `${BASE}api/${path}?${q}`; };
async function api(method, path, params, body) {
  const json = body !== undefined && typeof body !== 'string';
  const r = await fetch(url(path, params), { method, credentials: 'same-origin', headers: json ? { 'Content-Type': 'application/json' } : {}, body: json ? JSON.stringify(body) : body });
  const text = await r.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
  if (r.status === 401) { signIn(); throw new Refused(401, 'Please sign in again'); }
  if (!r.ok) throw new Refused(r.status, data?.message || data || r.statusText);
  return data;
}
let SRC = '', me = {}, can = {};
const up1 = p => p.replace(/[^/]+\/?$/, ''), base = p => p.replace(/\/$/, '').split('/').pop(), hid = p => p.split('/').some(x => x.startsWith('.'));
const cache = new Map(), tree = new Map(), names = new Map();   // listings by folder, subfolders by folder, items by path
const PAGE = new Set(['doc', 'sheet', 'slide', 'pdf', 'text']);   // the engine draws their first page on request
const make = (dir, r, folder) => {
  const f = { id: dir + r.name + (folder ? '/' : ''), name: r.name, parent: dir, kind: folder ? 'folder' : kindOf(r.name, r.type), size: r.size || 0, mod: Date.parse(r.modified) || 0, view: r.viewToken, prev: !folder && r.size > 0 && (r.hasPreview || PAGE.has(kindOf(r.name, r.type))), shared: !!r.isShared };
  f.star = stars.has(f.id); names.set(f.id, f); return f;
};
async function list(dir) {
  const d = await api('GET', 'resources', { path: dir, source: SRC });
  if (d.type !== 'directory') throw new Refused(404, 'This is not a folder');
  const l = [...(d.folders || []).map(r => make(dir, r, true)), ...(d.files || []).map(r => make(dir, r))];
  cache.set(dir, l); tree.set(dir, l.filter(f => f.kind === 'folder' && !f.name.startsWith('.')).map(f => f.name)); return l;
}
const by = id => names.get(id), seen = l => l.filter(f => !f.name.startsWith('.'));
const search = async (query, more = {}) => {
  const l = await api('GET', 'tools/search', { query, sources: SRC, ...more });
  return l.filter(r => !hid(r.path)).map(r => { const folder = r.type === 'directory', p = '/' + r.path.replace(/^\/|\/$/g, ''); return make(up1(p), { ...r, name: base(p) }, folder); });
};
// The engine wants three characters: shorter words become a pattern.
const find = q => q.length > 2 ? search(q) : search('*' + [...q].map(c => c.toLowerCase() === c.toUpperCase() ? (/[*?[\]]/.test(c) ? `[${c}]` : c) : `[${c.toLowerCase()}${c.toUpperCase()}]`).join('') + '*', { useWildcard: true });
async function recents(n) {
  let l = []; for (const days of [7, 60, 3650]) { l = (await search('*.*', { useWildcard: true, limit: 1000, newerThan: Math.floor(Date.now() / 1000 - days * 86400) })).filter(f => f.kind !== 'folder'); if (l.length >= n) break; }
  return l.sort((a, b) => b.mod - a.mod).slice(0, n);
}
const some = async (l, n, fn) => { const q = [...l], run = async () => { while (q.length) await fn(q.shift()); }; await Promise.all(Array.from({ length: n }, run)); };

/* folder colours: same principle as the stars below */
const colorFile = () => `/${BOX}colors-${encodeURIComponent(me.username)}.json`;
async function readColors() { try { const o = JSON.parse((await api('GET', 'resources', { path: colorFile(), source: SRC, content: 'true' })).content); colors = Object.fromEntries(Object.entries(o).filter(([, c]) => Object.hasOwn(COLORS, c))); } catch (e) { if (e.status !== 404 && !(e instanceof SyntaxError)) throw e; } }
async function changeColors(fn) { await readColors(); const o = Object.fromEntries(fn(Object.entries(colors))); await folder('/' + BOX); await api('POST', 'resources', { path: colorFile(), source: SRC, override: 'true' }, JSON.stringify(o)); colors = o; }
const under = (p, a) => p === a || (a.endsWith('/') && p.startsWith(a)), follow = (p, pairs) => { for (const [a, b] of pairs) if (under(p, a)) return b + p.slice(a.length); return p; };
const renamedColors = pairs => { if (Object.keys(colors).some(c => pairs.some(([a]) => under(c, a)))) return changeColors(l => l.map(([p, c]) => [follow(p, pairs), c])).catch(() => {}); };
// The open folder has moved with the others: stay in it. If it went to the trash, go up.
function followFolder(pairs) {
  S.open = new Set([...S.open].map(p => follow(p, pairs)).filter(p => !hid(p))); if (S.view !== 'files') return;
  for (const [a, b] of pairs) if (a.endsWith('/') && S.dir.startsWith(a)) { S.dir = hid(b) ? up1(a) : b + S.dir.slice(a.length); history.replaceState(null, '', link()); return; }
}

/* stars: one small file per user, read again before each change */
let stars = new Set(); const starFile = () => `/${BOX}starred-${encodeURIComponent(me.username)}.json`;
async function readStars() { try { const d = await api('GET', 'resources', { path: starFile(), source: SRC, content: 'true' }); const l = JSON.parse(d.content); stars = new Set(l.filter(x => typeof x === 'string')); } catch (e) { if (e.status !== 404 && e.status !== 500 && !(e instanceof SyntaxError)) throw e; } }
async function changeStars(fn) { await readStars(); const l = fn([...stars]); await folder('/' + BOX); await api('POST', 'resources', { path: starFile(), source: SRC, override: 'true' }, JSON.stringify([...new Set(l)])); stars = new Set(l); names.forEach(f => f.star = stars.has(f.id)); }
const renamedStars = pairs => { if ([...stars].some(s => pairs.some(([a]) => under(s, a)))) return changeStars(l => l.map(s => follow(s, pairs))).catch(() => {}); };

async function folder(p) { try { await api('POST', 'resources', { path: p, source: SRC, isDir: 'true' }); } catch (e) { if (e.status !== 409) throw e; } }
const freeName = (n, taken, dir) => { if (!taken.has(n)) return n; const m = dir ? [0, n, ''] : n.match(/^(.+?)(\.[^.]+)?$/); let i = 1, k; do k = `${m[1]} (${i++})${m[2] || ''}`; while (taken.has(k)); return k; };
const taken = async dir => new Set((await list(dir)).map(f => f.name));
// The engine silently replaces a file of the same name: a free name is always chosen first, and "rename" is asked as well.
async function transfer(action, l, target) {
  const busy = new Map(), pairs = [];
  for (const f of l) { const [dir, name] = target(f); if (!busy.has(dir)) busy.set(dir, await taken(dir)); const n = freeName(name, busy.get(dir), f.kind === 'folder'); busy.get(dir).add(n); pairs.push([f.id, dir + n + (f.kind === 'folder' ? '/' : '')]); }
  const cut = p => p.replace(/\/$/, ''), r = await api('PATCH', 'resources', {}, { action, rename: true, overwrite: false, items: pairs.map(([a, b]) => ({ fromSource: SRC, fromPath: cut(a), toSource: SRC, toPath: cut(b) })) });
  const bad = new Set((r.failed || []).map(x => cut(x.fromPath))), done = pairs.filter(([a]) => !bad.has(cut(a)));
  if (action !== 'copy') { await renamedStars(done); await renamedColors(done); followFolder(done); done.forEach(([a]) => names.delete(a)); }
  if (bad.size) fail(new Error(`${many(bad.size)} could not be changed: ${r.failed[0].message || 'refused by the server'}`)); return done;
}
const putBack = async pairs => { for (const [a, b] of pairs) { await transfer('move', [{ id: b, kind: b.endsWith('/') ? 'folder' : '' }], () => [up1(a), base(a)]); } };

/* trash: "<time>~<original folder>~<name>", so one listing is enough to show it and to restore from it */
const TIN = 'trash/', diskOf = p => DISKS.find(d => p.startsWith(d)) || '/', esc = p => p.replace(/[%~:]/g, encodeURIComponent).replace(/\//g, ':'), unesc = p => { try { return decodeURIComponent(p.replace(/:/g, '/')); } catch { return '/'; } };
async function toTrash(l) {
  for (const d of new Set(l.map(f => diskOf(f.id)))) { await folder(d + BOX); await folder(d + BOX + TIN); }
  const t = Date.now().toString(36); return transfer('move', l, f => { let n = `${t}~${esc(f.parent)}~${f.name}`; if (new TextEncoder().encode(n).length > 240) n = `${t}~~${f.name}`; return [diskOf(f.id) + BOX + TIN, n]; });
}
async function inTrash() {
  const all = []; for (const d of ['/', ...DISKS]) try { all.push(...await list(d + BOX + TIN)); } catch (e) { if (e.status === 401) throw e; }
  return all.map(f => { const m = f.name.match(/^([0-9a-z]+)~([^~]*)~(.+)$/s); if (m) Object.assign(f, { name: m[3], from: unesc(m[2]) || '/', mod: parseInt(m[1], 36), kind: f.kind === 'folder' ? 'folder' : kindOf(m[3]) }); return f; });
}

/* ---- state ---- */
const NAV = { home: ['Home', 'home'], files: ['My files', 'drive'], shared: ['Shared by me', 'people'], recent: ['Recent', 'clock'], starred: ['Starred', 'star'], trash: ['Trash', 'trash'] };
const S = { view: 'home', dir: '/', items: [], err: '', mode: 'grid', key: 'name', asc: true, type: '', since: 0, q: '', info: innerWidth > 1300, sel: new Set(), anchor: '', open: new Set(['/']) };
try { const p = JSON.parse(localStorage.getItem('files-ui') || '{}'); for (const k of ['mode', 'key', 'asc', 'info']) if (k in p) S[k] = p[k]; } catch { /* first visit */ } if (innerWidth <= 1100) S.info = false;
const keep = all => { if (innerWidth <= 1100 && !all) return; try { localStorage.setItem('files-ui', JSON.stringify({ mode: S.mode, key: S.key, asc: S.asc, info: S.info })); } catch { /* private window */ } };
const cmp = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }), many = n => n === 1 ? '1 item' : n + ' items';
const size = n => { const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (n >= 999.5 && i < 4) { n /= 1000; i++; } return (n < 10 && i ? n.toFixed(1) : Math.round(n)) + ' ' + u[i]; };
const day = (t, full) => { const d = new Date(t), n = new Date(); return !t ? '' : full ? d.toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' }) : d.toDateString() === n.toDateString() ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en-GB', d.getFullYear() === n.getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }); };
const picked = () => S.items.filter(f => S.sel.has(f.id)), crumbs = p => p.split('/').filter(Boolean).reduce((a, n) => [...a, { name: n, id: (a.at(-1)?.id || '/') + n + '/' }], []);
function shown() {
  let l = S.items; if (S.type) l = l.filter(f => f.kind === S.type); if (S.since) l = l.filter(f => Date.now() - f.mod < S.since * 864e5);
  if (!['recent', 'home'].includes(S.view)) { const v = { name: cmp, mod: (a, b) => a.mod - b.mod, size: (a, b) => a.size - b.size }[S.key]; l = [...l].sort((a, b) => (S.asc ? 1 : -1) * v(a, b)); }
  return [...l.filter(f => f.kind === 'folder'), ...l.filter(f => f.kind !== 'folder')];
}

/* ---- preferences of this browser ---- */
let prefs = {}; try { prefs = JSON.parse(localStorage.getItem('files-prefs') || '{}') || {}; } catch { /* first visit */ }
function setPref(k, v) { prefs[k] = v; try { localStorage.setItem('files-prefs', JSON.stringify(prefs)); } catch { /* private window */ } if (k === 'theme') { if (v) document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme; } }

/* ---- addresses: every view has its own, so Back, reload and bookmarks work ---- */
const enc = p => p.split('/').map(encodeURIComponent).join('/');
const link = () => BASE + (S.view === 'files' ? 'files/' + encodeURIComponent(SRC) + enc(S.dir) : S.view === 'search' ? 'search?q=' + encodeURIComponent(S.q) : S.view === 'settings' ? 'settings/' + S.sec : S.view);
function readAddress() {
  const p = location.pathname.slice(BASE.length).split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } }); S.dir = '/'; S.q = '';
  if (p[0] === 'files') { S.view = 'files'; const r = p.slice(2).filter(Boolean); S.dir = r.length ? '/' + r.join('/') + '/' : '/'; } else if (p[0] === 'search') { S.view = 'search'; S.q = new URLSearchParams(location.search).get('q') || ''; } else if (p[0] === 'settings') { S.view = 'settings'; S.sec = p[1] || 'account'; } else S.view = p[0] in NAV ? p[0] : prefs.start in NAV ? prefs.start : 'home';
}
let ticket = 0; async function load(quiet) {
  if (S.view === 'settings') { ticket++; $('load').hidden = true; return; }
  const n = ++ticket, v = S.view, wait = quiet ? 0 : setTimeout(() => { $('load').hidden = false; document.querySelector('main').className = 'wait'; }, 150); let l = [], err = '';
  try {
    if (v === 'files') l = seen(await list(S.dir)); else if (v === 'search') l = S.q ? await find(S.q) : []; else if (v === 'trash') l = await inTrash(); else if (v === 'recent') l = await recents(60);
    else if (v === 'home') { const r = await recents(40), d = [...new Set(r.map(f => f.parent))].filter(p => p !== '/').slice(0, 4); await some([...new Set(d.map(up1))], 4, p => cache.has(p) ? 0 : list(p).catch(() => {})); l = [...d.map(by).filter(Boolean), ...r.slice(0, 12)]; if (!l.length) l = seen(await list('/')); }
    else { let ids = [...stars]; if (v === 'shared') ids = [...new Set((await api('GET', 'share/list')).filter(x => x.source === SRC && x.pathExists !== false).map(x => x.path))]; const got = new Map(); await some(new Set(ids.map(up1)), 6, async d => { try { (await list(d)).forEach(f => got.set(f.id.replace(/\/$/, ''), f)); } catch (e) { if (e.status === 401) throw e; } }); l = [...new Set(ids.map(i => got.get(i.replace(/\/$/, ''))).filter(Boolean))]; if (v === 'shared') l.forEach(f => f.shared = true); }
  } catch (e) { if (e.status === 401) return; err = e.status === 404 || e.status === 500 && v === 'files' ? 'This folder no longer exists' : e.status === 403 ? 'You do not have access to this folder' : e.message; }
  clearTimeout(wait); if (n !== ticket) return; $('load').hidden = true; document.querySelector('main').className = '';
  const sig = JSON.stringify([err, l]); if (quiet && (sig === S.sig || err)) return; S.sig = sig; S.items = l; S.err = err; const ids = new Set(l.map(f => f.id)); S.sel.forEach(i => ids.has(i) || S.sel.delete(i)); draw();
}
function goTo(view, dir = '/', q = '') { Object.assign(S, { view, dir, q, type: '', since: 0, items: [], err: '' }); S.sel.clear(); crumbs(dir).slice(0, -1).forEach(f => S.open.add(f.id)); history.pushState(null, '', link()); return arrive(); }
// Settings: another module, loaded the first time. It draws in #set, in place of the files.
let sets; const lent = { $, h, I, api, url, menu: (...a) => menu(...a), dialog: (...a) => dialog(...a), toast: (...a) => toast(...a), fail: e => fail(e), signIn: () => signIn(), size, day, base, up1, folder, list, tree, S, cfg, BASE, keep, setPref, get prefs() { return prefs; }, get me() { return me; }, get SRC() { return SRC; }, profile: {}, paintMe() { $('me').innerHTML = sets.face(me.username, this.profile); $('me').title = this.profile.name || me.username; } };
const needSets = async () => sets ||= await import('./settings.js' + new URL(import.meta.url).search);
async function settings(sec) {
  $('load').hidden = false; try { await needSets(); } catch (e) { fail(e); } $('load').hidden = true; if (!sets || S.view !== 'settings') return;
  if (!sets.allowed(sec, me)) { S.sec = sec = 'account'; history.replaceState(null, '', link()); } S.sec = sec; nav(); $('set').scrollTop = 0; return sets.open(sec, lent);
}
function goSettings(sec) { closeAll(); Object.assign(S, { view: 'settings', sec, q: '', items: [], err: '' }); S.sel.clear(); history.pushState(null, '', link()); return arrive(); }
function arrive() { const set = S.view === 'settings'; document.body.classList.toggle('setting', set); $('set').hidden = !set; if (set) { $('q').value = ''; $('clr').hidden = $('hits').hidden = true; $('nav').classList.remove('open'); $('load').hidden = true; document.querySelector('main').className = ''; return settings(S.sec); }
  $('q').value = S.q; $('clr').hidden = !S.q; $('hits').hidden = true; $('nav').classList.remove('open'); $('list').scrollTop = 0; draw(true); some(new Set(['/', ...crumbs(S.dir).map(f => f.id)].filter(d => S.open.has(d) && !tree.has(d))), 4, d => list(d).catch(() => {})).then(() => { nav(); info(); }); return load(); }
addEventListener('popstate', () => { closeAll(); S.items = []; S.sel.clear(); readAddress(); arrive(); });

/* ---- pictures ---- */
const pic = (f, s) => url('resources/preview', { path: f.id, source: SRC, size: s, key: f.mod, inline: 'true' }), raw = f => url(f.kind === 'video' || f.kind === 'audio' ? 'media/stream' : 'resources/view', { source: SRC, file: f.id, viewToken: f.view });
const face = f => ic(f).replace('class="ty"', 'class="big"'), thumb = f => f.prev ? `<img src="${h(pic(f, 'large'))}" alt="" loading="lazy" draggable="false" data-face="${h(f.id)}"${PAGE.has(f.kind) ? ' class="page"' : ''}>` : face(f);
document.addEventListener('error', e => { const i = e.target.dataset?.face; if (i !== undefined) { const t = document.createElement('template'); t.innerHTML = face(by(i) || { kind: 'other' }); e.target.replaceWith(t.content); } }, true);

/* ---- drawing ---- */
let disk = null;
function nav() {
  if (S.view === 'settings') { if (sets) $('nav').innerHTML = `<button class="nv" data-nav="files">${I('left')}<span>Back to files</span></button><hr>` + Object.entries(sets.PAGES).filter(([k]) => sets.allowed(k, me)).map(([k, [t, i, who]], n, a) => (who === 'admin' && a[n - 1]?.[1][2] !== 'admin' ? '<h4>Administration</h4>' : '') + `<button class="nv ${S.sec === k ? 'on' : ''}" data-set="${k}">${I(i)}<span>${t}</span></button>`).join(''); return; }
  const branch = (p, d) => (tree.get(p) || []).slice().sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(n => { const id = p + n + '/', o = S.open.has(id), sub = tree.has(id) ? tree.get(id).length : 1; return `<button class="nv ${S.view === 'files' && S.dir === id ? 'on' : ''}" data-dir="${h(id)}" draggable="true" style="padding-left:${14 + d * 16}px"><i class="tw ${o ? 'open' : ''}" ${sub ? `data-tw="${h(id)}"` : ''}>${sub ? I('chev') : ''}</i>${ic({ kind: 'folder', id })}<span>${h(n)}</span></button>${o ? branch(id, d + 1) : ''}`; }).join('');
  $('nav').innerHTML = (can.create ? `<button id="new">${I('plus')}New</button>` : '') + Object.entries(NAV).map(([k, [t, i]]) => (k === 'shared' ? '<hr>' : '') + `<button class="nv ${S.view === k && (k !== 'files' || S.dir === '/') ? 'on' : ''}" data-nav="${k}">${k === 'files' ? `<i class="tw ${S.open.has('/') ? 'open' : ''}" data-tw="/">${I('chev')}</i>` : ''}${I(i)}<span>${t}</span></button>` + (k === 'files' && S.open.has('/') ? branch('/', 1) : '')).join('') +
    (disk ? `<hr><div class="disk"><b>${I('disk')}Storage</b><div class="bar"><i style="width:${Math.min(100, 100 * disk[0] / disk[1])}%"></i></div><p>${size(disk[0])} of ${size(disk[1])} used</p></div>` : '');
}
const star = f => f.star ? I('star', 'st') : '', moreB = f => `<button class="ib" data-more="${h(f.id)}" aria-label="More actions for ${h(f.name)}">${I('more')}</button>`, at = (f, c) => `class="it ${c}" data-id="${h(f.id)}" draggable="true" tabindex="0" title="${h(f.name)}"`;
const where = f => S.view === 'files' ? size(f.size) + ' · ' + day(f.mod) : S.view === 'trash' ? 'Deleted ' + day(f.mod) : (base(f.parent) || 'My files') + ' · ' + day(f.mod);
function draw(waiting) {
  if (S.view === 'settings') return;
  const l = shown(), fo = l.filter(f => f.kind === 'folder'), fi = l.filter(f => f.kind !== 'folder'), home = S.view === 'home';
  $('crumbs').innerHTML = S.view === 'search' ? `<b>Results for “${h(S.q)}”</b>` : S.view !== 'files' ? `<b>${NAV[S.view][0]}</b>` : [{ id: '/', name: 'My files' }, ...crumbs(S.dir)].map((f, i, a) => i < a.length - 1 ? `<button data-dir="${h(f.id)}">${h(f.name)}</button>${I('chev')}` : `<b>${h(f.name)}</b>`).join('');
  $('vl').className = S.mode === 'list' ? 'on' : ''; $('vg').className = S.mode === 'grid' ? 'on' : ''; $('ii').classList.toggle('on', S.info);
  const row = f => `<div ${at(f, 'row')}><div>${ic(f)}<span class="nm">${h(f.name)}</span>${star(f)}${f.shared ? I('people') : ''}</div><span class="dt">${day(f.mod)}</span><span class="sz">${size(f.size)}</span>${moreB(f)}</div>`;
  const hd = (k, t, c = '') => `<span class="${c}"><button data-sort="${k}">${t}${S.key === k ? I(S.asc ? 'up' : 'dn') : ''}</button></span>`, filt = S.type || S.since;
  const nothing = { files: 'This folder is empty', trash: 'Trash is empty', starred: 'No starred files', shared: 'Nothing is shared', recent: 'No recent files', home: 'No files yet', search: 'Nothing matches' }[S.view];
  $('list').innerHTML = waiting ? '' : S.err ? `<div class="empty"><div>${I('info')}<br><b>${h(S.err)}</b><p><button class="pill o" data-nav="files">Go to My files</button></p></div></div>`
    : !l.length ? `<div class="empty"><div>${I(S.view === 'search' ? 'search' : S.view === 'files' ? 'upf' : NAV[S.view][1])}<br><b>${filt ? 'Nothing matches' : nothing}</b><p>${filt ? 'Remove the filters to see everything.' : S.view === 'search' ? 'Try another word.' : S.view === 'files' && can.create ? 'Drop files here, or use the New button.' : ''}</p></div></div>`
    : S.mode === 'list' ? `<div class="row hd">${hd('name', 'Name')}${hd('mod', S.view === 'trash' ? 'Deleted' : 'Modified', 'dt')}${hd('size', 'Size', 'sz')}<span></span></div>` + [...fo, ...fi].map(row).join('')
    : (fo.length ? `<h2>${home ? 'Recent folders' : 'Folders'}</h2><div class="grid">${fo.map(f => `<div ${at(f, 'fo')}>${ic(f)}<span class="nm">${h(f.name)}</span>${star(f)}${moreB(f)}</div>`).join('')}</div>` : '') + (fi.length ? `<h2>${home ? 'Recent files' : 'Files'}</h2><div class="grid">${fi.map(f => `<div ${at(f, 'fi')}><div class="t">${ic(f)}<span class="nm">${h(f.name)}</span>${star(f)}${moreB(f)}</div><div class="th">${thumb(f)}</div><div class="ft">${h(where(f))}</div></div>`).join('')}</div>` : '');
  nav(); mark();
}
function mark() { document.querySelectorAll('.it').forEach(e => { const on = S.sel.has(e.dataset.id); e.classList.toggle('sel', on); e.setAttribute('aria-selected', on); }); bar(); info(); }
function bar() {
  const n = S.sel.size, b = $('bar'), t = (a, i, l, ok = true) => ok ? `<button class="ib" data-act="${a}" title="${l}" aria-label="${l}">${I(i)}</button>` : ''; b.className = n ? 'act' : '';
  b.innerHTML = n ? t('none', 'x', 'Clear selection') + `<b>${n} selected</b>` + (S.view === 'trash' ? t('restore', 'undo', 'Restore', can.modify) + t('erase', 'trash', 'Delete forever', can.delete) : t('share', 'share', 'Share', n === 1 && can.share) + t('download', 'dl', 'Download', can.download) + t('move', 'move', 'Move', can.modify) + t('trash', 'trash', 'Move to trash', can.modify) + t('star', 'star', 'Star', can.modify))
    : `<button class="chip ${S.type ? 'on' : ''}" data-chip="type">${S.type ? T[S.type][0] : 'Type'}${I('down')}</button><button class="chip ${S.since ? 'on' : ''}" data-chip="since">${S.since ? { 1: 'Last 24 hours', 7: 'Last 7 days', 30: 'Last 30 days' }[S.since] : 'Modified'}${I('down')}</button>` + (S.mode === 'grid' && !['recent', 'home'].includes(S.view) ? `<button class="chip" data-chip="sort">${{ name: 'Name', mod: 'Modified', size: 'Size' }[S.key]}${I(S.asc ? 'up' : 'dn')}</button>` : '') + (S.view === 'trash' && S.items.length && can.delete ? `<span class="sp"></span><button class="pill" data-act="empty">Empty trash</button>` : '');
}
function info() {
  const e = $('info'); e.hidden = !S.info; if (!S.info) return; const s = picked(), f = s.length === 1 ? s[0] : !s.length && S.view === 'files' && S.dir !== '/' ? by(S.dir) : 0, x = `<button class="ib" data-act="info" aria-label="Close details">${I('x')}</button>`, top = e.scrollTop;
  e.innerHTML = s.length > 1 ? `<div class="t"><span>${s.length} items</span>${x}</div><dl><dt>Total size</dt><dd>${size(s.reduce((a, b) => a + b.size, 0))}</dd></dl>` : !f ? `<div class="t"><span>${S.view === 'search' ? 'Search' : NAV[S.view][0]}</span>${x}</div><div class="empty" style="padding:60px 0"><div>${I('eye')}<p>Select a file to see its details.</p></div></div>` :
    `<div class="t">${ic(f)}<span>${h(f.name)}</span>${x}</div>${f.kind === 'folder' ? '' : `<div class="th">${thumb(f)}</div>`}${S.view === 'trash' ? '' : `<h3>Who has access</h3><p style="color:var(--dim);margin:6px 0 10px">${f.shared ? 'Anyone with the link can view' : 'Only people with an account'}</p>${can.share ? `<button class="pill o" data-act="share">${I('share')}Share</button>` : ''}`}<h3>Details</h3><dl><dt>Type</dt><dd>${T[f.kind][0]}${extOf(f.name) && f.kind !== 'folder' ? ' (' + h(extOf(f.name)) + ')' : ''}</dd><dt>Size</dt><dd>${size(f.size)}</dd><dt>${S.view === 'trash' ? 'Original location' : 'Location'}</dt><dd>My files${h((f.from || f.parent).replace(/\/$/, '').replace(/\//g, ' / '))}</dd><dt>${S.view === 'trash' ? 'Deleted' : 'Modified'}</dt><dd>${day(f.mod, 1)}</dd></dl>`; e.scrollTop = top;
}

/* ---- messages and dialogs ---- */
let tm; function toast(t, undo) { clearTimeout(tm); const e = $('toast'); e.hidden = false; e.innerHTML = `<span>${h(t)}</span>` + (undo ? '<button>Undo</button>' : '<span></span>'); if (undo) e.querySelector('button').onclick = async () => { e.hidden = true; await job(undo); }; tm = setTimeout(() => e.hidden = true, 7000); }
const fail = e => { if (e.status !== 401) toast(e.message === 'Failed to fetch' ? 'The server does not answer' : e.message || 'Something went wrong'); };
let busy = 0; async function job(fn) { busy++; $('load').hidden = false; try { await fn(); } catch (e) { fail(e); } busy--; tree.clear(); await Promise.all([...S.open].map(d => d === S.dir && S.view === 'files' ? 0 : list(d).catch(() => S.open.delete(d)))); await load(); }
function dialog(html, ok) { const d = $('dlg'); d.innerHTML = `<form method="dialog">${html}</form>`; d.showModal(); d.querySelector('form').onsubmit = e => { e.preventDefault(); if (ok(d) !== false) d.close(); }; const x = d.querySelector('[data-x]'); if (x) x.onclick = () => d.close(); const t = d.querySelector('input[type=text]:not([readonly])'); if (t) { t.focus(); const k = t.value.lastIndexOf('.'); t.setSelectionRange(0, k > 0 ? k : t.value.length); } return d; }
const foot = t => `<footer><button type="button" class="pill" data-x>Cancel</button><button class="pill f">${t}</button></footer>`;
const badName = n => !n || n === '.' || n === '..' || /[/\\\0]/.test(n) ? 'Use another name, without / or \\' : n.startsWith('.') ? 'A name that starts with a dot would be hidden' : new TextEncoder().encode(n).length > 250 ? 'This name is too long' : '';
const ask = (t, v, b, ok) => dialog(`<h3>${t}</h3><input type="text" id="nm" value="${h(v)}" aria-label="Name" autocomplete="off"><p id="ne" style="color:#d8402f"></p>${foot(b)}`, d => { const n = d.querySelector('input').value.trim(), w = badName(n); if (w) { d.querySelector('#ne').textContent = w; return false; } ok(n); });
const closeAll = () => { close(); if ($('dlg').open) $('dlg').close(); if (!$('view').hidden) shut(); };

/* ---- actions ---- */
const canGo = (l, d) => l.length && !l.some(f => f.kind === 'folder' && d.startsWith(f.id)) && l.some(f => f.parent !== d);
const move = (l, d) => { l = l.filter(f => f.parent !== d); if (!canGo(l, d)) return; return job(async () => { const p = await transfer('move', l, f => [d, f.name]); S.sel.clear(); if (p.length) toast(`${p.length === 1 ? base(p[0][1]) : many(p.length)} moved to ${base(d) || 'My files'}`, () => putBack(p)); }); };
const OFFICE = ['doc', 'sheet', 'slide'], office = f => cfg.onlyOfficeUrl && OFFICE.includes(f.kind);
const edit = f => window.open(BASE + 'edit' + enc(f.id), '_blank');
function open(f) { if (S.view === 'trash') return toast('Restore this item to open it'); if (f.kind === 'folder') return goTo('files', f.id); office(f) ? edit(f) : view(f); }
let cur, roll = []; function view(f) {
  if ($('view').hidden) roll = shown().filter(x => x.kind !== 'folder'); if (!roll.includes(f)) roll = [f]; cur = f; const i = roll.indexOf(f), b = (a, n, l) => `<button class="ib" data-v="${a}" aria-label="${l}" title="${l}">${I(n)}</button>`, e = extOf(f.name);
  const none = `<div class="none">${face(f)}<p>No preview for this file</p></div>`, big = f.prev ? `<img src="${h(pic(f, 'large'))}" alt="${h(f.name)}" data-face="${h(f.id)}">` : none;
  const body = f.kind === 'img' ? (f.view && /^(jpe?g|png|gif|webp|svg|avif|bmp)$/.test(e) ? `<img src="${h(raw(f))}" alt="${h(f.name)}" data-face="${h(f.id)}">` : big) : f.kind === 'video' && f.view ? `<video src="${h(raw(f))}" controls autoplay></video>` : f.kind === 'audio' && f.view ? `<audio src="${h(raw(f))}" controls autoplay></audio>` : f.kind === 'pdf' && f.view ? `<iframe src="${h(raw(f))}" title="${h(f.name)}"></iframe>` : f.kind === 'text' ? '<pre>Loading…</pre>' : big;
  $('view').hidden = false; $('view').innerHTML = `<div class="top">${b('close', 'x', 'Close')}${ic(f)}<b>${h(f.name)}</b><span class="sp"></span>${office(f) ? `<button class="pill" data-v="office">Open in OnlyOffice</button>` : f.kind === 'text' && can.modify ? `<button class="pill" data-v="editor">Edit</button>` : ''}${can.download ? b('download', 'dl', 'Download') : ''}${can.share ? b('share', 'share', 'Share') : ''}</div><div id="stage"><button class="ib" data-v="prev" aria-label="Previous" ${i ? '' : 'style="visibility:hidden"'}>${I('left')}</button><figure>${body}</figure><button class="ib" data-v="next" aria-label="Next" ${i < roll.length - 1 ? '' : 'style="visibility:hidden"'}>${I('chev')}</button></div>`; $('view').querySelector('[data-v=close]').focus();
  if (f.kind === 'text') { const p = $('stage').querySelector('pre'); f.size > 3e6 ? p.textContent = 'This file is too large to show here. Download it to read it.' : api('GET', 'resources', { path: f.id, source: SRC, content: 'true' }).then(d => p.textContent = d.content || 'This file is empty, or cannot be shown as text.').catch(x => p.textContent = x.message); }
}
const shut = () => { $('view').hidden = true; $('view').innerHTML = ''; cur = 0; };
const here = () => S.view === 'files' ? S.dir : '/';
const show = id => { S.sel = new Set([id]); S.anchor = id; mark(); [...document.querySelectorAll('.it')].find(e => e.dataset.id === id)?.scrollIntoView({ block: 'nearest' }); };
const newFolder = n => job(async () => { const d = here(), k = freeName(n, await taken(d), 1); await folder(d + k + '/'); if (S.view !== 'files') await goTo('files', d); S.fresh = d + k + '/'; }).then(() => { show(S.fresh); });
const newDoc = (ext, t) => ask(t, `Untitled.${ext}`, 'Create', n => { const tab = window.open('about:blank', '_blank'); if (extOf(n) !== ext) n += '.' + ext; job(async () => {
  try { const d = here(), k = freeName(n, await taken(d)), b = await fetch(new URL('blank.' + ext, import.meta.url)); if (!b.ok) throw new Error('The blank document is missing'); await fetch(url('resources', { path: d + k, source: SRC }), { method: 'POST', credentials: 'same-origin', body: await b.blob() }).then(x => { if (!x.ok) throw new Refused(x.status, 'This document could not be created'); });
    S.fresh = d + k; if (S.view !== 'files') await goTo('files', d); if (tab) tab.location = BASE + 'edit' + enc(S.fresh); } catch (e) { tab?.close(); throw e; } }).then(() => show(S.fresh)); });
function download(l) { const a = document.createElement('a'); a.href = url('resources/download', { source: SRC, file: l.map(f => f.id.replace(/\/$/, '')), algo: l.length > 1 || l[0].kind === 'folder' ? 'zip' : '' }); a.download = ''; document.body.append(a); a.click(); a.remove(); }
const trash = l => can.modify && job(async () => { const p = await toTrash(l); S.sel.clear(); if (p.length) toast(`${l.length === 1 ? l[0].name : many(l.length)} moved to trash`, () => putBack(p)); });
function palette(l) {
  const c = l.every(f => colors[f.id] === colors[l[0].id]) ? colors[l[0].id] || '' : null, one = (k, t, v) => `<button type="button" class="sw" data-c="${k}" aria-label="${t}" title="${t}" aria-pressed="${c === k}" style="--c:${v}">${c === k ? I('check') : ''}</button>`;
  const d = dialog(`<h3>Folder color</h3><div class="sws">${one('', 'Default', 'light-dark(#5f6b7a,#b4bcc7)')}${Object.entries(COLORS).map(([k, [t, v]]) => one(k, t, v)).join('')}</div><footer><button class="pill">Cancel</button></footer>`, () => {});
  d.querySelector('.sws').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; d.close(); const ids = l.map(f => f.id); job(() => changeColors(o => [...o.filter(([p]) => !ids.includes(p)), ...(b.dataset.c ? ids.map(i => [i, b.dataset.c]) : [])])).then(() => draw()); };
}
function act(a) {
  const s = cur ? [cur] : picked(), f = s[0], one = s.length === 1, what = one ? f.name : many(s.length); if (!f && !['none', 'info', 'empty'].includes(a) && !(a === 'share' && S.view === 'files')) return;
  ({ none() { S.sel.clear(); mark(); }, info() { S.info = !S.info; keep(); draw(); }, open() { open(f); }, download() { download(s); },
    star() { const v = s.some(x => !x.star), ids = s.map(x => x.id); job(async () => { await changeStars(l => v ? [...l, ...ids] : l.filter(x => !ids.includes(x))); toast(v ? `${what} added to Starred` : `${what} removed from Starred`); }); },
    trash() { trash(s); }, color() { palette(s); },
    restore() { job(async () => { for (const d of new Set(s.map(x => x.from || '/'))) for (const c of crumbs(d)) await folder(c.id); const p = await transfer('move', s, x => [x.from || '/', x.name]); S.sel.clear(); toast(p.length === 1 ? `${base(p[0][1])} restored to ${base(up1(p[0][1].replace(/\/$/, ''))) || 'My files'}` : `${many(p.length)} restored`); }); },
    erase() { dialog(`<h3>Delete forever?</h3><p>${h(what)} will be deleted from the server. You can't undo this.</p>${foot('Delete forever')}`, () => { job(async () => { const r = await api('DELETE', 'resources/bulk', {}, s.map(x => ({ source: SRC, path: x.id }))); S.sel.clear(); toast(r.failed?.length ? `${many(r.failed.length)} could not be deleted` : `${what} deleted`); }); }); },
    empty() { S.sel = new Set(S.items.map(x => x.id)); mark(); act('erase'); },
    copy() { job(async () => { const p = await transfer('copy', s, x => [x.parent, x.name.replace(x.kind === 'folder' ? /()$/ : /((\.[^.]+)?)$/, ' copy$1')]); toast(`${many(p.length)} copied`); }); },
    rename() { ask('Rename', f.name, 'Rename', n => { if (n !== f.name) job(async () => { if ((await taken(f.parent)).has(n)) throw new Error(`${n} already exists in this folder`); const p = await transfer('rename', [f], () => [f.parent, n]); S.fresh = p[0]?.[1]; if (p.length) toast(`Renamed to ${n}`, () => putBack(p)); }).then(() => S.fresh && show(S.fresh)); }); },
    async find() { await goTo('files', f.parent); show(f.id); },
    move() {
      let d = ''; const op = new Set(['/']), tr = (p, n) => (p === '/' ? `<button type="button" data-d="/" class="${d === '/' ? 'on' : ''}" style="padding-left:12px">${I('drive')}My files</button>` : '') + (op.has(p) ? (tree.get(p) || []).map(x => [x, p + x + '/']).filter(([, i]) => !s.some(y => y.id === i)).sort((x, y) => x[0].localeCompare(y[0])).map(([x, i]) => `<button type="button" data-d="${h(i)}" class="${d === i ? 'on' : ''}" style="padding-left:${12 + n * 22}px">${ic({ kind: 'folder', id: i })}${h(x)}</button>${tr(i, n + 1)}`).join('') : '');
      const e = dialog(`<h3>Move ${h(what)}</h3><div class="dest"></div>${foot('Move')}`, () => { if (!d) return false; if (!canGo(s, d)) { toast('Choose another folder'); return false; } move(s, d); }), box = e.querySelector('.dest'), paint = () => { const t = box.scrollTop; box.innerHTML = tr('/', 1); box.scrollTop = t; };
      const need = p => tree.has(p) ? 0 : list(p).catch(() => {}); box.onclick = async v => { const b = v.target.closest('[data-d]'); if (!b) return; d = b.dataset.d; op.add(d); paint(); await need(d); paint(); }; paint(); Promise.resolve(need('/')).then(paint); },
    share() { share(f || by(S.dir)); }
  })[a]?.();
}
async function share(f) {
  if (!f) return; const path = f.id.replace(/\/$/, ''); let l = []; try { const r = await api('GET', 'share', { path, source: SRC }); l = Array.isArray(r) ? r : []; } catch (e) { if (e.status !== 404) return fail(e); }
  const s = l[0], ends = s?.expire ? 'Until ' + day(s.expire * 1000, 1) : 'No end date', d = dialog(s ? `<h3>Share ${h(f.name)}</h3><p>Anyone with this link can view and download.<br>${ends}.</p><div class="url"><input type="text" readonly value="${h(s.shareURL)}" aria-label="Link"><button type="button" class="pill f" id="cl">Copy</button></div><footer><button type="button" class="pill" id="un" style="margin-right:auto">Stop sharing</button><button class="pill">Done</button></footer>`
    : `<h3>Share ${h(f.name)}</h3><p>Create a link that lets anyone view and download ${f.kind === 'folder' ? 'this folder' : 'this file'}, without an account.</p><label><span>The link works</span><select id="exp"><option value="1">for 1 day</option><option value="7" selected>for 7 days</option><option value="30">for 30 days</option><option value="">without an end date</option></select></label>${foot('Create link')}`, x => { if (s) return; const e = x.querySelector('#exp').value; api('POST', 'share', {}, { source: SRC, path, ...(e ? { expires: e, unit: 'days' } : {}) }).then(() => { f.shared = true; draw(); share(f); }).catch(fail); });
  if (s) { d.querySelector('#cl').onclick = async v => { const i = d.querySelector('input'); i.select(); try { await navigator.clipboard.writeText(i.value); v.target.textContent = 'Copied'; } catch { v.target.textContent = document.execCommand('copy') ? 'Copied' : 'Press Cmd C'; } }; d.querySelector('#un').onclick = async () => { try { for (const x of l) await api('DELETE', 'share', { hash: x.hash }); f.shared = false; d.close(); toast(`${f.name} is no longer shared`); load(); } catch (e) { fail(e); } }; }
}

/* ---- menus ---- */
function menu(x, y, items) {
  close(); const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu'); m.innerHTML = items.map((i, n) => i ? `<button role="menuitem" data-n="${n}">${i[0] ? I(i[0]) : '<svg class="i"></svg>'}${h(i[1])}${i[3] ? `<kbd>${i[3]}</kbd>` : ''}</button>` : '<hr>').join(''); document.body.append(m);
  m.style.left = Math.max(8, Math.min(x, innerWidth - m.offsetWidth - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - m.offsetHeight - 8)) + 'px';
  m.onclick = e => { const b = e.target.closest('button'); if (b) { close(); items[b.dataset.n][2](); } }; m.onkeydown = e => { const b = [...m.querySelectorAll('button')], i = b.indexOf(document.activeElement); if (e.key === 'ArrowDown') b[(i + 1) % b.length].focus(); if (e.key === 'ArrowUp') b[(i - 1 + b.length) % b.length].focus(); if (e.key.startsWith('Arrow')) e.preventDefault(); }; m.querySelector('button').focus();
}
const close = () => document.querySelectorAll('.menu').forEach(m => m.remove());
const A = (i, t, a, k) => [i, t, () => act(a), k];
const itemMenu = (x, y) => { const s = picked(), one = s.length === 1; menu(x, y, (S.view === 'trash' ? [can.modify && A('undo', 'Restore', 'restore'), can.delete && A('trash', 'Delete forever', 'erase')] : [one && A('open', 'Open', 'open', 'Enter'), can.download && A('dl', 'Download', 'download'), one && can.modify && A('edit', 'Rename', 'rename', 'F2'), can.create && A('copy', 'Make a copy', 'copy'), 0, one && can.share && A('share', 'Share', 'share'), can.modify && A('move', 'Move to…', 'move'), one && S.view !== 'files' && A('drive', 'Show in its folder', 'find'), can.modify && A('star', s.every(f => f.star) ? 'Remove from Starred' : 'Add to Starred', 'star'), can.modify && s.every(f => f.kind === 'folder') && A('color', 'Folder color…', 'color'), 0, one && !S.info && A('info', 'Details', 'info'), can.modify && A('trash', 'Move to trash', 'trash', 'Delete')]).filter(i => i !== false && i !== undefined)); };
const newMenu = (x, y) => can.create && menu(x, y, [['drive', 'New folder', () => ask('New folder', 'Untitled folder', 'Create', newFolder)], 0, ['upf', 'Upload files', () => $('pick').click()], ['drive', 'Upload a folder', () => $('pickdir').click()], ...(cfg.onlyOfficeUrl ? [0, ['edit', 'New document', () => newDoc('docx', 'New document')], ['list', 'New spreadsheet', () => newDoc('xlsx', 'New spreadsheet')], ['open', 'New presentation', () => newDoc('pptx', 'New presentation')]] : [])]);
const meMenu = (x, y) => menu(x, y, [['user', 'Account', () => goSettings('account')], ['gear', 'Settings', () => goSettings(me.permissions?.admin ? 'users' : 'preferences')], ['refresh', 'Original interface', () => location.href = BASE + 'files/' + encodeURIComponent(SRC) + enc(here()) + '?classic'], 0, ['out', 'Sign out', async () => { try { await api('POST', 'auth/logout'); } catch { /* already signed out */ } location.href = BASE + 'login'; }]]);

/* ---- uploads: two at a time, in pieces, so that a large file survives a slow line ---- */
const PIECE = 10 * 1024 * 1024; let ups = [], running = 0;
async function upload(l, dir) {   // l: [{ file, rel }], rel is the path inside the dropped folder
  if (!l.length || !can.create) return; let mode = '';
  try {
    const have = await list(dir), tops = new Map(have.map(f => [f.name, f.kind === 'folder'])), clash = l.filter(x => !x.rel.includes('/') && tops.has(x.rel) && !tops.get(x.rel));
    if (clash.length) { mode = await new Promise(done => { const d = dialog(`<h3>${clash.length === 1 ? h(clash[0].rel) + ' already exists' : many(clash.length) + ' already exist'}</h3><p>Keep both, or replace what is in this folder?</p><footer><button type="button" class="pill" data-x>Cancel</button><button type="button" class="pill" id="rep">Replace</button><button class="pill f">Keep both</button></footer>`, () => done('both')); d.querySelector('#rep').onclick = () => { done('replace'); d.close(); }; d.addEventListener('close', () => done('stop'), { once: true }); }); if (mode === 'stop') return; if (mode === 'replace' && !can.modify) return toast('You are not allowed to replace files here'); }
    const t = new Set(tops.keys()), dirs = new Map();
    for (const x of l) if (x.rel.includes('/')) { const r = x.rel.split('/')[0]; if (!dirs.has(r)) { const n = freeName(r, t, 1); t.add(n); dirs.set(r, n); } x.rel = dirs.get(r) + x.rel.slice(r.length); } else if (!(mode === 'replace' && clash.includes(x))) { x.rel = freeName(x.rel, t); t.add(x.rel); }
    const made = new Set(); for (const x of l) { const p = x.rel.split('/').slice(0, -1); for (let i = 1; i <= p.length; i++) { const k = dir + p.slice(0, i).join('/') + '/'; if (!made.has(k)) { made.add(k); await folder(k); } } }
    for (const x of l) if (x.file) ups.push({ n: base(x.rel), path: dir + x.rel, file: x.file, p: 0, state: 'wait', over: mode === 'replace' && clash.includes(x) });
  } catch (e) { return fail(e); }
  up(); while (running < 2 && ups.some(u => u.state === 'wait')) worker(); if (!l.some(x => x.file)) load();
}
async function worker() {
  running++; let u; while ((u = ups.find(x => x.state === 'wait'))) { u.state = 'go'; up(); try { await send(u); u.state = 'done'; } catch (e) { u.state = u.stop ? 'stop' : 'bad'; u.why = e.message; } up(); if (up1(u.path) === S.dir) load(true); }
  if (!--running) { tree.clear(); [...S.open].forEach(d => list(d).then(nav).catch(() => {})); if (S.view !== 'files') load(true); storage(); }
}
async function send(u) {
  const n = u.file.size, id = crypto.randomUUID?.() || String(Math.random()).slice(2); let at0 = 0, tries = 0;
  do {
    const part = u.file.slice(at0, at0 + PIECE);
    try {
      await new Promise((ok, no) => {
        const x = u.x = new XMLHttpRequest(); x.open('POST', url('resources', { path: u.path, source: SRC, override: u.over ? 'true' : '', ...(n > PIECE ? { _chunkSeq: at0 } : {}) })); x.setRequestHeader('X-File-Upload-Session', id); x.setRequestHeader('X-File-Total-Size', n); if (n > PIECE) x.setRequestHeader('X-File-Chunk-Offset', at0);
        x.upload.onprogress = e => { u.p = 100 * (at0 + e.loaded) / (n || 1); ring(u); }; x.onload = () => { if (x.status < 300) return ok(); if (x.status === 401) signIn(); let m = ''; try { m = JSON.parse(x.responseText).message; } catch { /* not JSON */ } no(new Refused(x.status, x.status === 409 ? 'A file with this name already exists' : m || 'Refused by the server')); }; x.onerror = () => no(new Refused(0, 'The connection was lost')); x.onabort = () => no(new Error('Cancelled')); x.send(part);
      });
      at0 += part.size; tries = 0;
    } catch (e) { if (u.stop || e.status || ++tries > 4) throw e; await new Promise(r => setTimeout(r, 1500 * tries)); }
  } while (at0 < n);
}
const ring = u => { const e = $('ups').querySelector(`[data-u="${ups.indexOf(u)}"] .ring`); if (e) e.style.setProperty('--p', u.p); };
function up() {
  const e = $('ups'), n = ups.filter(u => u.state === 'wait' || u.state === 'go').length, bad = ups.filter(u => u.state === 'bad').length; e.hidden = !ups.length; const top = e.querySelector('ul')?.scrollTop || 0;
  e.innerHTML = `<h4>${n ? 'Uploading ' + many(n) : bad ? many(bad) + ' not uploaded' : many(ups.filter(u => u.state === 'done').length) + ' uploaded'}<button class="ib" id="ux" aria-label="${n ? 'Cancel uploads' : 'Close uploads'}" title="${n ? 'Cancel uploads' : 'Close'}">${I('x')}</button></h4><ul>${ups.map((u, i) => `<li><div data-u="${i}" title="${h(u.why || u.n)}">${ic({ kind: kindOf(u.n) })}<span class="nm" style="font-weight:400">${h(u.n)}</span>${u.state === 'done' ? I('check', 'ok') : u.state === 'bad' || u.state === 'stop' ? `<span style="color:#d8402f">${u.state === 'bad' ? 'Failed' : 'Cancelled'}</span>` : `<i class="ring" style="--p:${u.p}"></i>`}</div></li>`).slice(0, 300).join('')}</ul>`; e.querySelector('ul').scrollTop = top;
  $('ux').onclick = () => { if (n) { ups.forEach(u => { if (u.state === 'wait') u.state = 'stop'; if (u.state === 'go') { u.stop = 1; u.x?.abort(); } }); up(); } else { ups = []; up(); } };
}
addEventListener('beforeunload', e => { if (running || busy) e.preventDefault(); });
async function dropped(dt) {   // files and whole folders
  const out = [], roots = [...dt.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean); if (!roots.length) return [...dt.files].map(file => ({ file, rel: file.name }));
  const walk = async (e, p) => { if (e.name === '.DS_Store') return; if (e.isFile) return out.push({ file: await new Promise((a, b) => e.file(a, b)), rel: p + e.name }); out.push({ rel: p + e.name + '/' }); const r = e.createReader(); for (;;) { const l = await new Promise((a, b) => r.readEntries(a, b)); if (!l.length) break; for (const x of l) await walk(x, p + e.name + '/'); } };
  for (const e of roots) await walk(e, ''); return out;
}

/* ---- pointer ---- */
const L = $('list'), idOf = e => e.target.closest?.('.it')?.dataset.id || '';
function pick(id, e) { const l = [...document.querySelectorAll('.it')].map(x => x.dataset.id); if (e.shiftKey && l.includes(S.anchor)) { const [a, b] = [l.indexOf(S.anchor), l.indexOf(id)].sort((x, y) => x - y); S.sel = new Set(l.slice(a, b + 1)); } else { if (e.metaKey || e.ctrlKey) S.sel.has(id) ? S.sel.delete(id) : S.sel.add(id); else S.sel = new Set([id]); S.anchor = id; } mark(); }
let swept = 0;
L.addEventListener('click', e => { const m = e.target.closest('[data-more]'), s = e.target.closest('[data-sort]'); if (s) { const k = s.dataset.sort; S.asc = S.key === k ? !S.asc : true; S.key = k; keep(); return draw(); } if (m) { const id = m.dataset.more; if (!S.sel.has(id)) { S.sel = new Set([id]); mark(); } const r = m.getBoundingClientRect(); e.stopPropagation(); return itemMenu(r.left, r.bottom); } const id = idOf(e); if (id) pick(id, e); else if (!swept && S.sel.size) { S.sel.clear(); mark(); } swept = 0; });
L.addEventListener('dblclick', e => { const id = idOf(e); if (id && !e.target.closest('[data-more]')) open(by(id)); });
$('nav').addEventListener('contextmenu', e => { const d = e.target.closest('[data-dir]')?.dataset.dir, f = by(d); if (!f) return; e.preventDefault(); const go = fn => () => fn(f); menu(e.clientX, e.clientY, [['open', 'Open', go(open)], can.share && ['share', 'Share', go(share)], can.modify && ['color', 'Folder color…', () => palette([f])], can.modify && 0, can.modify && ['trash', 'Move to trash', () => trash([f])]].filter(i => i !== false && i !== undefined)); });
L.parentNode.addEventListener('contextmenu', e => { e.preventDefault(); const id = idOf(e); if (id) { if (!S.sel.has(id)) { S.sel = new Set([id]); mark(); } itemMenu(e.clientX, e.clientY); } else if (S.view === 'files') newMenu(e.clientX, e.clientY); });
L.addEventListener('pointerdown', e => {
  if (e.button || e.pointerType === 'touch' || idOf(e) || e.target.closest('button') || e.offsetX > L.clientWidth) return; const r = L.getBoundingClientRect(), x0 = e.clientX - r.left, y0 = e.clientY - r.top + L.scrollTop, keep = e.metaKey || e.ctrlKey ? [...S.sel] : []; let q;
  const mv = v => { const x = Math.max(0, Math.min(v.clientX - r.left, L.clientWidth)), y = v.clientY - r.top + L.scrollTop; if (!q) { if (Math.hypot(x - x0, y - y0) < 6) return; q = document.createElement('div'); q.id = 'mq'; L.append(q); } q.style.cssText = `left:${Math.min(x, x0)}px;top:${Math.min(y, y0)}px;width:${Math.abs(x - x0)}px;height:${Math.abs(y - y0)}px`; const b = q.getBoundingClientRect(); S.sel = new Set(keep); document.querySelectorAll('.it').forEach(i => { const c = i.getBoundingClientRect(); if (c.left < b.right && c.right > b.left && c.top < b.bottom && c.bottom > b.top) S.sel.add(i.dataset.id); }); mark(); };
  const end = () => { removeEventListener('pointermove', mv); if (q) { q.remove(); swept = 1; setTimeout(() => swept = 0); } }; addEventListener('pointermove', mv); addEventListener('pointerup', end, { once: true });
});
let drag = 0; const spot = e => { const i = e.target.closest?.('.it,[data-dir],[data-nav=files],[data-nav=trash]'); if (!i) return; if (i.dataset.nav) return { e: i, d: i.dataset.nav === 'trash' ? 'trash' : '/' }; const d = i.dataset.id || i.dataset.dir; return d.endsWith('/') ? { e: i, d } : undefined; };
let hover = '', ht; const tease = d => {   // a closed folder of the tree opens when something is held over it
  if (d === hover) return; clearTimeout(ht); hover = d; if (d && !S.open.has(d)) ht = setTimeout(async () => { if (!drag) return; S.open.add(d); if (!tree.has(d)) await list(d).catch(() => {}); nav(); }, 600); };
addEventListener('pointermove', () => { if (drag) { drag = 0; wipe(); } });   // the browser sends none while dragging: the drag was abandoned
addEventListener('dragstart', e => { const id = idOf(e), t = e.target.closest?.('#nav [data-dir]')?.dataset.dir; if ((!id && !(t && by(t))) || (id && S.view === 'trash') || !can.modify) return e.preventDefault(); if (id && !S.sel.has(id)) { S.sel = new Set([id]); mark(); } drag = id ? picked() : [by(t)]; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); const g = document.createElement('div'); g.textContent = drag.length === 1 ? drag[0].name : many(drag.length); g.style.cssText = 'position:fixed;top:-99px;background:#0b5fc4;color:#fff;padding:10px 18px;border-radius:8px;font-weight:600'; document.body.append(g); e.dataTransfer.setDragImage(g, -8, -8); setTimeout(() => { g.remove(); document.querySelectorAll('.sel').forEach(x => x.classList.add('cut')); }); });
const wipe = () => document.querySelectorAll('.drop').forEach(x => x.classList.remove('drop'));
addEventListener('dragover', e => { const s = spot(e); wipe(); tease(drag && e.target.closest?.('#nav') && s && s.d !== 'trash' ? s.d : ''); const ext = !drag && can.create && S.view !== 'trash' && S.view !== 'settings' && e.dataTransfer.types.includes('Files'); if (!drag && e.dataTransfer.types.includes('Files')) { e.preventDefault(); if (ext) $('over').hidden = false; else e.dataTransfer.dropEffect = 'none'; } if (s && (drag ? s.d === 'trash' || canGo(drag, s.d) : ext && s.d !== 'trash')) { e.preventDefault(); s.e.classList.add('drop'); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) { $('over').hidden = true; wipe(); } });
addEventListener('drop', async e => { e.preventDefault(); $('over').hidden = true; const s = spot(e), l = drag; drag = 0; wipe(); tease(''); if (l) { if (s?.d === 'trash') trash(l); else if (s) move(l, s.d); } else if (S.view !== 'trash' && S.view !== 'settings') { const to = s && s.d !== 'trash' ? s.d : here(), files = await dropped(e.dataTransfer); if (S.view !== 'files') goTo('files', to); upload(files, to); } });
addEventListener('dragend', () => { drag = 0; tease(''); wipe(); document.querySelectorAll('.cut').forEach(x => x.classList.remove('cut')); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.menu')) close(); if (!e.target.closest('#search')) $('hits').hidden = true; if (!e.target.closest('#nav,#burger')) $('nav').classList.remove('open'); });
document.addEventListener('click', e => {
  const q = s => e.target.closest(s), t = q('[data-tw]'), n = q('[data-nav]'), d = q('[data-dir]'), a = q('[data-act]'), c = q('[data-chip]'), v = q('[data-v]'), hit = q('[data-hit]');
  if (q('[data-set]')) return goSettings(q('[data-set]').dataset.set);
  if (t) { const i = t.dataset.tw; if (S.open.has(i)) { S.open.delete(i); nav(); } else { S.open.add(i); nav(); if (!tree.has(i)) list(i).then(nav).catch(fail); } } else if (hit) { $('hits').hidden = true; const f = by(hit.dataset.hit); if (f.kind === 'folder' || office(f)) open(f); else goTo('files', f.parent).then(() => { show(f.id); const g = by(f.id); if (g) view(g); }); } else if (n) goTo(n.dataset.nav); else if (d) goTo('files', d.dataset.dir);
  else if (a) act(a.dataset.act); else if (q('#new')) { const r = $('new').getBoundingClientRect(); newMenu(r.left, r.top); } else if (q('#me')) { const r = $('me').getBoundingClientRect(); meMenu(r.right - 248, r.bottom + 6); }
  else if (c) { const r = c.getBoundingClientRect(), k = c.dataset.chip, set = (o, x, l) => [S[o] === x ? 'check' : '', l, () => { S[o] = x; S.sel.clear(); keep(); draw(); }]; menu(r.left, r.bottom + 4, k === 'type' ? [set('type', '', 'Any type'), 0, ...['folder', 'doc', 'sheet', 'slide', 'pdf', 'img', 'video', 'audio', 'text', 'zip'].map(x => set('type', x, T[x][0]))] : k === 'since' ? [set('since', 0, 'Any time'), 0, set('since', 1, 'Last 24 hours'), set('since', 7, 'Last 7 days'), set('since', 30, 'Last 30 days')] : [set('key', 'name', 'Name'), set('key', 'mod', 'Modified'), set('key', 'size', 'Size'), 0, set('asc', true, 'Ascending'), set('asc', false, 'Descending')]); }
  else if (v) { const k = v.dataset.v, i = roll.indexOf(cur); if (k === 'close') shut(); else if (k === 'prev' || k === 'next') view(roll[i + (k === 'next' ? 1 : -1)]); else if (k === 'office') edit(cur); else if (k === 'editor') window.open(BASE + 'files/' + encodeURIComponent(SRC) + enc(cur.id) + '?classic#edit', '_blank'); else act(k); }
  else if (e.target.id === 'view' || e.target.tagName === 'FIGURE') shut();
});

/* ---- search and keyboard ---- */
let hi = -1, st, sn = 0; const hits = l => { hi = -1; $('hits').hidden = !l.length; $('hits').innerHTML = l.map(f => `<button data-hit="${h(f.id)}">${ic(f)}<span>${h(f.name)}<small>${h(['My files', ...crumbs(f.parent).map(x => x.name)].join(' / '))}</small></span></button>`).join(''); };
$('q').oninput = () => { const q = $('q').value.trim(), n = ++sn; clearTimeout(st); $('clr').hidden = !$('q').value; if (!q) return hits([]); st = setTimeout(() => find(q).then(l => { if (n === sn && document.activeElement === $('q')) hits(l.sort((a, b) => b.mod - a.mod).slice(0, 6)); }).catch(() => {}), 200); };
const run = () => { sn++; clearTimeout(st); const q = $('q').value.trim(); if (q) goTo('search', '/', q); };
$('q').onkeydown = e => { const b = [...$('hits').children]; if (e.key === 'Enter') hi >= 0 && !$('hits').hidden ? b[hi].click() : run(); else if (e.key === 'Escape') { $('hits').hidden = true; $('q').blur(); } else if (/Arrow(Up|Down)/.test(e.key) && b.length) { e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length; b.forEach((x, i) => x.classList.toggle('cur', i === hi)); } };
$('go').onclick = run; $('clr').onclick = () => { sn++; $('q').value = ''; $('clr').hidden = $('hits').hidden = true; if (S.view === 'search') goTo('files'); $('q').focus(); };
$('vl').onclick = () => { S.mode = 'list'; keep(); draw(); }; $('vg').onclick = () => { S.mode = 'grid'; keep(); draw(); }; $('ii').onclick = () => act('info'); $('burger').onclick = () => $('nav').classList.toggle('open');
const chosen = async e => { const l = [...e.target.files].map(file => ({ file, rel: file.webkitRelativePath || file.name })), d = here(); e.target.value = ''; if (S.view !== 'files') await goTo('files', d); upload(l, d); }; $('pick').onchange = $('pickdir').onchange = chosen;
addEventListener('keydown', e => {
  if (/INPUT|SELECT|TEXTAREA|VIDEO|AUDIO/.test(e.target.tagName) || $('dlg').open || $('sign')) return; const k = e.key;
  if (!$('view').hidden) { const i = roll.indexOf(cur); if (k === 'Escape') shut(); if (k === 'ArrowLeft' && i > 0) view(roll[i - 1]); if (k === 'ArrowRight' && i < roll.length - 1) view(roll[i + 1]); return; }
  if (k === 'Escape') { if (document.querySelector('.menu')) return close(); return act('none'); } if (e.target.closest('.menu')) return;
  if (k === '/') { e.preventDefault(); return $('q').focus(); } if (S.view === 'settings') return; if ((e.metaKey || e.ctrlKey) && k === 'a') { e.preventDefault(); S.sel = new Set(shown().map(f => f.id)); return mark(); }
  const it = [...document.querySelectorAll('.it')], l = it.map(x => x.dataset.id);
  if (/^Arrow/.test(k) && it.length && !e.target.closest('#nav,header')) { e.preventDefault(); let i = l.indexOf(S.anchor); if (i < 0 || !S.sel.size) i = k === 'ArrowUp' || k === 'ArrowLeft' ? it.length - 1 : 0; else if (k === 'ArrowLeft') i--; else if (k === 'ArrowRight') i++; else { const r = it[i].getBoundingClientRect(), s = k === 'ArrowDown' ? 1 : -1; let best = -1, bd = 1e9; it.forEach((x, n) => { const c = x.getBoundingClientRect(), dy = (c.top - r.top) * s; if (dy > 5) { const d = dy * 10 + Math.abs(c.left - r.left); if (d < bd) { bd = d; best = n; } } }); i = best < 0 ? i : best; } i = Math.max(0, Math.min(i, it.length - 1)); S.sel = new Set([l[i]]); S.anchor = l[i]; mark(); it[i].focus({ preventScroll: true }); it[i].scrollIntoView({ block: 'nearest' }); return; }
  if (!S.sel.size || e.target.closest('button')) return; if (k === 'Enter') { e.preventDefault(); open(picked()[0]); } if (k === 'F2' && S.sel.size === 1 && S.view !== 'trash' && can.modify) act('rename'); if (k === 'Delete' || (k === 'Backspace' && e.metaKey)) act(S.view === 'trash' ? 'erase' : 'trash');
});

/* ---- sign in, editor, start ---- */
function signIn() {
  if ($('sign')) return; closeAll(); const d = document.createElement('div'); d.id = 'sign'; const logo = document.querySelector('.brand svg').outerHTML;
  d.innerHTML = `<form>${logo}<h1>Sign in to ${h(cfg.name)}</h1><label>User name<input name="username" autocomplete="username" autocapitalize="none" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><label id="otp" hidden>Code from your app<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8"></label><p role="alert"></p><footer><a href="${BASE}login?classic" style="color:var(--accent)">Other ways to sign in</a><button class="pill f">Sign in</button></footer></form>`; document.body.append(d); d.querySelector('input').focus();
  d.querySelector('form').onsubmit = async e => { e.preventDefault(); const f = e.target, p = d.querySelector('p'); p.textContent = ''; try { const r = await fetch(url('auth/login', { username: f.username.value }), { method: 'POST', credentials: 'same-origin', headers: { 'X-Password': encodeURIComponent(f.password.value), ...(f.code.value ? { 'X-Secret': f.code.value.replace(/\s/g, '') } : {}) } }); if (r.ok) { if (location.pathname === BASE + 'login') location.replace(BASE); else location.reload(); return; } const t = await r.json().catch(() => ({})); p.textContent = r.status === 429 ? 'Too many attempts, wait a few minutes' : /otp|totp|2fa/i.test(t.message || '') ? (d.querySelector('#otp').hidden = false, f.code.focus(), f.code.value ? 'This code is not the right one' : 'Type the code given by your app') : 'Wrong user name or password'; } catch { p.textContent = 'The server does not answer'; } };
}
const storage = () => api('GET', 'settings/sources').then(r => { const s = r[SRC]; if (s?.readOnly) Object.assign(can, { create: false, modify: false, delete: false }); if (s?.total) { disk = [s.usedAlt || s.used, s.total]; if (S.sig) nav(); } }).catch(() => {});
async function editor(path) {
  document.querySelectorAll('body>header,#nav,#work').forEach(e => e.remove()); document.title = base(path); const e = document.createElement('div'); e.innerHTML = '<div id="editor"></div>'; document.body.append(e.firstChild);
  const say = t => { $('editor').innerHTML = `<div class="empty"><div>${I('info')}<br><b>${h(t)}</b><p><a style="color:var(--accent)" href="${BASE}files/${encodeURIComponent(SRC)}${h(enc(up1(path)))}">Back to its folder</a></p></div></div>`; };
  try { const c = await api('GET', 'office/config', { path, source: SRC }); await new Promise((ok, no) => { const s = document.createElement('script'); s.src = cfg.onlyOfficeUrl.replace(/\/$/, '') + '/web-apps/apps/api/documents/api.js'; s.onload = ok; s.onerror = () => no(new Error('OnlyOffice does not answer')); document.head.append(s); }); $('editor').innerHTML = '<div id="oo"></div>'; new window.DocsAPI.DocEditor('oo', { ...c, type: 'desktop', width: '100%', height: '100%' }); } catch (x) { say(x.message); }
}
async function start() {
  $('burger').innerHTML = I('list'); $('go').innerHTML = I('search'); $('clr').innerHTML = I('x'); $('vl').innerHTML = I('list'); $('vg').innerHTML = I('grid'); $('ii').innerHTML = I('info'); document.querySelector('.brand span').textContent = cfg.name; $('q').placeholder = 'Search in ' + cfg.name;
  if (location.pathname === BASE + 'login') return signIn();
  try { me = await api('GET', 'users', { username: 'self' }); } catch (e) { return e.status === 401 || e.status === 403 ? signIn() : fail(e); }
  const s = me.scopes?.[0]; if (!s || me.username === 'anonymous') return signIn(); if (me.requirePasswordChange) return location.replace(BASE + 'login?classic'); SRC = s.name; can = { ...s.permissions, share: me.permissions?.share }; $('me').textContent = me.username[0].toUpperCase(); $('me').title = me.username; api('GET', 'users/profiles').then(async r => { lent.profile = r[me.username] || {}; if (lent.profile.name || lent.profile.photo) { await needSets(); sets.lend(lent); lent.paintMe(); } }).catch(() => {});
  const p = location.pathname.slice(BASE.length); if (p.startsWith('edit/')) return editor(decodeURIComponent(p.slice(4)));
  await Promise.all([readStars().catch(() => {}), readColors().catch(() => {}), storage()]); readAddress(); history.replaceState(null, '', link()); crumbs(S.dir).slice(0, -1).forEach(f => S.open.add(f.id)); arrive();
}
// What others change (Samba, another device) appears by itself while the page is visible.
const calm = () => !document.hidden && !busy && !drag && !$('dlg').open && $('view').hidden && !document.querySelector('.menu,#mq,#sign') && SRC && $('nav');
setInterval(() => { if (calm() && S.view === 'files') load(true); }, 8000); document.addEventListener('visibilitychange', () => { if (calm()) load(true); });
start();
