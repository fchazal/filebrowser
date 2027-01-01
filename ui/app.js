// "Files": an interface close to Google Drive.
// Plain JavaScript, no build step. Everything goes through the engine's own API, with the user's rights.
const $ = id => document.getElementById(id), h = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const cfg = JSON.parse($('app-config').textContent), BASE = cfg.baseURL || '/';
// A share link opens the same interface on one folder, without an account: HASH names the link, LINK holds its settings.
const HASH = location.pathname.slice(BASE.length).match(/^public\/share\/([^/]+)/)?.[1] || '', HOME = HASH ? BASE + 'public/share/' + HASH : ''; let LINK = {};
const mod = f => import(`./${f}.js${new URL(import.meta.url).search}`);   // modules loaded when they are needed
// Hidden folder kept in the data itself: trash, and the starred files of each user.
const BOX = '.files/';
// Folders that are separate disks: they get their own trash, otherwise deleting a film would copy it to the other disk.
const DISKS = ['/Media/Video/'];
document.title = cfg.name;

const P = {
  plus: 'M12 5v14M5 12h14', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', drive: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.200.8 3.500 2.600 3.500 5.500', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2', star: 'M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6L3.400 9.800l6-.8z', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', disk: 'M4 14h16v5H4zM4 14l3-9h10l3 9M16.500 16.500h.01', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', x: 'M6 6l12 12M18 6L6 18', chev: 'M9 6l6 6-6 6', min: 'M6 18h12', zip: 'M4 5h16v14H4zM12 5v3M12 10v2M12 14v2', cut: 'M6.500 20a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM17.500 20a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 15.500L18 4M16 15.500L6 4', paste: 'M9 5H6v16h12V5h-3M9 3h6v4H9z', all: 'M4 4h16v16H4zM8 12l3 3 5-6', left: 'M15 6l-6 6 6 6', down: 'M6 9l6 6 6-6', up: 'M12 19V5M6 11l6-6 6 6', dn: 'M12 5v14M6 13l6 6 6-6', list: 'M4 6h16M4 12h16M4 18h16', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01', more: 'M12 5.500v.01M12 12v.01M12 18.500v.01', dl: 'M12 4v11M7 11l5 5 5-5M5 20h14', link: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1-1', share: 'M9.500 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-4 3-6 6.500-6 1.500 0 2.800.4 3.900 1M18 14v6M15 17h6', edit: 'M4 20h4L19 9l-4-4L4 16z', move: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 13h6M12.500 10.500L15 13l-2.500 2.500', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', upf: 'M12 16V5M7 10l5-5 5 5M5 20h14', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', check: 'M5 12.500l4.500 4.500L19 7.500', gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1.500-2-3.500-2.300.9-1.700-1L14.500 4h-5L9 6.900l-1.700 1L5 7 3 10.500 5 12l-2 1.500L5 17l2.300-.9 1.700 1 .5 2.900h5l.5-2.900 1.700-1 2.300.9 2-3.500z', out: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9', refresh: 'M20 11a8 8 0 1 0-2.300 6M20 5v6h-6', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400', moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z', app: 'M5 4h14v11H5zM9 20h6M12 7v5M9.500 10l2.500 2.500 2.500-2.500', cable: 'M4 9a8 8 0 0 1 15.500 2A4.500 4.500 0 0 1 18 20H7a5 5 0 0 1-3-9M12 11v6M9.500 14.500L12 17l2.500-2.500', color: 'M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 1.900-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10zM7.500 11.500h.01M10.500 7.500h.01M15 7.800h.01', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20.500c0-4 3.500-6 8-6s8 2 8 6', group: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6.500 19c0-3.300 2.300-5 5.500-5s5.500 1.700 5.500 5M5 12a2.300 2.300 0 1 0 0-4.600M2 17.500c0-2 .8-3.200 2.300-3.700M19 12a2.300 2.300 0 1 1 0-4.600M22 17.500c0-2-.8-3.200-2.300-3.700', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2', key: 'M8 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 11h9v3M17.500 11v3', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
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
const caret = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.500l6.500 5.500L9 17.500z"/></svg>';   // solid, like the one of Google Drive
class Refused extends Error { constructor(status, text) { super(text); this.status = status; } }
const url = (path, params = {}) => { const q = new URLSearchParams(); if (HASH) params = { ...params, source: '', hash: HASH }; for (const [k, v] of Object.entries(params)) for (const x of [].concat(v)) if (x !== undefined && x !== '') q.append(k, x); return `${BASE}${HASH ? 'public/' : ''}api/${path}?${q}`; };
async function api(method, path, params, body) {
  const json = body !== undefined && typeof body !== 'string';
  const r = await fetch(url(path, params), { method, credentials: 'same-origin', headers: json ? { 'Content-Type': 'application/json' } : {}, body: json ? JSON.stringify(body) : body });
  const text = await r.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
  if (r.status === 401) { HASH ? askPassword() : signIn(); throw new Refused(401, 'Please sign in again'); }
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
  if (HASH && dir === '/' && d.name && d.name !== '/') LINK.folder = d.name;
  const l = [...(d.folders || []).map(r => make(dir, r, true)), ...(d.files || []).map(r => make(dir, r))];
  cache.set(dir, l); tree.set(dir, seen(l).filter(f => f.kind === 'folder').map(f => f.name)); return l;
}
const by = id => names.get(id), seen = l => me.showHidden ? l.filter(f => f.name !== '.files') : l.filter(f => !f.name.startsWith('.'));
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
async function readColors() { if (HASH) return; try { const o = JSON.parse((await api('GET', 'resources', { path: colorFile(), source: SRC, content: 'true' })).content); colors = Object.fromEntries(Object.entries(o).filter(([, c]) => Object.hasOwn(COLORS, c))); } catch (e) { if (e.status !== 404 && !(e instanceof SyntaxError)) throw e; } }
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
async function readStars() { if (HASH) return; try { const d = await api('GET', 'resources', { path: starFile(), source: SRC, content: 'true' }); const l = JSON.parse(d.content); stars = new Set(l.filter(x => typeof x === 'string')); } catch (e) { if (e.status !== 404 && e.status !== 500 && !(e instanceof SyntaxError)) throw e; } }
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
const rootName = () => HASH ? LINK.title || LINK.folder || 'Shared folder' : 'My files';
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
function setPref(k, v) { prefs[k] = v; try { localStorage.setItem('files-prefs', JSON.stringify(prefs)); } catch { /* private window */ } if (k === 'theme') look(); }
// Kept in the account: the engine itself leaves the hidden files out of its answers.
async function showHidden(on) { await api('PATCH', 'users', { username: me.username }, { which: ['showHidden'], data: { showHidden: on } }); me.showHidden = on; cache.clear(); tree.clear(); await list('/').catch(() => {}); }

/* ---- name, icon, color of the site ---- */
const logo = () => cfg.site?.customIcon ? `<img src="${BASE}public/static/icons/pwa-icon-192.png?v=${cfg.site.v}" alt="">` : '<svg viewBox="0 0 34 34"><rect x="3" y="9" width="28" height="20" rx="5" fill="var(--logo1,#0b5fc4)"/><path d="M3 13V9a4 4 0 0 1 4-4h6l4 4h10a4 4 0 0 1 4 4z" fill="var(--logo2,#5aa7f5)"/><circle cx="25" cy="23" r="2" fill="#fff"/><path d="M9 23h9" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
const dark = matchMedia('(prefers-color-scheme:dark)'); dark.onchange = () => look();
function look() {   // the color of the window of the installed app follows the page
  window.filesLook(cfg.site || {}); document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor;
  const b = document.querySelector('.brand'); if (b) { b.querySelector('.logo').innerHTML = logo(); b.querySelector('span').textContent = LINK.title || cfg.name; $('q').placeholder = 'Search in ' + cfg.name; $('q').setAttribute('aria-label', $('q').placeholder); }
}
const isDark = () => getComputedStyle(document.body).colorScheme === 'dark' || (getComputedStyle(document.body).colorScheme !== 'light' && dark.matches);
// Installed app: the browser offers it once it finds the manifest; on Apple devices it is a command of Safari.
const installed = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone, apple = /iPad|iPhone|Macintosh/.test(navigator.userAgent) && !/Chrome|CriOS|Firefox|FxiOS|Edg/.test(navigator.userAgent);
async function install() {
  const e = window.filesInstall; if (e) { e.prompt(); if ((await e.userChoice).outcome === 'accepted') { window.filesInstall = 0; toast(`${cfg.name} is installed`); } return; }
  dialog(`<h3>Install ${h(cfg.name)}</h3><p>${location.protocol !== 'https:' && location.hostname !== 'localhost' ? 'An app can only be installed from an address that starts with https.' : /iPad|iPhone/.test(navigator.userAgent) ? 'In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.' : apple ? 'In Safari, open the <b>File</b> menu, then choose <b>Add to Dock</b>.' : 'In the menu of your browser, choose <b>Install</b> or <b>Add to Home screen</b>. If it is not there, the app may already be installed.'}</p><footer><button class="pill f">OK</button></footer>`, () => {});
}

/* ---- addresses: every view has its own, so Back, reload and bookmarks work ---- */
const enc = p => p.split('/').map(encodeURIComponent).join('/');
const link = () => HASH ? HOME + enc(S.dir) : BASE + (S.view === 'files' ? 'files/' + encodeURIComponent(SRC) + enc(S.dir) : S.view === 'search' ? 'search?q=' + encodeURIComponent(S.q) : S.view === 'settings' ? 'settings/' + S.sec : S.view);
function readAddress() {
  const p = location.pathname.slice(BASE.length).split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } }); S.dir = '/'; S.q = '';
  if (HASH) { S.view = 'files'; const r = p.slice(3).filter(Boolean); if (r.length) S.dir = '/' + r.join('/') + '/'; return; }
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
let sets; const lent = { showHidden, get LINK() { return LINK; }, share: f => share(f), open: f => open(f), many, ic, transferTrash: l => toTrash(l), find1: id => by(id), items: l => (l || []).map(r => { const p = '/' + r.path.replace(/^\//, ''); return make(up1(p), { ...r, name: base(p) }, false); }), $, h, I, kindOf, api, url, find: search, look: () => look(), logo, mod, goTo: (...a) => goTo(...a), show: id => show(id), installed, install, bits: COLORS, menu: (...a) => menu(...a), dialog: (...a) => dialog(...a), toast: (...a) => toast(...a), fail: e => fail(e), signIn: () => signIn(), size, day, base, up1, folder, list, tree, S, cfg, BASE, keep, setPref, get prefs() { return prefs; }, get me() { return me; }, get SRC() { return SRC; }, profile: {}, paintMe() { $('me').innerHTML = sets.face(me.username, this.profile); $('me').title = this.profile.name || me.username; } };
const needSets = async () => sets ||= await mod('settings');
async function settings(sec) {
  $('load').hidden = false; try { await needSets(); } catch (e) { fail(e); } $('load').hidden = true; if (!sets || S.view !== 'settings') return;
  if (!sets.allowed(sec, me)) { S.sec = sec = 'account'; history.replaceState(null, '', link()); } S.sec = sec; nav(); $('set').scrollTop = 0; return sets.open(sec, lent);
}
function goSettings(sec) { closeAll(); Object.assign(S, { view: 'settings', sec, q: '', items: [], err: '' }); S.sel.clear(); history.pushState(null, '', link()); return arrive(); }
function arrive() { const set = S.view === 'settings'; document.body.classList.toggle('setting', set); $('set').hidden = !set; if (set) { $('q').value = ''; $('clr').hidden = $('hits').hidden = true; $('nav').classList.remove('open'); $('load').hidden = true; document.querySelector('main').className = ''; return settings(S.sec); }
  $('q').value = S.q; $('clr').hidden = !S.q; $('hits').hidden = true; $('nav').classList.remove('open'); $('list').scrollTop = 0; draw(true); (HASH ? Promise.resolve() : some(new Set(['/', ...crumbs(S.dir).map(f => f.id)].filter(d => S.open.has(d) && !tree.has(d))), 4, d => list(d).catch(() => {}))).then(() => { nav(); info(); }); return load(); }
addEventListener('popstate', () => { closeAll(); S.items = []; S.sel.clear(); readAddress(); arrive(); });

/* ---- pictures ---- */
const pic = (f, s) => url('resources/preview', { path: f.id, source: SRC, size: s, key: f.mod, inline: 'true', viewToken: HASH ? f.view : '' }), raw = f => url(f.kind === 'video' || f.kind === 'audio' ? 'media/stream' : 'resources/view', { source: SRC, file: f.id, viewToken: f.view });
const face = f => ic(f).replace('class="ty"', 'class="big"'), thumb = f => f.prev && prefs.thumbs !== false ? `<img src="${h(pic(f, 'large'))}" alt="" loading="lazy" draggable="false" data-face="${h(f.id)}"${PAGE.has(f.kind) ? ' class="page"' : ''}>` : face(f);
document.addEventListener('error', e => { const i = e.target.dataset?.face; if (i !== undefined) { const t = document.createElement('template'); t.innerHTML = face(by(i) || { kind: 'other' }); e.target.replaceWith(t.content); } }, true);

/* ---- drawing ---- */
let disk = null;
function nav() {
  if (HASH) return;
  if (S.view === 'settings') { if (sets) $('nav').innerHTML = `<button class="nv" data-nav="files">${I('left')}<span>Back to files</span></button><hr>` + Object.entries(sets.PAGES).filter(([k]) => sets.allowed(k, me)).map(([k, [t, i, who]], n, a) => (who === 'admin' && a[n - 1]?.[1][2] !== 'admin' ? '<h4>Administration</h4>' : '') + `<button class="nv ${S.sec === k ? 'on' : ''}" data-set="${k}">${I(i)}<span>${t}</span></button>`).join(''); return; }
  const branch = (p, d) => (tree.get(p) || []).slice().sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(n => { const id = p + n + '/', o = S.open.has(id), sub = tree.has(id) ? tree.get(id).length : 1; return `<button class="nv ${S.view === 'files' && S.dir === id ? 'on' : ''}" data-dir="${h(id)}" draggable="true" style="padding-left:${28 + d * 16}px">${sub ? `<i class="tw ${o ? 'open' : ''}" data-tw="${h(id)}">${caret}</i>` : ''}${ic({ kind: 'folder', id })}<span>${h(n)}</span></button>${o ? branch(id, d + 1) : ''}`; }).join('');
  $('nav').innerHTML = (can.create ? `<button id="new">${I('plus')}New</button>` : '') + Object.entries(NAV).map(([k, [t, i]]) => (k === 'shared' ? '<hr>' : '') + `<button class="nv ${S.view === k && (k !== 'files' || S.dir === '/') ? 'on' : ''}" data-nav="${k}">${k === 'files' ? `<i class="tw ${S.open.has('/') ? 'open' : ''}" data-tw="/">${caret}</i>` : ''}${I(i)}<span>${t}</span></button>` + (k === 'files' && S.open.has('/') ? branch('/', 1) : '')).join('') +
    (disk ? `<hr><div class="disk"><b>${I('disk')}Storage</b><div class="bar"><i style="width:${Math.min(100, 100 * disk[0] / disk[1])}%"></i></div><p>${size(disk[0])} of ${size(disk[1])} used</p></div>` : '');
}
const star = f => f.star ? I('star', 'st') : '', moreB = f => `<button class="ib" data-more="${h(f.id)}" aria-label="More actions for ${h(f.name)}">${I('more')}</button>`, at = (f, c) => `class="it ${c}" data-id="${h(f.id)}" draggable="${can.modify ? 'true' : 'false'}" tabindex="0" title="${h(f.name)}"`;
const quick = f => (can.share ? qb(f, 'share', 'share', 'Share') : '') + (can.download ? qb(f, 'download', 'dl', 'Download') : '') + (can.modify ? qb(f, 'rename', 'edit', 'Rename') + (HASH ? '' : qb(f, 'star', 'star', f.star ? 'Remove from Starred' : 'Add to Starred')) : ''), qb = (f, a, i, t) => `<button class="ib" data-quick="${a}" data-of="${h(f.id)}" title="${t}" aria-label="${t}: ${h(f.name)}">${I(i)}</button>`;
const where = f => S.view === 'files' ? size(f.size) + ' · ' + day(f.mod) : S.view === 'trash' ? 'Deleted ' + day(f.mod) : (base(f.parent) || 'My files') + ' · ' + day(f.mod);
function draw(waiting) {
  if (S.view === 'settings') return;
  const l = shown(), fo = l.filter(f => f.kind === 'folder'), fi = l.filter(f => f.kind !== 'folder'), home = S.view === 'home';
  $('crumbs').innerHTML = S.view === 'search' ? `<b>Results for “${h(S.q)}”</b>` : S.view !== 'files' ? `<b>${NAV[S.view][0]}</b>` : [{ id: '/', name: rootName() }, ...crumbs(S.dir)].map((f, i, a) => i < a.length - 1 ? `<button data-dir="${h(f.id)}">${h(f.name)}</button>${I('chev')}` : `<button class="now" id="here" aria-haspopup="menu"><span>${h(f.name)}</span>${I('down')}</button>`).join('');
  $('vl').className = S.mode === 'list' ? 'on' : ''; $('vg').className = S.mode === 'grid' ? 'on' : ''; $('ii').classList.toggle('on', S.info);
  const row = f => `<div ${at(f, 'row')}><div>${ic(f)}<span class="nm">${h(f.name)}</span>${star(f)}${f.shared ? I('people') : ''}</div><span class="dt">${day(f.mod)}</span><span class="sz">${size(f.size)}</span><span class="qa">${S.view === 'trash' ? '' : quick(f)}</span>${moreB(f)}</div>`;
  const hd = (k, t, c = '') => `<span class="${c}"><button data-sort="${k}">${t}${S.key === k ? I(S.asc ? 'up' : 'dn') : ''}</button></span>`, filt = S.type || S.since;
  const nothing = { files: 'This folder is empty', trash: 'Trash is empty', starred: 'No starred files', shared: 'Nothing is shared', recent: 'No recent files', home: 'No files yet', search: 'Nothing matches' }[S.view];
  $('list').innerHTML = waiting ? '' : S.err ? `<div class="empty"><div>${I('info')}<br><b>${h(S.err)}</b><p><button class="pill o" data-nav="files">Go to ${h(rootName())}</button></p></div></div>`
    : !l.length ? `<div class="empty"><div>${I(S.view === 'search' ? 'search' : S.view === 'files' ? 'upf' : NAV[S.view][1])}<br><b>${filt ? 'Nothing matches' : nothing}</b><p>${filt ? 'Remove the filters to see everything.' : S.view === 'search' ? 'Try another word.' : S.view === 'files' && can.create ? 'Drop files here, or use the New button.' : ''}</p></div></div>`
    : S.mode === 'list' ? `<div class="row hd">${hd('name', 'Name')}${hd('mod', S.view === 'trash' ? 'Deleted' : 'Modified', 'dt')}${hd('size', 'Size', 'sz')}<span class="qa"></span><span></span></div>` + [...fo, ...fi].map(row).join('')
    : (fo.length ? `<h2>${home ? 'Recent folders' : 'Folders'}</h2><div class="grid">${fo.map(f => `<div ${at(f, 'fo')}>${ic(f)}<span class="nm">${h(f.name)}</span>${star(f)}${moreB(f)}</div>`).join('')}</div>` : '') + (fi.length ? `<h2>${home ? 'Recent files' : 'Files'}</h2><div class="grid">${fi.map(f => `<div ${at(f, 'fi')}><div class="t">${ic(f)}<span class="nm">${h(f.name)}</span>${star(f)}${moreB(f)}</div><div class="th">${thumb(f)}</div><div class="ft">${h(where(f))}</div></div>`).join('')}</div>` : '');
  nav(); mark();
}
function mark() { document.querySelectorAll('.it').forEach(e => { const on = S.sel.has(e.dataset.id); e.classList.toggle('sel', on); e.setAttribute('aria-selected', on); }); bar(); info(); }
function bar() {
  const n = S.sel.size, b = $('bar'), t = (a, i, l, ok = true) => ok ? `<button class="ib" data-act="${a}" title="${l}" aria-label="${l}">${I(i)}</button>` : ''; b.className = n ? 'act' : '';
  b.innerHTML = n ? t('none', 'x', 'Clear selection') + `<b>${n} selected</b>` + (S.view === 'trash' ? t('restore', 'undo', 'Restore', can.modify) + t('erase', 'trash', 'Delete forever', can.delete) : t('share', 'share', 'Share', n === 1 && can.share) + t('download', 'dl', 'Download', can.download) + t('move', 'move', 'Move', can.modify) + t('trash', 'trash', HASH ? 'Delete' : 'Move to trash', HASH ? can.delete : can.modify) + t('star', 'star', 'Star', can.modify && !HASH))
    : `<button class="chip ${S.type ? 'on' : ''}" data-chip="type">${S.type ? T[S.type][0] : 'Type'}${I('down')}</button><button class="chip ${S.since ? 'on' : ''}" data-chip="since">${S.since ? { 1: 'Last 24 hours', 7: 'Last 7 days', 30: 'Last 30 days' }[S.since] : 'Modified'}${I('down')}</button>` + (S.mode === 'grid' && !['recent', 'home'].includes(S.view) ? `<button class="chip" data-chip="sort">${{ name: 'Name', mod: 'Modified', size: 'Size' }[S.key]}${I(S.asc ? 'up' : 'dn')}</button>` : '') + (S.view === 'trash' && S.items.length && can.delete ? `<span class="sp"></span><button class="pill" data-act="empty">Empty trash</button>` : '');
}
function info() {
  const e = $('info'); e.hidden = !S.info; if (!S.info) return; const s = picked(), f = s.length === 1 ? s[0] : !s.length && S.view === 'files' && S.dir !== '/' ? by(S.dir) : 0, x = `<button class="ib" data-act="info" aria-label="Close details">${I('x')}</button>`, top = e.scrollTop;
  e.innerHTML = s.length > 1 ? `<div class="t"><span>${s.length} items</span>${x}</div><dl><dt>Total size</dt><dd>${size(s.reduce((a, b) => a + b.size, 0))}</dd></dl>` : !f ? `<div class="t"><span>${S.view === 'search' ? 'Search' : S.view === 'files' ? h(rootName()) : NAV[S.view][0]}</span>${x}</div><div class="empty" style="padding:60px 0"><div>${I('eye')}<p>Select a file to see its details.</p></div></div>` :
    `<div class="t">${ic(f)}<span>${h(f.name)}</span>${x}</div>${f.kind === 'folder' ? '' : `<div class="th">${thumb(f)}</div>`}${S.view === 'trash' || HASH ? '' : `<h3>Who has access</h3><p style="color:var(--dim);margin:6px 0 10px">${f.shared ? 'Anyone with the link can view' : 'Only people with an account'}</p>${can.share ? `<button class="pill o" data-act="share">${I('share')}Share</button>` : ''}`}<h3>Details</h3><dl><dt>Type</dt><dd>${T[f.kind][0]}${extOf(f.name) && f.kind !== 'folder' ? ' (' + h(extOf(f.name)) + ')' : ''}</dd><dt>Size</dt><dd>${size(f.size)}</dd><dt>${S.view === 'trash' ? 'Original location' : 'Location'}</dt><dd>${h(rootName())}${h((f.from || f.parent).replace(/\/$/, '').replace(/\//g, ' / '))}</dd><dt>${S.view === 'trash' ? 'Deleted' : 'Modified'}</dt><dd>${day(f.mod, 1)}</dd></dl>`; e.scrollTop = top;
}

/* ---- messages and dialogs ---- */
let tm; function toast(t, undo) { clearTimeout(tm); const e = $('toast'); e.hidden = false; e.innerHTML = `<span>${h(t)}</span>` + (undo ? '<button>Undo</button>' : '<span></span>'); if (undo) e.querySelector('button').onclick = async () => { e.hidden = true; await job(undo); }; tm = setTimeout(() => e.hidden = true, 7000); }
const fail = e => { if (e.status !== 401) toast(e.message === 'Failed to fetch' ? 'The server does not answer' : e.message || 'Something went wrong'); };
let busy = 0; async function job(fn) { busy++; $('load').hidden = false; try { await fn(); } catch (e) { fail(e); } busy--; tree.clear(); await Promise.all((HASH ? [] : [...S.open]).map(d => d === S.dir && S.view === 'files' ? 0 : list(d).catch(() => S.open.delete(d)))); await load(); }
function dialog(html, ok) { const d = $('dlg'); d.innerHTML = `<form method="dialog">${html}</form>`; d.showModal(); d.querySelector('form').onsubmit = e => { e.preventDefault(); if (ok(d) !== false) d.close(); }; const x = d.querySelector('[data-x]'); if (x) x.onclick = () => d.close(); const t = d.querySelector('input[type=text]:not([readonly])'); if (t) { t.focus(); const k = t.value.lastIndexOf('.'); t.setSelectionRange(0, k > 0 ? k : t.value.length); } return d; }
const foot = t => `<footer><button type="button" class="pill" data-x>Cancel</button><button class="pill f">${t}</button></footer>`;
const badName = n => !n || n === '.' || n === '..' || /[/\\\0]/.test(n) ? 'Use another name, without / or \\' : n.startsWith('.') ? 'A name that starts with a dot would be hidden' : new TextEncoder().encode(n).length > 250 ? 'This name is too long' : '';
const ask = (t, v, b, ok) => dialog(`<h3>${t}</h3><input type="text" id="nm" value="${h(v)}" aria-label="Name" autocomplete="off"><p id="ne" style="color:#d8402f"></p>${foot(b)}`, d => { const n = d.querySelector('input').value.trim(), w = badName(n); if (w) { d.querySelector('#ne').textContent = w; return false; } ok(n); });
const closeAll = () => { close(); if ($('dlg').open) $('dlg').close(); if (!$('view').hidden) shut(); };

/* ---- actions ---- */
const canGo = (l, d) => l.length && !l.some(f => f.kind === 'folder' && d.startsWith(f.id)) && l.some(f => f.parent !== d);
const move = (l, d) => { l = l.filter(f => f.parent !== d); if (!canGo(l, d)) return; return job(async () => { const p = await transfer('move', l, f => [d, f.name]); S.sel.clear(); if (p.length) toast(`${p.length === 1 ? base(p[0][1]) : many(p.length)} moved to ${base(d) || 'My files'}`, () => putBack(p)); }); };
const OFFICE = ['doc', 'sheet', 'slide'], office = f => cfg.onlyOfficeUrl && OFFICE.includes(f.kind);
const edit = f => window.open(HASH ? HOME + enc(f.id) + '?edit' : BASE + 'edit' + enc(f.id), '_blank');
function open(f) { if (S.view === 'trash') return toast('Restore this item to open it'); if (f.kind === 'folder') return goTo('files', f.id); office(f) ? edit(f) : view(f); }
const ONE = () => !!LINK.singleFileShare;   // the link opens a single file: there is nothing behind it
let cur, roll = []; function view(f) {
  if ($('view').hidden) roll = shown().filter(x => x.kind !== 'folder'); if (!roll.includes(f)) roll = [f]; cur = f; const i = roll.indexOf(f), b = (a, n, l) => `<button class="ib" data-v="${a}" aria-label="${l}" title="${l}">${I(n)}</button>`, e = extOf(f.name);
  const none = `<div class="none">${face(f)}<p>No preview for this file</p></div>`, big = f.prev ? `<img src="${h(pic(f, 'large'))}" alt="${h(f.name)}" data-face="${h(f.id)}">` : none;
  const body = f.kind === 'img' ? (f.view && /^(jpe?g|png|gif|webp|svg|avif|bmp)$/.test(e) ? `<img src="${h(raw(f))}" alt="${h(f.name)}" data-face="${h(f.id)}">` : big) : f.kind === 'video' && f.view ? `<video src="${h(raw(f))}" controls ${prefs.autoplay === false ? '' : 'autoplay'} playsinline></video>` : f.kind === 'audio' && f.view ? `<audio src="${h(raw(f))}" controls ${prefs.autoplay === false ? '' : 'autoplay'}></audio>` : f.kind === 'pdf' && f.view ? `<iframe src="${h(raw(f))}" title="${h(f.name)}"></iframe>` : f.kind === 'text' ? '<pre>Loading…</pre>' : big;
  $('view').hidden = false; $('view').innerHTML = `<div class="top">${ONE() ? '' : b('close', 'x', 'Close')}${ic(f)}<b>${h(f.name)}</b><span class="sp"></span>${office(f) ? `<button class="pill" data-v="office">Open in OnlyOffice</button>` : f.kind === 'text' && can.modify ? `<button class="pill" data-v="editor" disabled>Edit</button>` : ''}${can.download ? b('download', 'dl', 'Download') : ''}${can.share ? b('share', 'share', 'Share') : ''}</div><div id="stage"><button class="ib" data-v="prev" aria-label="Previous" ${i ? '' : 'style="visibility:hidden"'}>${I('left')}</button><figure>${body}</figure><button class="ib" data-v="next" aria-label="Next" ${i < roll.length - 1 ? '' : 'style="visibility:hidden"'}>${I('chev')}</button></div>`; $('view').querySelector('[data-v=close]')?.focus();
  if (f.kind === 'video') subtitles(f); if (f.kind === 'text') { const p = $('stage').querySelector('pre'); f.size > 3e6 ? p.textContent = 'This file is too large to show here. Download it to read it.' : api('GET', 'resources', { path: f.id, source: SRC, content: 'true' }).then(d => { if (cur !== f) return; p.textContent = d.content || (f.size ? 'This file cannot be shown as text.' : ''); const b = $('view').querySelector('[data-v=editor]'); if (b && (d.content || !f.size)) { b.disabled = false; f.text = d.content || ''; f.read = Date.parse(d.modified) || 0; } }).catch(x => p.textContent = x.message); }
}
async function subtitles(f) {   // the ones inside the film, and the .srt or .vtt files beside it
  try {
    const d = await api('GET', 'resources', { path: f.id, source: SRC, metadata: 'true' }), v = $('stage')?.querySelector('video'); if (!v || cur !== f) return;
    for (const t of d.subtitles || []) { const r = await fetch(url('media/subtitles', { path: f.id, source: SRC, name: t.name, embedded: t.embedded ? 'true' : '' }), { credentials: 'same-origin' }); if (!r.ok) continue; let x = await r.text(); if (!x.startsWith('WEBVTT')) x = 'WEBVTT\n\n' + x.replace(/\r/g, '').replace(/(\d\d:\d\d),(\d{3})/g, '$1.$2'); const e = document.createElement('track'); e.kind = 'subtitles'; e.label = t.title || t.name || t.language; e.srclang = t.language || 'en'; e.src = URL.createObjectURL(new Blob([x], { type: 'text/vtt' })); v.append(e); }
  } catch { /* the film plays without them */ }
}
/* text editor: in the viewer itself */
let draft = null;
function write() {
  const f = cur, t = document.createElement('textarea'); t.id = 'text'; t.value = f.text; t.spellcheck = false; t.setAttribute('aria-label', f.name); $('stage').innerHTML = ''; $('stage').append(t); draft = { f, t, was: f.text }; t.focus(); t.setSelectionRange(0, 0); t.scrollTop = 0;
  const b = $('view').querySelector('[data-v=editor]'); b.outerHTML = `<span id="saved" role="status"></span><button class="pill" data-v="save" disabled>Save</button>`; t.oninput = () => { $('view').querySelector('[data-v=save]').disabled = t.value === draft.was; $('saved').textContent = ''; };
  t.onkeydown = e => { if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); save(); } if (e.key === 'Escape') { e.stopPropagation(); leave(shut); } if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); document.execCommand('insertText', false, '\t'); } };
}
async function save(force) {
  const { f, t } = draft, text = t.value; if (text === draft.was) return true; $('saved').textContent = 'Saving…';
  try {
    if (!force) { const d = await api('GET', 'resources', { path: f.id, source: SRC }); if (f.read && Date.parse(d.modified) !== f.read) { $('saved').textContent = ''; dialog(`<h3>This file has changed</h3><p>Someone else saved it while you were writing. Replace their version with yours?</p>${foot('Replace')}`, () => { save(true); }); return false; } }
    await api('PUT', 'resources', { path: f.id, source: SRC }, text); const d = await api('GET', 'resources', { path: f.id, source: SRC }); f.read = Date.parse(d.modified) || 0; f.text = draft.was = text; $('saved').textContent = 'Saved'; $('view').querySelector('[data-v=save]').disabled = t.value === text; load(true); return true;
  } catch (e) { $('saved').textContent = ''; fail(e); return false; }
}
// Unsaved words are never lost without a question.
function leave(then) { if (!draft || draft.t.value === draft.was) { draft = null; return then(); } const d = dialog(`<h3>Save your changes?</h3><p>${h(draft.f.name)} is not saved.</p><footer><button type="button" class="pill" data-x>Keep writing</button><button type="button" class="pill" id="no">Don't save</button><button class="pill f">Save</button></footer>`, () => { save().then(ok => { if (ok) { draft = null; then(); } }); }); d.querySelector('#no').onclick = () => { d.close(); draft = null; then(); }; }
const shut = () => { draft = null; $('view').hidden = true; $('view').innerHTML = ''; cur = 0; };
const here = () => S.view === 'files' ? S.dir : '/';
let held = null; const hold = (l, cut) => { held = { l, cut }; document.querySelectorAll('.it').forEach(e => e.classList.toggle('cut', !!cut && l.some(f => f.id === e.dataset.id))); navigator.clipboard?.writeText(l.map(f => f.name).join('\n')).catch(() => {}); toast(`${l.length === 1 ? l[0].name : many(l.length)} ${cut ? 'cut' : 'copied'}. Open a folder, then paste.`); };
const put = () => { const { l, cut } = held || { l: [] }, d = here(); if (!l.length || S.view !== 'files') return; if (l.some(f => f.kind === 'folder' && d.startsWith(f.id))) return toast('A folder cannot go inside itself'); if (cut) { held = null; return move(l, d); } return job(async () => { const p = await transfer('copy', l, f => [d, f.name]); if (p.length) toast(`${p.length === 1 ? base(p[0][1]) : many(p.length)} copied here`); }); };
const show = id => { S.sel = new Set([id]); S.anchor = id; mark(); [...document.querySelectorAll('.it')].find(e => e.dataset.id === id)?.scrollIntoView({ block: 'nearest' }); };
const newFolder = n => job(async () => { const d = here(), k = freeName(n, await taken(d), 1); await folder(d + k + '/'); if (S.view !== 'files') await goTo('files', d); S.fresh = d + k + '/'; }).then(() => { show(S.fresh); });
const newDoc = (ext, t) => ask(t, `Untitled.${ext}`, 'Create', n => { const tab = window.open('about:blank', '_blank'); if (extOf(n) !== ext) n += '.' + ext; job(async () => {
  try { const d = here(), k = freeName(n, await taken(d)), b = await fetch(new URL('blank.' + ext, import.meta.url)); if (!b.ok) throw new Error('The blank document is missing'); await fetch(url('resources', { path: d + k, source: SRC }), { method: 'POST', credentials: 'same-origin', body: await b.blob() }).then(x => { if (!x.ok) throw new Refused(x.status, 'This document could not be created'); });
    S.fresh = d + k; if (S.view !== 'files') await goTo('files', d); if (tab) tab.location = (HASH ? HOME : BASE + 'edit') + enc(S.fresh) + (HASH ? '?edit' : ''); } catch (e) { tab?.close(); throw e; } }).then(() => show(S.fresh)); });
function download(l) { const a = document.createElement('a'); a.href = url('resources/download', { source: SRC, file: l.map(f => f.id.replace(/\/$/, '')), algo: l.length > 1 || l[0].kind === 'folder' ? 'zip' : '' }); a.download = ''; document.body.append(a); a.click(); a.remove(); toast(l.length > 1 || l[0].kind === 'folder' ? 'Preparing a zip file: the download starts by itself' : `Downloading ${l[0].name}`); }
const trash = l => HASH ? can.delete && erase(l) : can.modify && job(async () => { const p = await toTrash(l); S.sel.clear(); if (p.length) toast(`${l.length === 1 ? l[0].name : many(l.length)} moved to trash`, () => putBack(p)); });
function erase(s) {
  const what = s.length === 1 ? s[0].name : many(s.length); dialog(`<h3>Delete forever?</h3><p>${h(what)} will be deleted from the server. You can't undo this.</p>${foot('Delete forever')}`, () => { job(async () => { const r = await api('DELETE', 'resources/bulk', {}, s.map(x => ({ source: SRC, path: x.id }))); S.sel.clear(); toast(r.failed?.length ? `${many(r.failed.length)} could not be deleted` : `${what} deleted`); }); });
}
// Archives are made and opened by the server itself: nothing goes through this device.
const compress = l => ask('Compress', (l.length === 1 ? l[0].name.replace(l[0].kind === 'folder' ? /$^/ : /\.[^.]+$/, '') : 'Archive') + '.zip', 'Compress', n => { if (extOf(n) !== 'zip') n += '.zip'; job(async () => { const d = l[0].parent, k = freeName(n, await taken(d)); await api('POST', 'resources/archive', {}, { fromSource: SRC, paths: l.map(f => f.id.replace(/\/$/, '')), destination: d + k, format: 'zip' }); toast(`${k} is ready`); }); });
const extract = f => job(async () => { const k = freeName(f.name.replace(/(\.tar)?\.[^.]+$/, ''), await taken(f.parent), 1), to = f.parent + k; await folder(to + '/'); await api('POST', 'resources/unarchive', {}, { fromSource: SRC, path: f.id, destination: to }); toast(`Extracted to ${k}`); });
const opens = f => /\.(zip|tar\.gz|tgz)$/i.test(f.name);
function palette(l) {
  const c = l.every(f => colors[f.id] === colors[l[0].id]) ? colors[l[0].id] || '' : null, one = (k, t, v) => `<button type="button" class="sw" data-c="${k}" aria-label="${t}" title="${t}" aria-pressed="${c === k}" style="--c:${v}">${c === k ? I('check') : ''}</button>`;
  const d = dialog(`<h3>Folder color</h3><div class="sws">${one('', 'Default', 'light-dark(#5f6b7a,#b4bcc7)')}${Object.entries(COLORS).map(([k, [t, v]]) => one(k, t, v)).join('')}</div><footer><button class="pill">Cancel</button></footer>`, () => {});
  d.querySelector('.sws').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; d.close(); const ids = l.map(f => f.id); job(() => changeColors(o => [...o.filter(([p]) => !ids.includes(p)), ...(b.dataset.c ? ids.map(i => [i, b.dataset.c]) : [])])).then(() => draw()); };
}
function act(a) {
  const s = cur ? [cur] : picked(), f = s[0], one = s.length === 1, what = one ? f.name : many(s.length); if (!f && !['none', 'info', 'empty'].includes(a) && !(a === 'share' && S.view === 'files')) return;
  if (S.view === 'settings') return;
  ({ none() { S.sel.clear(); mark(); }, info() { S.info = !S.info; keep(); draw(); }, open() { open(f); }, download() { download(s); },
    star() { const v = s.some(x => !x.star), ids = s.map(x => x.id); job(async () => { await changeStars(l => v ? [...l, ...ids] : l.filter(x => !ids.includes(x))); toast(v ? `${what} added to Starred` : `${what} removed from Starred`); }); },
    trash() { trash(s); }, cut() { hold(s, 1); }, copyto() { hold(s, 0); }, color() { palette(s); },
    restore() { job(async () => { for (const d of new Set(s.map(x => x.from || '/'))) for (const c of crumbs(d)) await folder(c.id); const p = await transfer('move', s, x => [x.from || '/', x.name]); S.sel.clear(); toast(p.length === 1 ? `${base(p[0][1])} restored to ${base(up1(p[0][1].replace(/\/$/, ''))) || 'My files'}` : `${many(p.length)} restored`); }); },
    erase() { erase(s); }, zip() { compress(s); }, unzip() { extract(f); },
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
// Sharing: one link per item. What people can do with it is one choice, not a page of switches.
const ROLES = f => [['view', 'View and download'], ['look', 'View only, without downloading'], ...(f.kind === 'folder' ? [['add', 'View and add files'], ['edit', 'Edit: add, change and delete'], ['drop', 'Send files, without seeing the folder']] : [['edit', 'View and edit']])];
const RIGHTS = r => ({ shareType: r === 'drop' ? 'upload' : 'normal', disableDownload: r === 'look' || r === 'drop', allowCreate: ['add', 'edit', 'drop'].includes(r), allowModify: r === 'edit', allowDelete: r === 'edit', allowReplacements: r === 'edit' });
const roleOf = s => s.shareType === 'upload' ? 'drop' : s.allowModify ? 'edit' : s.allowCreate ? 'add' : s.disableDownload ? 'look' : 'view';
async function share(f) {
  if (!f) return; const path = f.id.replace(/\/$/, ''); let l = [], def = {};
  try { const r = await api('GET', 'share', { path, source: SRC }); l = Array.isArray(r) ? r : []; if (!l.length) def = (await api('GET', 'settings/share-defaults')).values || {}; } catch (e) { if (e.status !== 404) return fail(e); }
  const s = l[0], o = s || def, role = roleOf(o), opt = (v, t, on) => `<option value="${v}" ${on ? 'selected' : ''}>${t}</option>`;
  const d = dialog(`<h3>Share ${h(f.name)}</h3>` + (s ? `<div class="url"><input type="text" readonly value="${h(s.shareURL)}" aria-label="Link"><button type="button" class="pill f" id="cl">Copy link</button></div>` : '') +
    `<label><span>Anyone with the link can</span><select name="role">${ROLES(f).map(([k, t]) => opt(k, t, k === role)).join('')}</select></label><label><span>The link works</span><select name="exp">${s?.expire ? opt('keep', 'until ' + day(s.expire * 1000, 1), 1) : ''}${opt(0, 'without an end date', !s?.expire)}${opt(1, 'for 1 day')}${opt(7, 'for 7 days')}${opt(30, 'for 30 days')}${opt(365, 'for 1 year')}</select></label>
    <details ${o.hasPassword || o.downloadsLimit || o.title || o.disableAnonymous ? 'open' : ''}><summary>More options</summary><label><span>Password${s?.hasPassword ? ' (set: leave empty to keep it)' : ' (optional)'}</span><input type="password" name="pass" autocomplete="new-password"></label>${s?.hasPassword ? '<label class="ck"><input type="checkbox" name="nopass"><span>Remove the password</span></label>' : ''}<label><span>Stop after this many downloads (0 = no limit)</span><input type="text" name="max" inputmode="numeric" value="${o.downloadsLimit || 0}"></label><label><span>Title shown to visitors</span><input type="text" name="title" maxlength="80" value="${h(o.title || '')}"></label><label class="ck"><input type="checkbox" name="known" ${o.disableAnonymous ? 'checked' : ''}><span>Only people who have an account here</span></label></details><p class="err" role="alert"></p>
    <footer>${s ? '<button type="button" class="pill" id="un" style="margin-right:auto">Stop sharing</button>' : ''}<button type="button" class="pill" data-x>${s ? 'Done' : 'Cancel'}</button><button class="pill f">${s ? 'Save' : 'Create link'}</button></footer>`, x => {
    const v = x.querySelector('form').elements, max = parseInt(v.max.value, 10) || 0, body = { ...RIGHTS(v.role.value), downloadsLimit: max, title: v.title.value.trim(), disableAnonymous: v.known.checked, enableOnlyOffice: !!cfg.onlyOfficeUrl, ...(v.exp.value === 'keep' ? {} : { expires: v.exp.value, unit: 'days' }), ...(v.pass.value ? { password: v.pass.value } : v.nopass?.checked ? { password: '' } : {}) };
    api('POST', 'share', {}, s ? { hash: s.hash, ...body } : { source: SRC, path, ...body }).then(() => { f.shared = true; draw(); x.close(); if (s) toast('Link updated'); else share(f); if (S.view === 'settings') lent.again?.(); }, e => { x.querySelector('.err').textContent = e.message; }); return false; });
  d.querySelector('select')?.focus(); if (!s) return;
  d.querySelector('#cl').onclick = async v => { const i = d.querySelector('input'); i.select(); try { await navigator.clipboard.writeText(i.value); v.target.textContent = 'Copied'; } catch { v.target.textContent = document.execCommand('copy') ? 'Copied' : 'Press Ctrl C'; } };
  d.querySelector('#un').onclick = async () => { try { for (const x of l) await api('DELETE', 'share', { hash: x.hash }); f.shared = false; d.close(); toast(`${f.name} is no longer shared`); if (S.view === 'settings') lent.again?.(); else load(); } catch (e) { fail(e); } };
}

/* ---- menus ---- */
function menu(x, y, items) {
  close(); items = items.filter((x, i, a) => x || (i && i < a.length - 1 && a[i - 1])); if (!items.length) return; const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu'); m.innerHTML = items.map((i, n) => i ? `<button role="menuitem" data-n="${n}">${i[0] ? I(i[0]) : '<svg class="i"></svg>'}${h(i[1])}${i[3] ? `<kbd>${i[3]}</kbd>` : ''}</button>` : '<hr>').join(''); ($('dlg').open ? $('dlg') : document.body).append(m);
  m.style.left = Math.max(8, Math.min(x, innerWidth - m.offsetWidth - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - m.offsetHeight - 8)) + 'px';
  m.onclick = e => { const b = e.target.closest('button'); if (b) { close(); items[b.dataset.n][2](); } }; m.onkeydown = e => { const b = [...m.querySelectorAll('button')], i = b.indexOf(document.activeElement); if (e.key === 'ArrowDown') b[(i + 1) % b.length].focus(); if (e.key === 'ArrowUp') b[(i - 1 + b.length) % b.length].focus(); if (e.key.startsWith('Arrow')) e.preventDefault(); }; m.querySelector('button').focus();
}
const close = () => document.querySelectorAll('.menu').forEach(m => m.remove());
const A = (i, t, a, k) => [i, t, () => act(a), k];
const KEY = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl+';
const itemMenu = (x, y) => { const s = picked(), one = s.length === 1; menu(x, y, (S.view === 'trash' ? [can.modify && A('undo', 'Restore', 'restore'), can.delete && A('trash', 'Delete forever', 'erase')] : [one && A('open', 'Open', 'open', 'Enter'), can.download && A('dl', 'Download', 'download'), one && can.modify && A('edit', 'Rename', 'rename', 'F2'), can.modify && A('cut', 'Cut', 'cut', KEY + 'X'), can.create && A('copy', 'Copy', 'copyto', KEY + 'C'), can.create && can.modify && A('copy', 'Make a copy here', 'copy'), !HASH && can.create && one && opens(s[0]) && A('zip', 'Extract', 'unzip'), !HASH && can.create && A('zip', 'Compress to zip', 'zip'), 0, one && can.share && A('share', 'Share', 'share'), can.modify && A('move', 'Move to…', 'move'), one && S.view !== 'files' && A('drive', 'Show in its folder', 'find'), can.modify && !HASH && A('star', s.every(f => f.star) ? 'Remove from Starred' : 'Add to Starred', 'star'), can.modify && !HASH && s.every(f => f.kind === 'folder') && A('color', 'Folder color…', 'color'), 0, one && !S.info && A('info', 'Details', 'info'), HASH ? can.delete && A('trash', 'Delete', 'trash', 'Delete') : can.modify && A('trash', 'Move to trash', 'trash', 'Delete')]).filter(i => i !== false && i !== undefined)); };
const newItems = () => [['drive', 'New folder', () => ask('New folder', 'Untitled folder', 'Create', newFolder)], 0, ['upf', 'Upload files', () => $('pick').click()], ['drive', 'Upload a folder', () => $('pickdir').click()], ...(cfg.onlyOfficeUrl ? [0, ['edit', 'New document', () => newDoc('docx', 'New document')], ['list', 'New spreadsheet', () => newDoc('xlsx', 'New spreadsheet')], ['open', 'New presentation', () => newDoc('pptx', 'New presentation')]] : []), 0, ['edit', 'New text file', newText]];
const newText = () => ask('New text file', 'Untitled.txt', 'Create', n => { if (!n.includes('.')) n += '.txt'; job(async () => { const d = here(), k = freeName(n, await taken(d)); await api('POST', 'resources', { path: d + k, source: SRC }, ''); S.fresh = d + k; if (S.view !== 'files') await goTo('files', d); }).then(() => { show(S.fresh); const f = by(S.fresh); if (f) { view(f); setTimeout(() => $('view').querySelector('[data-v=editor]:not(:disabled)')?.click(), 400); } }); });
const newMenu = (x, y) => can.create && menu(x, y, newItems());
// The menu of the open folder: in the path at the top, and with a right-click in an empty place.
const hereMenu = (x, y, all) => { const f = by(S.dir), up = S.dir === '/'; menu(x, y, [...(can.create ? (all ? newItems().slice(0, 4) : newItems()) : []), 0, can.create && held && ['paste', 'Paste', put, KEY + 'V'], 0, can.download && S.items.length && ['dl', 'Download everything', () => download([f || { id: '/', kind: 'folder', name: rootName() }])], !up && f && can.share && ['share', 'Share', () => share(f)], !up && f && !HASH && can.modify && ['color', 'Folder color…', () => palette([f])], 0, S.items.length && ['all', 'Select all', () => { S.sel = new Set(shown().map(x => x.id)); mark(); }, KEY + 'A'], ['info', S.info ? 'Hide details' : 'Details', () => act('info')]].filter(i => i === 0 || i)); };
const meMenu = (x, y) => { const t = prefs.theme || cfg.site?.theme || ''; menu(x, y, [['user', 'Account', () => goSettings('account')], ['gear', 'Settings', () => goSettings(me.permissions?.admin ? 'site' : 'preferences')], 0, [isDark() ? 'sun' : 'moon', isDark() ? 'Light appearance' : 'Dark appearance', () => setPref('theme', isDark() ? 'light' : 'dark')], t && prefs.theme && ['app', 'Appearance of this device', () => setPref('theme', '')], !installed() && !cfg.disablePWAInstall && ['app', 'Install the app', install], 0, ['out', 'Sign out', async () => { try { await api('POST', 'auth/logout'); } catch { /* already signed out */ } location.href = BASE + 'login?stay'; }]].filter(i => i === 0 || i)); };
// Text fields: cut, copy, paste, in the same menu as everything else.
function textMenu(e, t) {
  const box = /INPUT|TEXTAREA/.test(t?.tagName), some = box ? (t.selectionStart !== t.selectionEnd || t.type === 'password') : String(getSelection()), lock = !box || t.readOnly || t.disabled, a = box && t.type !== 'password' ? t.selectionStart : null, z = a === null ? null : t.selectionEnd, back = () => { if (box) { t.focus(); if (a !== null) t.setSelectionRange(a, z); } }, text = () => box ? t.value.slice(a, z) : some;
  const copy = async () => { const x = text(); back(); try { await navigator.clipboard.writeText(x); } catch { document.execCommand('copy'); } };
  menu(e.clientX, e.clientY, [some && !lock && t.type !== 'password' && ['cut', 'Cut', async () => { await copy(); document.execCommand('delete'); }, KEY + 'X'], some && t?.type !== 'password' && ['copy', 'Copy', copy, KEY + 'C'], !lock && ['paste', 'Paste', async () => { back(); try { const x = await navigator.clipboard.readText(); back(); document.execCommand('insertText', false, x); } catch { toast(`To paste here, press ${KEY}V`); } }, KEY + 'V'], box && t.value && ['all', 'Select all', () => { t.focus(); t.select(); }, KEY + 'A']].filter(Boolean));
}

/* ---- uploads: a few at a time, in pieces, so that a large file survives a slow line ---- */
const MB = 1024 * 1024, atOnce = () => Math.min(8, Math.max(1, +prefs.parallel || 2)), piece = () => Math.min(500, Math.max(1, +prefs.piece || 10)) * MB, DROP = () => LINK.shareType === 'upload'; let ups = [], running = 0, small = false, pace = [];
async function upload(l, dir) {   // l: [{ file, rel }], rel is the path inside the dropped folder
  if (!l.length || !can.create) return; let mode = '';
  try {
    const have = DROP() ? [] : await list(dir), tops = new Map(have.map(f => [f.name, f.kind === 'folder'])), clash = l.filter(x => !x.rel.includes('/') && tops.has(x.rel) && !tops.get(x.rel));
    if (clash.length) { mode = await new Promise(done => { const d = dialog(`<h3>${clash.length === 1 ? h(clash[0].rel) + ' already exists' : many(clash.length) + ' already exist'}</h3><p>Keep both, or replace what is in this folder?</p><footer><button type="button" class="pill" data-x>Cancel</button><button type="button" class="pill" id="rep">Replace</button><button class="pill f">Keep both</button></footer>`, () => done('both')); d.querySelector('#rep').onclick = () => { done('replace'); d.close(); }; d.addEventListener('close', () => done('stop'), { once: true }); }); if (mode === 'stop') return; if (mode === 'replace' && !can.modify) return toast('You are not allowed to replace files here'); }
    const t = new Set(tops.keys()), dirs = new Map();
    for (const x of l) if (x.rel.includes('/')) { const r = x.rel.split('/')[0]; if (!dirs.has(r)) { const n = freeName(r, t, 1); t.add(n); dirs.set(r, n); } x.rel = dirs.get(r) + x.rel.slice(r.length); } else if (!(mode === 'replace' && clash.includes(x))) { x.rel = freeName(x.rel, t); t.add(x.rel); }
    const made = new Set(); if (l.length > 1) { up(); $('load').hidden = false; } for (const x of l) { const p = x.rel.split('/').slice(0, -1); for (let i = 1; i <= p.length; i++) { const k = dir + p.slice(0, i).join('/') + '/'; if (!made.has(k)) { made.add(k); await folder(k); } } }
    if (!ups.some(u => u.state === 'wait' || u.state === 'go')) { ups = ups.filter(u => u.state === 'bad'); pace = []; } small = false;
    for (const x of l) if (x.file) ups.push({ n: base(x.rel), path: dir + x.rel, top: x.rel.includes('/') ? dir + x.rel.split('/')[0] + '/' : '', file: x.file, p: 0, state: 'wait', over: mode === 'replace' && clash.includes(x) });
  } catch (e) { return fail(e); }
  $('load').hidden = true; up(); pump(); if (!l.some(x => x.file)) { load(); toast('Folder uploaded'); }
}
const pump = () => { while (running < atOnce() && ups.some(u => u.state === 'wait') && running < ups.filter(u => u.state === 'wait' || u.state === 'go').length) worker(); };
async function worker() {
  running++; let u; while ((u = ups.find(x => x.state === 'wait'))) { Object.assign(u, { state: 'go', stop: 0, p: 0 }); up(); try { await send(u); u.state = 'done'; u.p = 100; } catch (e) { u.state = u.stop ? 'stop' : 'bad'; u.why = e.message; } up(); if (up1(u.path) === S.dir && !DROP()) load(true); }
  if (!--running) { up(); if (HASH) return; tree.clear(); [...S.open].forEach(d => list(d).then(nav).catch(() => {})); if (S.view !== 'files') load(true); storage(); }
}
async function send(u) {
  const n = u.file.size, PIECE = piece(); let id = crypto.randomUUID?.() || String(Math.random()).slice(2), other = 0, at0 = 0, tries = 0;
  do {
    const part = u.file.slice(at0, at0 + PIECE);
    try {
      await new Promise((ok, no) => {
        const x = u.x = new XMLHttpRequest(); x.open('POST', url('resources', { path: u.path, source: SRC, override: u.over ? 'true' : '', ...(n > PIECE ? { _chunkSeq: at0 } : {}) })); x.setRequestHeader('X-File-Upload-Session', id); x.setRequestHeader('X-File-Total-Size', n); if (n > PIECE) x.setRequestHeader('X-File-Chunk-Offset', at0);
        x.upload.onprogress = e => { u.p = 100 * (at0 + e.loaded) / (n || 1); u.sent = at0 + e.loaded; ring(u); }; x.onload = () => { if (x.status < 300) return ok(); if (x.status === 401) signIn(); let m = ''; try { m = JSON.parse(x.responseText).message; } catch { /* not JSON */ } no(new Refused(x.status, x.status === 409 ? 'A file with this name already exists' : m || 'Refused by the server')); }; x.onerror = () => no(new Refused(0, 'The connection was lost')); x.onabort = () => no(new Error('Cancelled')); x.send(part);
      });
      at0 += part.size; tries = 0; if (at0 >= n) break;
    } catch (e) {
      if (DROP() && e.status === 409 && other < 50) { u.path = up1(u.path) + u.n.replace(/((\.[^.]+)?)$/, ` (${++other})$1`); at0 = 0; id += other; continue; }   // the visitor cannot see that the name is taken
      if (u.stop || e.status || ++tries > 4) throw e; await new Promise(r => setTimeout(r, 1500 * tries)); }
  } while (true); // eslint-disable-line no-constant-condition
}
// The panel: one line per file, one line for a whole folder.
const lines = () => { const m = new Map(); for (const u of ups) { const k = u.top || u.path; m.has(k) ? m.get(k).push(u) : m.set(k, [u]); } return [...m]; };
const live = l => l.some(u => u.state === 'wait' || u.state === 'go'), part = l => { const all = l.reduce((a, u) => a + u.file.size, 0); return all ? 100 * l.reduce((a, u) => a + u.file.size * u.p / 100, 0) / all : 0; };
function left() {   // measured on the last ten seconds
  const now = Date.now(), done = ups.reduce((a, u) => a + (u.state === 'done' ? u.file.size : u.state === 'go' ? u.file.size * u.p / 100 : 0), 0), todo = ups.reduce((a, u) => a + (u.state === 'wait' ? u.file.size : u.state === 'go' ? u.file.size * (1 - u.p / 100) : 0), 0);
  if (!pace.length || now - pace.at(-1)[0] > 900) pace.push([now, done]); while (pace.length > 2 && now - pace[0][0] > 10000) pace.shift(); const [t, b] = pace[0], v = (done - b) / (now - t);
  if (!(v > 0) || now - t < 1500) return 'Starting…'; const s = todo / v / 1000; return `${s < 60 ? 'Less than a minute' : s < 3600 ? Math.round(s / 60) + ' min' : Math.floor(s / 3600) + ' h ' + Math.round(s % 3600 / 60) + ' min'} left · ${size(v * 1000)}/s`;
}
let paint = 0; const ring = () => { if (paint) return; paint = setTimeout(() => { paint = 0; if (!running) return; const m = new Map(lines()); $('ups').querySelectorAll('[data-u]').forEach(e => { const l = m.get(e.dataset.u); if (l) e.querySelector('.ring')?.style.setProperty('--p', part(l)); }); const t = $('ups').querySelector('.left'); if (t) t.textContent = left(); }, 250); };
let due = 0; const up = () => { if (!due) due = setTimeout(() => { due = 0; upNow(); }, 40); };
function upNow() {
  const e = $('ups'), of = s => ups.filter(u => u.state === s).length, n = of('wait') + of('go'), bad = of('bad'), done = of('done'); e.hidden = !ups.length; e.classList.toggle('small', small); if (!ups.length) return e.innerHTML = ''; const top = e.querySelector('ul')?.scrollTop || 0;
  const line = ([k, l]) => { const dir = !!l[0].top, on = live(l), f = l.filter(u => u.state === 'done').length, st = on ? '' : l.some(u => u.state === 'bad') ? 'bad' : l.every(u => u.state === 'done') ? 'done' : 'stop', b = (a, i, t) => `<button class="ib" data-up="${a}" title="${t}" aria-label="${t}: ${h(base(k))}">${I(i)}</button>`, why = l.find(u => u.why && u.state === 'bad')?.why;
    return `<li data-u="${h(k)}" class="${st || 'on'}" title="${h(why || base(k))}"><span class="k">${ic({ kind: dir ? 'folder' : kindOf(l[0].n) })}</span><span class="nm">${h(base(k))}<small>${st === 'bad' ? h(why) : st === 'stop' ? 'Cancelled' : dir ? `${f} of ${l.length}` : ''}</small></span>${on ? `<i class="ring" style="--p:${part(l)}"></i>${b('stop', 'x', 'Cancel upload')}` : st === 'done' ? (DROP() ? '' : b('show', 'drive', 'Show in its folder')) + I('check', 'ok') : b('again', 'refresh', 'Try again')}</li>`; };
  const all = lines(); all.sort((a, b) => live(b[1]) - live(a[1]) || 0);
  e.innerHTML = `<h4><span aria-live="polite">${n ? 'Uploading ' + many(n) : bad ? many(bad) + ' not uploaded' : done ? many(done) + ' uploaded' : 'Upload cancelled'}</span><button class="ib" data-up="small" aria-label="${small ? 'Open' : 'Minimize'}" title="${small ? 'Open' : 'Minimize'}">${I(small ? 'up' : 'down')}</button><button class="ib" data-up="close" aria-label="${n ? 'Cancel uploads' : 'Close uploads'}" title="${n ? 'Cancel uploads' : 'Close'}">${I('x')}</button></h4>${n ? `<p><span class="left">${left()}</span><button data-up="all">Cancel</button></p>` : bad > 1 ? '<p><span></span><button data-up="redo">Try all again</button></p>' : ''}<ul>${all.slice(0, 200).map(line).join('')}</ul>`; e.querySelector('ul').scrollTop = top;
}
const halt = l => { l.forEach(u => { if (u.state === 'wait') u.state = 'stop'; if (u.state === 'go') { u.stop = 1; u.x?.abort(); } }); up(); }, redo = l => { l.forEach(u => { if (u.state === 'bad' || u.state === 'stop') Object.assign(u, { state: 'wait', p: 0, why: '' }); }); pace = []; up(); pump(); };
$('ups').onclick = e => {
  const a = e.target.closest('[data-up]')?.dataset.up, k = e.target.closest('[data-u]')?.dataset.u, l = k ? ups.filter(u => (u.top || u.path) === k) : [], n = live(ups);
  if (a === 'small') { small = !small; upNow(); } else if (a === 'close' && !n) { ups = []; upNow(); } else if (a === 'close' || a === 'all') dialog(`<h3>Cancel the uploads?</h3><p>What is already uploaded stays.</p><footer><button type="button" class="pill" data-x>Continue uploading</button><button class="pill f">Cancel uploads</button></footer>`, () => halt(ups));
  else if (a === 'stop') halt(l); else if (a === 'again') redo(l); else if (a === 'redo') redo(ups); else if (k && !DROP() && l.some(u => u.state === 'done')) goTo('files', up1(k)).then(() => show(k));
};
addEventListener('beforeunload', e => { if (running || busy || (draft && draft.t.value !== draft.was)) e.preventDefault(); });
async function dropped(dt) {   // files and whole folders
  const out = [], roots = [...dt.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean); if (!roots.length) return [...dt.files].map(file => ({ file, rel: file.name }));
  const walk = async (e, p) => { if (e.name === '.DS_Store') return; if (e.isFile) return out.push({ file: await new Promise((a, b) => e.file(a, b)), rel: p + e.name }); out.push({ rel: p + e.name + '/' }); const r = e.createReader(); for (;;) { const l = await new Promise((a, b) => r.readEntries(a, b)); if (!l.length) break; for (const x of l) await walk(x, p + e.name + '/'); } };
  for (const e of roots) await walk(e, ''); return out;
}

/* ---- pointer ---- */
const L = $('list'), idOf = e => e.target.closest?.('.it')?.dataset.id || '';
function pick(id, e) { const l = [...document.querySelectorAll('.it')].map(x => x.dataset.id); if (e.shiftKey && l.includes(S.anchor)) { const [a, b] = [l.indexOf(S.anchor), l.indexOf(id)].sort((x, y) => x - y); S.sel = new Set(l.slice(a, b + 1)); } else { if (e.metaKey || e.ctrlKey) S.sel.has(id) ? S.sel.delete(id) : S.sel.add(id); else S.sel = new Set([id]); S.anchor = id; } mark(); }
let swept = 0;
L.addEventListener('click', e => { const m = e.target.closest('[data-more]'), s = e.target.closest('[data-sort]'), k0 = e.target.closest('[data-quick]'); if (k0) { S.sel = new Set([k0.dataset.of]); mark(); return act(k0.dataset.quick); } if (s) { const k = s.dataset.sort; S.asc = S.key === k ? !S.asc : true; S.key = k; keep(); return draw(); } if (m) { const id = m.dataset.more; if (!S.sel.has(id)) { S.sel = new Set([id]); mark(); } const r = m.getBoundingClientRect(); e.stopPropagation(); return itemMenu(r.left, r.bottom); } const id = idOf(e); if (id && prefs.single && !e.shiftKey && !e.metaKey && !e.ctrlKey) return open(by(id)); if (id) pick(id, e); else if (!swept && S.sel.size) { S.sel.clear(); mark(); } swept = 0; });
L.addEventListener('dblclick', e => { const id = idOf(e); if (id && !prefs.single && !e.target.closest('[data-more],[data-quick]')) open(by(id)); });
// The menu of the browser never opens: either the one of the app, or nothing.
document.addEventListener('contextmenu', e => {
  e.preventDefault(); const q = s => e.target.closest?.(s), at = [e.clientX, e.clientY], field = q('input:not([type=checkbox],[type=file],[type=color],[type=radio]),textarea'); if (q('.menu')) return;
  if (field) return textMenu(e, field); if (String(getSelection()).trim()) return textMenu(e);
  const row = q('#set .sr')?.querySelector('[data-more-set]'); if (row) return row.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: at[0], clientY: at[1] }));
  if (q('dialog,#sign,#set,#ups')) return close();
  if (cur) return draft ? 0 : menu(...at, [office(cur) && ['open', 'Open in OnlyOffice', () => edit(cur)], can.download && ['dl', 'Download', () => act('download')], can.share && ['share', 'Share', () => act('share')], !ONE() && ['x', 'Close', shut]].filter(Boolean));
  const d = q('#nav [data-dir]')?.dataset.dir || q('#crumbs [data-dir]')?.dataset.dir, f = d && by(d); if (f) return menu(...at, [['open', 'Open', () => open(f)], can.download && ['dl', 'Download', () => download([f])], can.share && ['share', 'Share', () => share(f)], can.modify && !HASH && ['color', 'Folder color…', () => palette([f])], can.modify && !HASH && 0, can.modify && !HASH && ['trash', 'Move to trash', () => trash([f])]].filter(i => i === 0 || i));
  if (q('#nav [data-nav=trash]') && can.delete) return menu(...at, [['open', 'Open', () => goTo('trash')], ['trash', 'Empty trash', async () => { await goTo('trash'); if (S.items.length) act('empty'); }]]);
  if (q('#nav [data-nav=files]')) return menu(...at, [['open', 'Open', () => goTo('files')], ...(can.create ? [['drive', 'New folder', async () => { await goTo('files'); ask('New folder', 'Untitled folder', 'Create', newFolder); }]] : [])]);
  if (!q('main')) return close(); const id = idOf(e); if (id) { if (!S.sel.has(id)) { S.sel = new Set([id]); mark(); } itemMenu(...at); } else if (S.view === 'files') hereMenu(...at); else close();
});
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
addEventListener('dragover', e => { const s = spot(e); wipe(); tease(drag && e.target.closest?.('#nav') && s && s.d !== 'trash' ? s.d : ''); const ext = !drag && can.create && S.view !== 'trash' && S.view !== 'settings' && e.dataTransfer.types.includes('Files'); if (!drag && e.dataTransfer.types.includes('Files')) { e.preventDefault(); if (ext) { $('over').hidden = false; $('over').firstChild.textContent = `Drop files to add them to ${base(s && s.d !== 'trash' ? s.d : here()) || rootName()}`; } else e.dataTransfer.dropEffect = 'none'; } if (s && (drag ? s.d === 'trash' || canGo(drag, s.d) : ext && s.d !== 'trash')) { e.preventDefault(); s.e.classList.add('drop'); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) { $('over').hidden = true; wipe(); } });
addEventListener('drop', async e => { e.preventDefault(); $('over').hidden = true; const s = spot(e), l = drag; drag = 0; wipe(); tease(''); if (l) { if (s?.d === 'trash') trash(l); else if (s) move(l, s.d); } else if (can.create && S.view !== 'trash' && S.view !== 'settings') { const to = s && s.d !== 'trash' ? s.d : here(), files = await dropped(e.dataTransfer); if (S.view !== 'files') goTo('files', to); upload(files, to); } });
addEventListener('dragend', () => { drag = 0; tease(''); wipe(); document.querySelectorAll('.cut').forEach(x => x.classList.remove('cut')); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.menu')) close(); if (!e.target.closest('#search')) $('hits').hidden = true; if (!e.target.closest('#nav,#burger')) $('nav').classList.remove('open'); });
document.addEventListener('click', e => {
  const q = s => e.target.closest(s), t = q('[data-tw]'), n = q('[data-nav]'), d = q('[data-dir]'), a = q('[data-act]'), c = q('[data-chip]'), v = q('[data-v]'), hit = q('[data-hit]');
  if (q('#here')) { const r = $('here').getBoundingClientRect(); return hereMenu(r.left, r.bottom + 4); }
  if (q('[data-set]')) return goSettings(q('[data-set]').dataset.set);
  if (t) { const i = t.dataset.tw; if (S.open.has(i)) { S.open.delete(i); nav(); } else { S.open.add(i); nav(); if (!tree.has(i)) list(i).then(nav).catch(fail); } } else if (hit) { $('hits').hidden = true; const f = by(hit.dataset.hit); if (f.kind === 'folder' || office(f)) open(f); else goTo('files', f.parent).then(() => { show(f.id); const g = by(f.id); if (g) view(g); }); } else if (n) goTo(n.dataset.nav); else if (d) goTo('files', d.dataset.dir);
  else if (a) act(a.dataset.act); else if (q('#new')) { const r = $('new').getBoundingClientRect(); newMenu(r.left, r.top); } else if (q('#me')) { const r = $('me').getBoundingClientRect(); meMenu(r.right - 248, r.bottom + 6); }
  else if (c) { const r = c.getBoundingClientRect(), k = c.dataset.chip, set = (o, x, l) => [S[o] === x ? 'check' : '', l, () => { S[o] = x; S.sel.clear(); keep(); draw(); }]; menu(r.left, r.bottom + 4, k === 'type' ? [set('type', '', 'Any type'), 0, ...['folder', 'doc', 'sheet', 'slide', 'pdf', 'img', 'video', 'audio', 'text', 'zip'].map(x => set('type', x, T[x][0]))] : k === 'since' ? [set('since', 0, 'Any time'), 0, set('since', 1, 'Last 24 hours'), set('since', 7, 'Last 7 days'), set('since', 30, 'Last 30 days')] : [set('key', 'name', 'Name'), set('key', 'mod', 'Modified'), set('key', 'size', 'Size'), 0, set('asc', true, 'Ascending'), set('asc', false, 'Descending')]); }
  else if (v) { const k = v.dataset.v, i = roll.indexOf(cur); if (k === 'close') leave(shut); else if (k === 'save') save(); else if (k === 'editor') write(); else if (k === 'prev' || k === 'next') view(roll[i + (k === 'next' ? 1 : -1)]); else if (k === 'office') edit(cur); else act(k); }
  else if ((e.target.id === 'view' || e.target.tagName === 'FIGURE') && !ONE()) shut();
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
  if (!$('view').hidden) { const i = roll.indexOf(cur); if (k === 'Escape' && !ONE()) shut(); if (k === 'ArrowLeft' && i > 0) view(roll[i - 1]); if (k === 'ArrowRight' && i < roll.length - 1) view(roll[i + 1]); return; }
  if (k === 'Escape') { if (document.querySelector('.menu')) return close(); return act('none'); } if (e.target.closest('.menu')) return;
  if (k === '/') { e.preventDefault(); return $('q').focus(); } if (S.view === 'settings') return; if ((e.metaKey || e.ctrlKey) && k === 'a') { e.preventDefault(); S.sel = new Set(shown().map(f => f.id)); return mark(); }
  if ((e.metaKey || e.ctrlKey) && (k === 'c' || k === 'x') && S.sel.size && S.view !== 'trash' && !String(getSelection()) && (k === 'c' ? can.create : can.modify)) { e.preventDefault(); return hold(picked(), k === 'x'); }
  const it = [...document.querySelectorAll('.it')], l = it.map(x => x.dataset.id);
  if (/^Arrow/.test(k) && it.length && !e.target.closest('#nav,header')) { e.preventDefault(); let i = l.indexOf(S.anchor); if (i < 0 || !S.sel.size) i = k === 'ArrowUp' || k === 'ArrowLeft' ? it.length - 1 : 0; else if (k === 'ArrowLeft') i--; else if (k === 'ArrowRight') i++; else { const r = it[i].getBoundingClientRect(), s = k === 'ArrowDown' ? 1 : -1; let best = -1, bd = 1e9; it.forEach((x, n) => { const c = x.getBoundingClientRect(), dy = (c.top - r.top) * s; if (dy > 5) { const d = dy * 10 + Math.abs(c.left - r.left); if (d < bd) { bd = d; best = n; } } }); i = best < 0 ? i : best; } i = Math.max(0, Math.min(i, it.length - 1)); S.sel = new Set([l[i]]); S.anchor = l[i]; mark(); it[i].focus({ preventScroll: true }); it[i].scrollIntoView({ block: 'nearest' }); return; }
  if (!S.sel.size || e.target.closest('button')) return; if (k === 'Enter') { e.preventDefault(); open(picked()[0]); } if (k === 'F2' && S.sel.size === 1 && S.view !== 'trash' && can.modify) act('rename'); if (k === 'Delete' || (k === 'Backspace' && e.metaKey)) act(S.view === 'trash' ? 'erase' : 'trash');
});
// Paste: pictures and files copied from another program are uploaded, items of the app are copied or moved.
addEventListener('paste', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || $('dlg').open || $('sign') || !$('view').hidden || ['settings', 'trash'].includes(S.view)) return; const l = [...e.clipboardData.files]; if (l.length) { const d = here(); if (S.view !== 'files') goTo('files', d); upload(l.map((file, i) => ({ file, rel: file.name === 'image.png' ? `Pasted image ${new Date().toISOString().slice(0, 19).replace('T', ' ').replace(/:/g, '.')}${i || ''}.png` : file.name })), d); } else if (held && can.create) put(); });

/* ---- sign in, editor, start ---- */
function signIn() { if ($('sign')) return; closeAll(); mod('sign').then(m => $('sign') || m.signIn(lent)).catch(fail); }
let asking; function askPassword() { asking ||= mod('sign').then(m => m.linkPassword(lent)).then(() => { asking = 0; guest(); }).catch(fail); }
const storage = () => api('GET', 'settings/sources').then(r => { const s = r[SRC]; if (s?.readOnly) Object.assign(can, { create: false, modify: false, delete: false }); if (s?.total) { disk = [s.usedAlt || s.used, s.total]; if (S.sig) nav(); } }).catch(() => {});
async function editor(path, title) {
  document.querySelectorAll('body>header,#nav,#work,#view').forEach(e => e.remove()); document.title = title || base(path);
  // The list is gone: its shortcuts, drops and menus must not run here
  for (const n of ['pointerdown', 'keydown', 'dragover', 'dragleave', 'drop', 'contextmenu']) window.addEventListener(n, x => { x.stopImmediatePropagation(); if (/^d|^c/.test(n)) x.preventDefault(); }, true);
  const e = document.createElement('div'); e.innerHTML = '<div id="editor"></div>'; document.body.append(e.firstChild);
  const say = (t, more, go) => { $('editor').innerHTML = `<div class="empty"><div>${I('info')}<br><b>${h(t)}</b>${more ? `<p>${h(more)}</p>` : ''}<p>${go ? `<button class="pill o" id="anyway">${go}</button> &nbsp; ` : ''}<a style="color:var(--accent)" href="${h((HASH ? HOME : BASE + 'files/' + encodeURIComponent(SRC)) + enc(up1(path)))}">Back to its folder</a></p></div></div>`; };
  try { const c = await api('GET', 'office/config', { path, source: SRC, theme: isDark() ? 'dark' : 'light' }); const shut = c.unreachable; delete c.unreachable;
    // Without this, OnlyOffice shows "Loading" for minutes before it gives up
    if (shut) await new Promise(ok => { say('OnlyOffice cannot reach this server', shut.length ? 'It tried ' + shut.join(' and ') + '. The server of OnlyOffice must be able to open one of these addresses.' : 'Tell the person who manages this server.', 'Open anyway'); $('anyway').onclick = ok; });
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = cfg.onlyOfficeUrl.replace(/\/$/, '') + '/web-apps/apps/api/documents/api.js'; s.onload = ok; s.onerror = () => no(new Error('OnlyOffice does not answer')); document.head.append(s); }); $('editor').innerHTML = '<div id="oo"></div>'; const people = HASH ? null : api('GET', 'office/users', { source: SRC }).catch(() => []);
    // OnlyOffice never asks for the photos of the other people: they are given as soon as it is ready
    const events = { onDocumentReady: async () => { if (people) ed.setUsers({ c: 'info', users: await people }); } };
    const ed = new window.DocsAPI.DocEditor('oo', { ...c, events, type: 'desktop', width: '100%', height: '100%' }); } catch (x) { say(x.message); }
}
// A shared link: the same page, reduced to what the link allows.
async function guest() {
  document.body.classList.add('guest'); const say = (t, p) => { $('list').innerHTML = `<div class="empty"><div>${I('link')}<br><b>${t}</b><p>${p}</p></div></div>`; };
  const r = await fetch(url('share/info'), { credentials: 'same-origin' }).catch(() => 0); if (!r) return say('The server does not answer', 'Try again in a moment.'); if (!r.ok) return say('This link does not work', 'It may have expired, or its owner stopped sharing.');
  LINK = await r.json(); can = { view: true, download: !LINK.disableDownload, create: !!LINK.allowCreate, modify: !!LINK.allowModify, delete: !!LINK.allowDelete, share: false }; S.info = false; if (LINK.viewMode === 'list' || LINK.viewMode === 'normal') S.mode = LINK.viewMode === 'list' ? 'list' : 'grid'; if (LINK.disableThumbnails) prefs = { ...prefs, thumbs: false };
  if (!LINK.enableOnlyOffice) cfg.onlyOfficeUrl = ''; look(); document.title = LINK.title || cfg.name; readAddress(); const top = $('extra'); top.innerHTML = '';
  if (DROP()) { if (LINK.hasPassword) { const t = await fetch(url('resources', { path: '/' }), { credentials: 'same-origin' }); if (t.status === 401) return askPassword(); } document.body.classList.add('drop-box'); $('list').innerHTML = `<div class="empty"><div>${I('upf')}<br><b>${h(LINK.title || 'Send files')}</b><p>${h(LINK.description || 'Drop files here. Only the person who sent you this link will see them.')}</p><p><button class="pill f" id="dz">Choose files</button> <button class="pill o" id="dzf">Choose a folder</button></p></div></div>`; $('dz').onclick = () => $('pick').click(); $('dzf').onclick = () => $('pickdir').click(); return; }
  let root; try { root = await api('GET', 'resources', { path: '/' }); } catch (e) { if (e.status !== 401) say(e.status === 403 ? (LINK.disableAnonymous ? 'Sign in to open this link' : 'You cannot open this link') : 'This link does not work', e.status === 403 ? `<a class="pill f" href="${BASE}login?redirect=${encodeURIComponent(location.pathname)}">Sign in</a>` : 'It may have expired, or its owner stopped sharing.'); return; }
  const edits = location.search.includes('edit');
  if (root.type !== 'directory') { LINK.singleFileShare = true; const f = make('/', { ...root, name: root.name }, false); f.id = '/'; names.set('/', f); if (edits && office(f)) return editor('/', f.name); document.title = LINK.title || f.name; return view(f); }
  LINK.singleFileShare = false; if (edits) return editor(decodeURIComponent(location.pathname.slice(HOME.length)));
  top.innerHTML = (can.create ? `<button class="pill o" id="gnew">${I('plus')}Add</button>` : '') + (can.download ? `<button class="pill f" id="gall">${I('dl')}Download all</button>` : ''); if ($('gall')) $('gall').onclick = () => download([{ id: '/', kind: 'folder', name: rootName() }]); if ($('gnew')) $('gnew').onclick = e => { const b = e.currentTarget.getBoundingClientRect(); newMenu(b.right - 248, b.bottom + 6); };
  LINK.folder = LINK.folder || root.name; if (!LINK.title) { document.title = rootName(); } arrive();
}
async function start() {
  $('burger').innerHTML = I('list'); $('go').innerHTML = I('search'); $('clr').innerHTML = I('x'); $('vl').innerHTML = I('list'); $('vg').innerHTML = I('grid'); $('ii').innerHTML = I('info'); look();
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register(BASE + 'sw.js', { scope: BASE }).catch(() => {});
  if (HASH) return guest(); if (location.pathname === BASE + 'login') return signIn();
  try { me = await api('GET', 'users', { username: 'self' }); } catch (e) { return e.status === 401 || e.status === 403 ? signIn() : fail(e); }
  const s = me.scopes?.[0]; if (me.username === 'anonymous') return signIn(); if (!s) { me.scopes = []; $('list').innerHTML = `<div class="empty"><div>${I('lock')}<br><b>No folder is open to you</b><p>Ask the person who manages this server.</p></div></div>`; $('me').textContent = me.username[0].toUpperCase(); if (me.permissions?.admin) goSettings('users'); return; }
  SRC = s.name; can = { ...s.permissions, share: me.permissions?.share }; $('me').textContent = me.username[0].toUpperCase(); $('me').title = me.username; api('GET', 'users/profiles').then(async r => { lent.profile = r[me.username] || {}; if (lent.profile.name || lent.profile.photo) { await needSets(); sets.lend(lent); lent.paintMe(); } }).catch(() => {});
  const p = location.pathname.slice(BASE.length); if (p.startsWith('edit/')) return editor(decodeURIComponent(p.slice(4)));
  await Promise.all([readStars().catch(() => {}), readColors().catch(() => {}), storage()]); readAddress(); history.replaceState(null, '', link()); crumbs(S.dir).slice(0, -1).forEach(f => S.open.add(f.id)); arrive();
}
// What others change (Samba, another device) appears by itself while the page is visible.
const calm = () => !document.hidden && !busy && !drag && !$('dlg').open && $('view')?.hidden && !document.querySelector('.menu,#mq,#sign') && (SRC || (HASH && !DROP() && !ONE() && LINK.shareType !== undefined)) && $('nav');
setInterval(() => { if (calm() && S.view === 'files') load(true); }, 8000); document.addEventListener('visibilitychange', () => { if (calm()) load(true); });
start();
