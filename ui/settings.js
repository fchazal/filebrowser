// Settings of the "Files" interface: the account, and the administration of the server.
// Loaded by app.js the first time a settings page is opened; "X" holds the helpers it lends.
let X, box, h, I, api, menuAt;
export const PAGES = {
  account: ['Account', 'user'], preferences: ['Preferences', 'gear'], keys: ['Access keys', 'key', me => me.permissions?.api], webdav: ['WebDAV', 'cable', me => me.permissions?.api || me.permissions?.admin], links: ['Shared links', 'link', me => me.permissions?.share],
  site: ['Appearance', 'color', 'admin'], users: ['Users', 'people', 'admin'], groups: ['Groups', 'group', 'admin'], access: ['Folder access', 'lock', 'admin'], storage: ['Storage', 'disk', 'admin'], office: ['OnlyOffice', 'edit', 'admin'], activity: ['Activity', 'clock', 'admin'], system: ['System', 'info', 'admin']
};
export const allowed = (k, me) => { const r = PAGES[k]?.[2]; return !!PAGES[k] && (!r || (r === 'admin' ? !!me.permissions?.admin : !!r(me))); };

export const lend = ctx => { X = ctx; ({ h, I, api } = X); X.again = again; };

let turn = 0;
export async function open(sec, ctx) {
  lend(ctx); X.look(); menuAt = X.menu; box = document.getElementById('set'); const n = ++turn, wait = setTimeout(() => { if (n === turn) box.innerHTML = '<p class="dim">Loading…</p>'; }, 200);
  let html, live; try { [html, live] = await DRAW[sec](); } catch (e) { if (e.status === 401) return; html = head(PAGES[sec][0]) + `<p class="dim">${h(e.message || 'This page could not be loaded')}</p>`; }
  clearTimeout(wait); if (n !== turn) return; box.innerHTML = html; box.onclick = box.onchange = box.oninput = null; live?.();
}
const again = () => open(X.S.sec, X);

/* ---- pieces ---- */
const head = (t, text = '', button = '') => `<div class="sh"><div><h1>${t}</h1>${text ? `<p>${text}</p>` : ''}</div>${button}</div>`;
const add = t => `<button class="pill f" data-do="add">${I('plus')}${t}</button>`;
const card = (rows, t = '') => `${t ? `<h2>${t}</h2>` : ''}<div class="card">${rows}</div>`;
const row = (t, v, button = '', key = '') => `<div class="sr"${key ? ` data-row="${h(key)}"` : ''}><b>${t}</b><span>${v}</span>${button}</div>`;
const small = (a, t) => `<button class="pill o" data-do="${a}">${t}</button>`;
const more = (k, name) => `<button class="ib" data-more-set="${h(k)}" aria-label="More actions for ${h(name)}">${I('more')}</button>`;
const none = (i, t, s) => `<div class="empty"><div>${I(i)}<br><b>${t}</b><p>${s}</p></div></div>`;
const field = (t, name, v = '', more = '') => `<label><span>${t}</span><input type="text" name="${name}" value="${h(v)}" autocomplete="off" ${more}></label>`;
const secret = (t, name, more = 'autocomplete="new-password"') => `<label><span>${t}</span><input type="password" name="${name}" ${more}></label>`;
const check = (t, name, on, note = '', more = '') => `<label class="ck"><input type="checkbox" name="${name}" ${on ? 'checked' : ''} ${more}><span>${t}${note ? `<small>${note}</small>` : ''}</span></label>`;
const pick = (t, name, v, l) => `<label><span>${t}</span><select name="${name}">${l.map(([k, x]) => `<option value="${h(k)}" ${String(k) === String(v) ? 'selected' : ''}>${h(x)}</option>`).join('')}</select></label>`;
const asks = () => (X.me.loginMethod || 'password') === 'password';   // the engine wants the password of who makes the change
const mine = () => asks() ? `<div class="mine">${secret('Your current password, to confirm', 'actor', 'autocomplete="current-password" required')}</div>` : '';
const colorOf = n => { const l = ['#0b5fc4', '#1c8f4a', '#8a4fd0', '#c9336a', '#0f8b94', '#b86100', '#5d6b7c']; return l[[...n].reduce((a, c) => a + c.codePointAt(0), 0) % l.length]; };
export const face = (name, p) => p?.photo ? `<img src="${X.h(p.photo)}" alt="">` : X.h([...(p?.name || name || '?')][0].toUpperCase());
const avatar = (name, p, c = '') => `<i class="av ${c}" style="background:${colorOf(name)}">${face(name, p)}</i>`;
const click = map => box.onclick = e => { const b = e.target.closest('[data-do]'); if (b) map[b.dataset.do]?.(b, e); };
const menus = fn => box.addEventListener('click', e => { const b = e.target.closest('[data-more-set]'); if (!b) return; const r = b.getBoundingClientRect(); menuAt(r.right - 248, r.bottom + 4, fn(b.dataset.moreSet).filter(x => x || x === 0)); });

// A dialog whose action talks to the server: it stays open, with the reason, when the server refuses.
function form(title, body, button, fn, danger) {
  const d = X.dialog(`<h3>${title}</h3>${body}<p class="err" role="alert"></p><footer><button type="button" class="pill" data-x>Cancel</button><button class="pill f ${danger ? 'bad' : ''}">${button}</button></footer>`, () => {
    const f = d.querySelector('form'), b = f.querySelector('footer .f'), err = f.querySelector('.err'); if (b.disabled) return false; err.textContent = ''; b.disabled = true;
    const v = Object.fromEntries([...f.elements].filter(x => x.name).map(x => [x.name, x.type === 'checkbox' ? x.checked : x.type === 'password' ? x.value : x.value.trim()]));
    fn(v, f).then(t => { d.close(); if (t) X.toast(t); }, e => { err.textContent = e.message || 'Something went wrong'; }).finally(() => { b.disabled = false; }); return false;
  }); return d;
}
// Same as api(), for the calls that want the password again: a wrong one must not sign the user out.
async function sure(method, path, params, body, pw = '', more = {}) {
  const r = await fetch(X.url(path, params), { method, credentials: 'same-origin', headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(pw ? { 'X-Password': encodeURIComponent(pw) } : {}), ...more }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; } if (r.ok) return d;
  if (r.status === 429) throw new Error('Too many attempts, wait a few minutes'); const m = d?.message || '';
  if (r.status === 401 && /password/i.test(m)) throw new Error('This is not your current password'); if (r.status === 401 && !/otp|code/i.test(m)) X.signIn();
  throw new Error(m ? m[0].toUpperCase() + m.slice(1) : 'The server refused this change');
}
const patchUser = (name, data, pw) => sure('PATCH', 'users', { username: name }, { which: Object.keys(data), data }, pw);
const profiles = () => api('GET', 'users/profiles').catch(e => { if (e.status === 404) return {}; throw e; });
const twice = v => { if (v.next !== v.again) throw new Error('The two new passwords are different'); if (!v.next) throw new Error('Type a new password'); };
const copy = async (t, b) => { try { await navigator.clipboard.writeText(t); } catch { const i = document.createElement('textarea'); i.value = t; (b?.closest('dialog') || document.body).append(i); i.select(); document.execCommand('copy'); i.remove(); } X.toast('Copied'); };

/* ---- account ---- */
const DRAW = {}, device = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad|Mac.*Mobile/.test(u) ? 'iPad' : /Mac/.test(u) ? 'Mac' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : 'Passkey'; };
DRAW.account = async () => {
  const me = X.me, p = X.profile = (await profiles())[me.username] || {}, own = asks(), fixed = !me.permissions?.admin && (me.lockPassword || me.disableSettings), role = me.permissions?.admin ? 'Administrator' : 'User';
  X.paintMe();
  const locked = own ? 'Only an administrator can change it' : 'Managed by your sign-in service';
  return [head('Account') + `<div class="who">${avatar(me.username, p, 'xl')}<div><b>${h(p.name || me.username)}</b><span>${role}</span><p>${small('photo', p.photo ? 'Change photo' : 'Add a photo')}${p.photo ? '<button class="pill" data-do="nophoto">Remove</button>' : ''}</p></div></div><input type="file" id="ph" accept="image/*" hidden>` +
    card(row('Name', p.name ? h(p.name) : '<i>Not set</i>', small('name', 'Edit')) + row('User name', h(me.username) + '<small>What you type to sign in</small>', own && !fixed ? small('login', 'Edit') : `<em>${locked}</em>`) + row('Password', '••••••••', own && !fixed ? small('password', 'Change') : `<em>${locked}</em>`) +
      (own ? row('Two-step verification', me.otpEnabled ? 'On<small>A code is asked when you sign in</small>' : 'Off<small>Add a code from your phone when you sign in</small>', small(me.otpEnabled ? 'otpoff' : 'otp', me.otpEnabled ? 'Turn off' : 'Turn on')) : '')) +
    (own && X.cfg.passkeyAvailable ? `<div class="sh sub"><div><h2>Passkeys</h2><p>Sign in with your fingerprint, your face or a security key, without your password. The password still works.${self.isSecureContext ? '' : ' To add one, open this site over HTTPS.'}</p></div>${self.isSecureContext ? small('passkey', 'Add a passkey') : ''}</div>` + ((me.passkeyCredentials || []).length ? card(me.passkeyCredentials.map(k => row(h(k.name || 'Passkey'), `Added ${X.day(k.createdAt * 1000)}${k.lastUsedAt ? ' · used ' + X.day(k.lastUsedAt * 1000) : ''}`, more(k.id, k.name || 'Passkey'))).join('')) : '') : ''), () => {
    const freshMe = async () => { me.passkeyCredentials = (await api('GET', 'users', { username: 'self' })).passkeyCredentials; again(); };
    menus(id => [['trash', 'Delete', () => form('Delete this passkey?', '<p>It can no longer be used to sign in here. Also delete it from your device or your password manager.</p>' + mine(), 'Delete', async v => { await sure('DELETE', 'auth/webauthn/' + encodeURIComponent(id), {}, undefined, v.actor); await freshMe(); return 'Passkey deleted'; }, 1)]]);
    click({
      passkey: () => form('Add a passkey', '<p>Your device or your password manager keeps it. Nobody can type it or steal it from this server.</p>' + field('Name', 'name', device(), 'maxlength="40" required') + mine(), 'Continue', async v => { const m = await X.mod('sign'); await m.newKey(0, sure, v.actor, v.name); await freshMe(); return 'Passkey added'; }),
      photo: () => box.querySelector('#ph').click(), nophoto: () => setPhoto('', p.photo),
      name: () => form('Your name', field('Name', 'name', p.name || '', 'maxlength="80"') + '<p class="dim">Shown in Files instead of your user name.</p>', 'Save', async v => { await sure('PATCH', 'users/profile', { username: me.username }, { name: v.name }); again(); return 'Name saved'; }),
      login: () => form('Change your user name', field('User name', 'name', me.username, 'autocapitalize="none" required') + '<p class="dim">You will sign in with this name from now on. Your files, links and groups stay the same.</p>' + mine(), 'Save', async v => { if (v.name !== me.username) await rename(me.username, v.name, v.actor); again(); return `Your user name is now ${v.name}`; }),
      password: () => form('Change your password', secret('Current password', 'actor', 'autocomplete="current-password" required') + secret('New password', 'next') + secret('New password, again', 'again'), 'Change', async v => { twice(v); await patchUser(me.username, { password: v.next }, v.actor); return 'Password changed'; }),
      otp: () => form('Two-step verification', '<p>You need an app that gives codes on your phone, such as Apple Passwords, Google Authenticator or Bitwarden.</p>' + mine(), 'Continue', async v => { const r = await sure('POST', 'auth/otp/generate', { username: me.username }, undefined, v.actor); setTimeout(() => otpCode(r.url, v.actor)); }),
      otpoff: () => form('Turn off two-step verification?', '<p>Your password alone will be enough to sign in.</p>' + mine(), 'Turn off', async v => { await patchUser(me.username, { otpEnabled: false }, v.actor); me.otpEnabled = false; again(); return 'Two-step verification is off'; }, 1)
    });
    box.querySelector('#ph').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) try { await setPhoto(await square(f), p.photo || ''); } catch (x) { X.fail(x); } };
  }];
};
function otpCode(link, pw) {
  const key = new URL(link).searchParams.get('secret') || '', d = form('Add Files to your app', `<p>In your app, choose to enter a key by hand, and type this one:</p><div class="url"><input type="text" readonly value="${h(key.replace(/(.{4})/g, '$1 ').trim())}" aria-label="Key"><button type="button" class="pill f" id="cp">Copy</button></div><p>On a phone, <a href="${h(link)}">open it directly in the app</a>.</p>${field('Code given by the app', 'code', '', 'inputmode="numeric" maxlength="8" required')}`, 'Turn on', async v => { await sure('POST', 'auth/otp/verify', { username: X.me.username }, undefined, pw, { 'X-Secret': v.code.replace(/\s/g, '') }).catch(e => { throw /otp|code/i.test(e.message) ? new Error('This code is not the right one') : e; }); X.me.otpEnabled = true; again(); return 'Two-step verification is on'; });
  d.querySelector('#cp').onclick = e => copy(key, e.target);
}
async function setPhoto(photo, before) { await sure('PATCH', 'users/profile', { username: X.me.username }, { photo }); await again(); X.toast(photo ? 'Photo changed' : 'Photo removed', () => setPhoto(before, photo)); }
async function square(file) {   // the middle of the picture, 256 pixels wide
  const src = URL.createObjectURL(file); try {
    const i = new Image(); i.src = src; await i.decode().catch(() => { throw new Error('This picture cannot be read. Try a JPEG or PNG.'); }); const c = document.createElement('canvas'), n = Math.min(i.naturalWidth, i.naturalHeight), g = c.getContext('2d'); c.width = c.height = 256; g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.imageSmoothingQuality = 'high'; g.drawImage(i, (i.naturalWidth - n) / 2, (i.naturalHeight - n) / 2, n, n, 0, 0, 256, 256); return c.toDataURL('image/jpeg', .88);
  } finally { URL.revokeObjectURL(src); }
}
// The stars and folder colours of a user are in files that carry the user's name: they follow.
async function rename(from, to, pw) {
  const self = from === X.me.username, u = self ? X.me : (await api('GET', 'users', { username: from })); await sure('POST', 'users/rename', { username: from }, { username: to }, pw);
  const s = u.scopes?.find(x => x.name === X.SRC), dir = s && ((self ? '' : s.scope || '').replace(/\/$/, '') + '/.files/'); if (self) X.me.username = to;
  if (!dir) return; const have = await api('GET', 'resources', { path: dir, source: X.SRC }).then(r => (r.files || []).map(f => f.name)).catch(() => []), file = (k, n) => `${k}-${encodeURIComponent(n)}.json`;
  for (const k of ['starred', 'colors']) if (have.includes(file(k, from))) await api('PATCH', 'resources', {}, { action: 'rename', overwrite: true, items: [{ fromSource: X.SRC, fromPath: dir + file(k, from), toSource: X.SRC, toPath: dir + file(k, to) }] }).catch(() => {});
}

/* ---- preferences: kept in this browser ---- */
DRAW.preferences = async () => {
  const p = X.prefs, yes = (t, name, on, note) => check(t, name, on, note), group = (t, x) => `<h2>${t}</h2><div class="card"><div class="sf">${x}</div></div>`;
  return [head('Preferences', 'They apply to this browser only.') +
    group('Appearance', pick('Theme', 'theme', p.theme || '', [['', X.cfg.site?.theme ? `Same as the site (${X.cfg.site.theme})` : 'Same as this device'], ['light', 'Light'], ['dark', 'Dark']])) +
    group('Files', pick('Open on', 'start', p.start || 'home', [['home', 'Home'], ['files', 'My files'], ['recent', 'Recent'], ['starred', 'Starred']]) + pick('Show files as', 'mode', X.S.mode, [['grid', 'Grid'], ['list', 'List']]) + yes('Open with a single click', 'single', p.single) + yes('Show a preview of each file', 'thumbs', p.thumbs !== false) + yes('Show hidden files', 'hidden', X.me.showHidden, 'Names that start with a dot. On all your devices.') + yes('Play videos and music as soon as they open', 'autoplay', p.autoplay !== false)) +
    group('Uploads', pick('Files sent at the same time', 'parallel', p.parallel || 2, [1, 2, 3, 4, 6, 8].map(n => [n, n])) + pick('Size of each piece', 'piece', p.piece || 10, [[5, '5 MB'], [10, '10 MB'], [50, '50 MB'], [90, '90 MB'], [250, '250 MB']]) + '<p class="dim">Large files are sent in pieces, and continue after a lost connection. Larger pieces are faster on a good network.</p>') +
    (X.installed() ? '' : `<h2>App</h2>` + card(row('Install the app', 'Its own window and icon, on a computer or a phone', small('install', 'Install')))), () => {
    click({ install: () => X.install() }); box.onchange = e => { const { name, value, type, checked } = e.target; if (name === 'hidden') return X.showHidden(checked).then(() => X.toast('Saved'), x => { e.target.checked = !checked; X.fail(x); }); if (name === 'mode') { X.S.mode = value; X.keep(true); } else X.setPref(name, type === 'checkbox' ? checked : value); X.toast('Saved'); };
  }];
};

/* ---- access keys ---- */
DRAW.keys = async () => {
  const l = await api('GET', 'auth/token/list').catch(e => { if (e.status === 404) return []; throw e; });
  return [head('Access keys', 'For programs that read or change your files with your rights. Treat a key like a password.', add('New key')) + (l.length ? card(l.map(k => row(h(k.name), k.expiresAt * 1000 < Date.now() ? 'Expired' : k.expiresAt * 1000 > Date.now() + 50 * 31557600e3 ? 'No end date' : 'Until ' + X.day(k.expiresAt * 1000, 1), more(k.name, k.name))).join('')) : none('key', 'No access keys', 'You only need one to connect another program.')), () => {
    click({ add: () => form('New access key', field('What is it for?', 'name', '', 'required') + pick('It works', 'days', 365, [[30, 'for 30 days'], [365, 'for 1 year'], [3650, 'for 10 years'], [36500, 'without an end date']]), 'Create', async v => { const r = await sure('POST', 'auth/token', { name: v.name, days: v.days }); again(); setTimeout(() => keyDone(r.token)); }) });
    menus(n => [['copy', 'Copy the key', () => copy(l.find(k => k.name === n).token)], 0, ['trash', 'Delete', () => form(`Delete ${h(n)}?`, '<p>Programs that use this key will stop working.</p>', 'Delete', async () => { await sure('DELETE', 'auth/token', { name: n }); again(); return 'Key deleted'; }, 1)]]);
  }];
};
/* ---- WebDAV ---- */
DRAW.webdav = async () => {
  const admin = X.me.permissions?.admin, d = await api('GET', 'dav', admin ? { all: 'true' } : {}), l = d.passwords, address = d.url + encodeURIComponent(X.SRC) + '/', others = l.some(p => p.username !== X.me.username);
  const life = p => p.expires ? (p.expires * 1000 < Date.now() ? '<strong class="no">Expired</strong>' : 'Until ' + X.day(p.expires * 1000, 1)) : 'No end date';
  const add1 = () => form('New WebDAV password', field('What is it for?', 'name', '', 'placeholder="My laptop" maxlength="60" required') + pick('It works', 'days', 0, [[0, 'without an end date'], [30, 'for 30 days'], [365, 'for 1 year']]) + pick('It can', 'readOnly', '', [['', 'read and change files'], ['1', 'only read files']]) + dirField('/'), 'Create', async v => { const path = await dirPath(v.path), r = await sure('POST', 'dav/passwords', {}, { name: v.name, days: +v.days, readOnly: !!v.readOnly, folder: path === '/' ? '' : path }); again(); setTimeout(() => done(r)); });
  const done = r => { const x = X.dialog(`<h3>Your WebDAV password</h3><p>It is shown only once. Type it in the program with this address and user name.</p>${[['Address', address], ['User name', r.username], ['Password', r.password]].map(([t, v]) => `<label><span>${t}</span></label><div class="url"><input type="text" readonly value="${h(v)}" aria-label="${t}"><button type="button" class="pill o" data-cp>Copy</button></div>`).join('')}<footer><button class="pill f">Done</button></footer>`, () => {}); x.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => copy(b.previousElementSibling.value, b)); };
  return [head('WebDAV', 'Opens your files as a disk in Finder, Windows Explorer, a phone or another program.', d.enabled ? add('New password') : '') +
    (admin ? card(`<div class="sf">${check('WebDAV is on', 'on', d.enabled, 'Each program connects with its own password, with the rights of its user.')}</div>`) : '') +
    (!d.enabled ? (admin ? '' : none('cable', 'WebDAV is turned off', 'An administrator can turn it on.')) : card(row('Address', `<code>${h(address)}</code>`, small('address', 'Copy')) + row('User name', h(X.me.username)) + row('Password', 'One of the passwords below, not the one of your account'), 'Connection') +
      (l.length ? card(l.map(p => row(h(p.name), `${life(p)} · ${p.readOnly ? 'read only' : 'read and change'}<small>${others ? h(p.username || 'Deleted account') + ' · ' : ''}${h(p.folder || 'All files')} · ${p.lastUsed ? 'used ' + X.day(p.lastUsed * 1000) : 'never used'}</small>`, more(p.id, p.name))).join(''), 'Passwords') : `<h2>Passwords</h2><p class="dim">No password yet. Create one for each program or device: you can then remove one without touching the others.</p>`) +
      `<h2>How to connect</h2><ul class="steps"><li><b>Mac:</b> in Finder, Go, then Connect to Server.</li><li><b>Windows:</b> in This PC, Map network drive.</li><li><b>iPhone, Android and other programs:</b> choose WebDAV, then type the address, the user name and the password.</li></ul>`), () => {
    click({ add: add1, address: b => copy(address, b) }); box.onchange = async e => { if (e.target.name !== 'on') return; const on = e.target.checked; try { await sure('PUT', 'dav', {}, { enabled: on }); X.toast(on ? 'WebDAV is on' : 'WebDAV is off'); again(); } catch (x) { e.target.checked = !on; X.fail(x); } };
    menus(id => { const p = l.find(x => x.id === id); return [['trash', 'Delete', () => form(`Delete ${h(p.name)}?`, '<p>The program that uses this password will no longer connect.</p>', 'Delete', async () => { await sure('DELETE', 'dav/passwords', { id }); again(); return 'Password deleted'; }, 1)]]; });
  }];
};

/* ---- name and appearance of the site ---- */
const ACCENTS = { '#0b5fc4': 'Blue', '#00796b': 'Teal', '#2e7d32': 'Green', '#b26a00': 'Amber', '#d1491b': 'Orange', '#c2263f': 'Red', '#b8327a': 'Pink', '#7a43c9': 'Purple', '#4355c7': 'Indigo', '#4a5663': 'Gray' };
async function picture(src, plain) {   // any picture becomes a square PNG; ours is drawn with the color of the site
  const i = new Image(); i.src = src; await i.decode().catch(() => { throw new Error('This picture cannot be read. Try a PNG, JPEG or SVG.'); });
  const c = document.createElement('canvas'), g = c.getContext('2d'), w = i.naturalWidth || 512, t = i.naturalHeight || 512, k = 512 / Math.max(w, t); c.width = c.height = 512; g.imageSmoothingQuality = 'high'; g.drawImage(i, (512 - w * k) / 2, (512 - t * k) / 2, w * k, t * k); return c.toDataURL('image/png');
}
const drawn = accent => { const v = window.filesAccent(accent); return picture('data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 34 34"><rect x="3" y="9" width="28" height="20" rx="5" fill="${v['--logo1'] || '#0b5fc4'}"/><path d="M3 13V9a4 4 0 0 1 4-4h6l4 4h10a4 4 0 0 1 4 4z" fill="${v['--logo2'] || '#5aa7f5'}"/><circle cx="25" cy="23" r="2" fill="#fff"/><path d="M9 23h9" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`)); };
DRAW.site = async () => {
  const s = await api('GET', 'settings/site'), v = { accent: s.accent || '#0b5fc4', theme: s.theme, custom: s.customIcon || !!X.cfg.site?.customIcon, icon: '' }, before = v.accent;
  const dots = () => Object.entries(ACCENTS).map(([c, t]) => `<button type="button" class="sw" data-c="${c}" style="--c:${c}" title="${t}" aria-label="${t}" aria-pressed="${v.accent === c}">${v.accent === c ? I('check') : ''}</button>`).join('') + `<label class="own" title="Another color">${ACCENTS[v.accent] ? '' : I('check')}<input type="color" name="own" value="${v.accent}" aria-label="Another color"></label>`;
  const icon = () => v.icon ? `<img src="${v.icon}" alt="">` : v.custom ? X.logo() : `<svg viewBox="0 0 34 34"><rect x="3" y="9" width="28" height="20" rx="5" fill="var(--logo1,#0b5fc4)"/><path d="M3 13V9a4 4 0 0 1 4-4h6l4 4h10a4 4 0 0 1 4 4z" fill="var(--logo2,#5aa7f5)"/><circle cx="25" cy="23" r="2" fill="#fff"/><path d="M9 23h9" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`;
  return [head('Appearance', 'Name, color and icon, for everyone who uses this site.') + card(`<div class="sf">${field('Name', 'name', s.name, 'maxlength="40" required')}${field('Description', 'description', s.description, 'maxlength="200"')}</div>`) +
    card(`<div class="sf"><p class="dim">Buttons, selection and icon use this color. It is adjusted by itself so that text stays readable, in light and in dark.</p><div class="dots">${dots()}</div></div>`, 'Color') +
    card(`<div class="sf">${pick('For people who did not choose', 'theme', s.theme, [['', 'Same as their device'], ['light', 'Light'], ['dark', 'Dark']])}<p class="dim">Each person can choose light or dark for themselves in the menu of their account.</p></div>`, 'Light or dark') +
    card(`<div class="sf"><div class="icn"><i class="logo">${icon()}</i><button class="pill o" data-do="pic">Choose a picture</button><button class="pill" data-do="folder" ${v.custom ? '' : 'hidden'}>Use the folder</button></div><p class="dim" style="margin-top:14px">Shown in the tab of the browser, on the sign-in page and as the icon of the installed app. A square picture of 512 pixels is ideal.</p><input type="file" id="ico" accept="image/*" hidden></div>`, 'Icon') +
    '<p class="foot"><button class="pill f" data-do="save">Save</button></p>', () => {
    const show = () => { window.filesLook({ accent: v.accent === '#0b5fc4' ? '' : v.accent, theme: v.theme }); box.querySelector('.dots').innerHTML = dots(); box.querySelector('.icn .logo').innerHTML = icon(); box.querySelector('[data-do=folder]').hidden = !v.custom; };
    const val = n => box.querySelector(`[name=${n}]`).value.trim();
    click({ pic: () => box.querySelector('#ico').click(), folder: () => { v.custom = false; v.icon = ''; v.redraw = true; show(); }, save: async b => { b.disabled = true; try {
      const accent = v.accent === '#0b5fc4' ? '' : v.accent, icon = v.icon || (!v.custom && (v.redraw || v.accent !== before) ? await drawn(accent) : undefined), r = await sure('PUT', 'settings/site', {}, { name: val('name'), description: val('description'), accent, theme: v.theme, customIcon: v.custom, ...(icon ? { icon } : {}) });
      X.cfg.name = r.name; X.cfg.site = { accent: r.accent, theme: r.theme, v: r.version, customIcon: r.customIcon }; document.title = r.name; document.querySelector('link[rel=icon]').href = `${X.BASE}public/static/icons/pwa-icon-192.png?v=${r.version}`; await again(); X.toast('Saved for everyone'); } catch (e) { X.fail(e); b.disabled = false; } } });
    box.querySelector('.dots').onclick = e => { const c = e.target.closest('[data-c]')?.dataset.c; if (c) { v.accent = c; show(); } };
    box.oninput = e => { if (e.target.name === 'own') { v.accent = e.target.value; window.filesLook({ accent: v.accent, theme: v.theme }); } }; box.onchange = async e => { const t = e.target; if (t.name === 'own') show(); if (t.name === 'theme') { v.theme = t.value; show(); } if (t.id === 'ico' && t.files[0]) { const u = URL.createObjectURL(t.files[0]); try { v.icon = await picture(u); v.custom = true; show(); } catch (x) { X.fail(x); } URL.revokeObjectURL(u); t.value = ''; } };
  }];
};

const keyDone = t => { const d = X.dialog(`<h3>Your new key</h3><div class="url"><input type="text" readonly value="${h(t)}" aria-label="Key"><button type="button" class="pill f" id="cp">Copy</button></div><footer><button class="pill">Done</button></footer>`, () => {}); d.querySelector('#cp').onclick = e => copy(t, e.target); };

/* ---- shared links ---- */
DRAW.links = async () => {
  const [list, def] = await Promise.all([api('GET', 'share/list'), api('GET', 'settings/share-defaults')]), all = list.sort((a, b) => a.path.localeCompare(b.path)), admin = X.me.permissions?.admin;
  const can1 = s => s.shareType === 'upload' ? 'Send files only' : s.allowModify ? 'Edit' : s.allowCreate ? 'View and add' : s.disableDownload ? 'View only' : 'View and download';
  const change = async s => { const name = X.base(s.path), dir = X.up1(s.path); let f = X.find1(s.path) || X.find1(s.path + '/'); if (!f) { await X.list(dir).catch(() => {}); f = X.find1(s.path) || X.find1(s.path + '/'); } X.share(f || { id: s.path, name: name || 'My files', kind: '', parent: dir }); };
  return [head('Shared links', admin ? 'Every link that opens files without an account, whoever made it.' : 'Your links that open files without an account.') + (all.length ? card(all.map(s => row(h(X.base(s.path) || 'My files'), `${h(X.up1(s.path))}<small>${s.expire ? (s.expire * 1000 < Date.now() ? 'Expired' : 'Until ' + X.day(s.expire * 1000, 1)) : 'No end date'}${' · ' + can1(s)}${s.hasPassword ? ' · password' : ''}${s.downloadsLimit ? ` · ${s.downloads || 0} of ${s.downloadsLimit} downloads` : ''}${admin ? ' · by ' + h(s.username) : ''}${s.pathExists === false ? ' · the file no longer exists' : ''}</small>`, more(s.hash, s.path))).join('')) : none('link', 'No shared links', 'Right-click a file, then Share, to make one.')) + (admin ? card(`<div class="sf">${check('Only people who have an account can open links', 'known', def.values?.disableAnonymous && def.enforced?.disableAnonymous, 'Applies to every new link, whoever makes it.')}</div>`, 'New links') : ''), () => { box.onchange = async e => { const on = e.target.checked; try { await sure('PATCH', 'settings/share-defaults', {}, { disableAnonymous: on, enforced: { disableAnonymous: on } }); X.toast('Saved for new links'); } catch (x) { e.target.checked = !on; X.fail(x); } }; menus(k => {
    const s = all.find(x => x.hash === k); return [s.pathExists !== false && s.source === X.SRC && ['edit', 'Change', () => change(s)], ['open', 'Open the link', () => window.open(s.shareURL, '_blank', 'noopener')], ['link', 'Copy the link', () => copy(s.shareURL)], 0, ['trash', 'Stop sharing', () => form('Stop sharing?', `<p>The link to ${h(X.base(s.path))} will no longer work.</p>`, 'Stop sharing', async () => { await sure('DELETE', 'share', { hash: k }); again(); return 'Link removed'; }, 1)]];
  }); }];
};

/* ---- users ---- */
const RIGHTS = [['view', 'See the files'], ['download', 'Download'], ['create', 'Add files and folders'], ['modify', 'Rename, move and edit'], ['delete', 'Delete forever']];
const everyone = async () => Promise.all([api('GET', 'users'), profiles(), api('GET', 'access/groups', { members: 'true' })]).then(([u, p, g]) => ({ users: u.filter(x => x.username !== 'anonymous'), p, groups: g.groups || [], members: g.members || {} }));
DRAW.users = async () => {
  const { users, p, groups, members } = await everyone(), [src, def] = await Promise.all([api('GET', 'settings/source'), api('GET', 'settings/user-defaults')]), of = n => users.find(u => u.username === n), kinds = { proxy: 'Proxy', oidc: 'OpenID', ldap: 'LDAP', jwt: 'JWT' };
  const place = u => { const s = u.scopes?.find(x => x.name === X.SRC); return !s ? 'No files' : !s.scope || s.scope === '/' ? 'All files' : s.scope; };
  return [head('Users', users.length === 1 ? '1 account' : `${users.length} accounts`, add('Add a user')) + card(users.map(u => `<div class="sr ur" data-user="${h(u.username)}">${avatar(u.username, p[u.username])}<b>${h(p[u.username]?.name || u.username)}<small>${h(u.username)}${u.username === X.me.username ? ' · you' : ''}</small></b><span>${u.permissions?.admin ? 'Administrator' : 'User'}<small>${h(place(u))}${kinds[u.loginMethod] ? ' · ' + kinds[u.loginMethod] : ''}${u.otpEnabled ? ' · two-step' : ''}</small></span>${more(u.username, u.username)}</div>`).join('')) +
    card(`<div class="sf"><p class="dim">What a new account can do. You can change it for each user.</p>${RIGHTS.map(([k, t]) => check(t, 'd-' + k, src.defaultPermissions?.[k])).join('')}${check('Share with a link', 'd-share', def.values?.account?.permissions?.share)}${check('Connect other programs', 'd-api', def.values?.account?.permissions?.api, 'WebDAV passwords and access keys')}</div>`, 'New accounts'), () => {
    const edit = n => userForm(of(n), p[n] || {}, groups, members, src.defaultPermissions || {}, def.values?.account?.permissions || {});
    click({ add: () => edit() }); box.addEventListener('dblclick', e => { const r = e.target.closest('[data-user]'); if (r) edit(r.dataset.user); });
    box.onchange = async e => { const k = e.target.name?.slice(2), on = e.target.checked; try { await (k === 'share' || k === 'api' ? sure('PATCH', 'settings/user-defaults', {}, { account: { permissions: { [k]: on } } }) : sure('PATCH', 'settings/source', {}, { defaultPermissions: { [k]: on } })); X.toast('Saved for new accounts'); } catch (x) { e.target.checked = !on; X.fail(x); } };
    menus(n => { const u = of(n), self = n === X.me.username, own = u.loginMethod === 'password'; return [['edit', 'Edit', () => edit(n)], own && ['user', 'Change the user name', () => form('Change the user name', field('User name', 'name', n, 'autocapitalize="none" required') + mine(), 'Save', async v => { if (v.name !== n) await rename(n, v.name, v.actor); again(); X.paintMe(); return `${n} is now ${v.name}`; })],
      own && ['key', 'New password', () => form(`New password for ${h(n)}`, secret('New password', 'next') + secret('New password, again', 'again') + (self ? '' : check('Ask for a new one at the next sign-in', 'renew', true)) + mine(), 'Save', async v => { twice(v); await patchUser(n, { password: v.next, ...(self ? {} : { requirePasswordChange: v.renew }) }, v.actor); return 'Password changed'; })],
      u.otpEnabled && ['lock', 'Turn off two-step verification', () => form('Turn off two-step verification?', `<p>For someone who lost their phone. ${h(n)} can turn it on again.</p>` + mine(), 'Turn off', async v => { await patchUser(n, { otpEnabled: false }, v.actor); if (self) X.me.otpEnabled = false; again(); return 'Two-step verification is off'; }, 1)],
      !self && 0, !self && ['trash', 'Delete the account', () => form(`Delete ${h(n)}?`, `<p>This account can no longer sign in, and its links stop working. The files stay on the server.</p>` + mine(), 'Delete', async v => { await sure('DELETE', 'users', { username: n }, undefined, v.actor); again(); return `${n} deleted`; }, 1)]].filter(x => x !== false && x !== undefined); });
  }];
};
function userForm(u, p, groups, members, def, acc) {
  const isNew = !u, self = u?.username === X.me.username, s = u?.scopes?.find(x => x.name === X.SRC), r = isNew ? def : s?.permissions || {}, perm = u?.permissions || acc, inG = g => (members[g] || []).includes(u?.username), dirs = [...X.tree.entries()].flatMap(([d, l]) => l.map(n => d + n)).sort().slice(0, 300);
  form(isNew ? 'Add a user' : `Edit ${h(u.username)}`, (isNew ? field('User name', 'username', '', 'autocapitalize="none" required') + secret('Password', 'next', 'autocomplete="new-password" required') + check('Ask for a new password at the first sign-in', 'renew', true) : '') + field('Name', 'name', p.name || '', 'maxlength="80"') +
    `<fieldset><legend>Role</legend>${check('Administrator', 'admin', perm.admin, 'Manages users and settings', self ? 'disabled' : '')}${check('Share with a link', 'share', perm.share)}${check('Connect other programs', 'api', perm.api, 'WebDAV passwords and access keys')}</fieldset>
    <fieldset><legend>Files</legend><label><span>Folder this user sees</span><input type="text" name="scope" value="${h(isNew ? '/' : s ? s.scope || '/' : '')}" list="dirs" autocomplete="off" placeholder="No files" ${self ? 'readonly' : ''}><datalist id="dirs">${dirs.map(d => `<option value="${h(d)}">`).join('')}</datalist></label><p class="dim">/ means all files. A folder that does not exist is created.</p>${field('Space limit, in GB (0 = no limit)', 'gb', (s?.quota?.limitBytes || 0) / GB, 'inputmode="decimal"')}${RIGHTS.map(([k, t]) => check(t, 'r-' + k, r[k])).join('')}</fieldset>` +
    (groups.length ? `<fieldset><legend>Groups</legend>${groups.map((g, i) => check(h(g), 'g-' + i, inG(g))).join('')}</fieldset>` : '') + (isNew ? '' : `<fieldset><legend>Restrictions</legend>${check('The user cannot change their user name or password', 'lockPassword', u.lockPassword, '', perm.admin ? 'disabled' : '')}</fieldset>`) + mine(), isNew ? 'Add' : 'Save', async v => {
    const name = isNew ? v.username : u.username, scope = v.scope && ('/' + v.scope.replace(/^\/+|\/+$/g, '')); if (scope?.split('/').some(x => x === '..' || x.startsWith('.'))) throw new Error('This folder name cannot be used');
    if (scope && scope !== '/' && scope !== s?.scope) { let at = '/'; for (const n of scope.split('/').filter(Boolean)) { at += n + '/'; await X.folder(at); } }
    const room = Math.round(parseFloat(v.gb.replace(',', '.') || '0') * GB); if (!(room >= 0)) throw new Error('Type the space limit as a number');
    const scopes = [...(u?.scopes || []).filter(x => x.name !== X.SRC), ...(scope ? [{ ...s, name: X.SRC, scope, quota: room ? { meter: 'index_scope', ...s?.quota, limitBytes: room } : undefined, permissions: Object.fromEntries(RIGHTS.map(([k]) => [k, v['r-' + k]])) }] : [])];
    const permissions = { ...perm, admin: self ? true : v.admin, share: v.share, api: v.api };
    if (isNew) await sure('POST', 'users', {}, { which: [], data: { username: name, password: v.next, loginMethod: 'password', requirePasswordChange: v.renew, permissions, scopes } }, v.actor);
    else await patchUser(name, { permissions, scopes, lockPassword: v.lockPassword }, v.actor);
    // The account is saved: what follows does not need the password.
    try { if (v.name !== (p.name || '')) await sure('PATCH', 'users/profile', { username: name }, { name: v.name }); if (groups.length) await sure('PUT', 'access/user-groups', {}, { user: name, groups: groups.filter((g, i) => v['g-' + i]) }); } catch (e) { again(); return `${name} is saved, except the name or groups: ${e.message}`; }
    if (self) { Object.assign(X.me, { permissions, scopes }); } again(); return isNew ? `${name} added` : `${name} saved`;
  });
}

/* ---- groups ---- */
DRAW.groups = async () => {
  const { users, p, groups, members } = await everyone(), label = n => h(p[n]?.name || n);
  const edit = g => form(g ? `Edit ${h(g)}` : 'New group', (g ? '' : field('Name of the group', 'group', '', 'required')) + `<fieldset><legend>Members</legend>${users.map((u, i) => check(label(u.username), 'm-' + i, (members[g] || []).includes(u.username))).join('')}</fieldset>`, g ? 'Save' : 'Create', async v => { await sure('PUT', 'access/group', {}, { group: g || v.group, create: !g, members: users.filter((u, i) => v['m-' + i]).map(u => u.username) }); again(); return `${g || v.group} saved`; });
  return [head('Groups', 'Give or refuse a folder to several people at once.', add('New group')) + (groups.length ? card(groups.map(g => row(h(g), (members[g] || []).map(label).join(', ') || '<i>No members</i>', more(g, g))).join('')) : none('group', 'No groups', 'A family or a team, for example.')), () => {
    click({ add: () => edit() }); menus(g => [['edit', 'Edit', () => edit(g)], 0, ['trash', 'Delete', () => form(`Delete ${h(g)}?`, '<p>The members keep their accounts. The access rules of this group are removed.</p>', 'Delete', async () => { await sure('DELETE', 'access/group', { group: g }); again(); return `${g} deleted`; }, 1)]]);
  }];
};

/* ---- folder access ---- */
// The engine gives these paths in lower case: the real names are read from the folders.
async function realPath(p) { let at = '/'; for (const n of p.split('/').filter(Boolean)) { if (!X.tree.has(at)) await X.list(at).catch(() => {}); at += ((X.tree.get(at) || []).find(x => x.toLowerCase() === n.toLowerCase()) || n) + '/'; } return at; }
const dirField = v => { const dirs = [...X.tree.entries()].flatMap(([d, l]) => l.map(n => d + n)).sort().slice(0, 300); return `<label><span>Folder</span><input type="text" name="path" value="${h(v)}" list="dirs" autocomplete="off" required placeholder="/Documents"><datalist id="dirs">${dirs.map(d => `<option value="${h(d)}">`).join('')}</datalist></label>`; };
const dirPath = async v => { const p = '/' + v.replace(/^\/+|\/+$/g, '') + '/'; if (p !== '//') await X.list(p).catch(() => { throw new Error('This folder does not exist'); }); return p === '//' ? '/' : p; };
DRAW.access = async () => {
  const [rules, { users, p, groups }] = await Promise.all([api('GET', 'access', { source: X.SRC }), everyone()]), l = []; if (!X.tree.has('/')) await X.list('/').catch(() => {});
  for (const [path, r] of Object.entries(rules || {})) { const real = await realPath(path), put = (allow, cat, v) => l.push({ path, real, allow, cat, v }); if (r.denyAll) put(false, 'all', ''); for (const [a, k] of [[true, 'allow'], [false, 'deny']]) { (r[k]?.users || []).forEach(v => put(a, 'user', v)); (r[k]?.groups || []).forEach(v => put(a, 'group', v)); } }
  l.sort((a, b) => a.real.localeCompare(b.real)); const who = r => r.cat === 'all' ? 'Everyone' : r.cat === 'group' ? `${h(r.v)}<small>Group</small>` : h(p[r.v]?.name || r.v);
  return [head('Folder access', 'Close a folder to some people. Without a rule, a user sees everything in their own folder.', add('Add a rule')) + (l.length ? card(l.map((r, i) => row(h(r.real), `<strong class="${r.allow ? 'yes' : 'no'}">${r.allow ? 'Allowed' : 'Refused'}</strong> ${who(r)}`, `<button class="ib" data-do="del" data-i="${i}" aria-label="Delete this rule" title="Delete this rule">${I('trash')}</button>`)).join('')) : none('lock', 'No rules', 'Everyone sees everything in their own folder.')), () => click({
    add: () => form('Add a rule', dirField('') + pick('Who', 'who', 'all:', [['all:', 'Everyone'], ...groups.map(g => ['group:' + g, 'Group: ' + g]), ...users.map(u => ['user:' + u.username, p[u.username]?.name || u.username])]) + pick('Access', 'allow', '', [['', 'Refused'], ['1', 'Allowed']]) + '<p class="dim">To keep a folder for a few people: refuse it to everyone, then add a rule that allows each of them.</p>', 'Add', async v => { const [cat, ...n] = v.who.split(':'); if (cat === 'all' && v.allow) throw new Error('A folder is already open to everyone without a rule'); const path = await dirPath(v.path); await sure('POST', 'access', { source: X.SRC, path }, { allow: !!v.allow, ruleCategory: cat, value: n.join(':') }); again(); return 'Rule added'; }),
    del: b => { const r = l[b.dataset.i]; form('Delete this rule?', `<p>${h(r.real)}: ${r.allow ? 'allowed' : 'refused'} for ${r.cat === 'all' ? 'everyone' : h(r.v)}.</p>`, 'Delete', async () => { await sure('DELETE', 'access', { source: X.SRC, path: r.path, ruleType: r.allow ? 'allow' : 'deny', ruleCategory: r.cat, value: r.v }); again(); return 'Rule deleted'; }, 1); }
  })];
};

/* ---- storage ---- */
const bar = (a, b) => `<div class="bar"><i style="width:${Math.min(100, 100 * a / (b || 1))}%"></i></div>`, GB = 1e9;
DRAW.storage = async () => {
  const [src, quotas] = await Promise.all([api('GET', 'settings/sources'), api('GET', 'quotas', { source: X.SRC }).then(l => l || [])]);
  const edit = q => form(q ? `Limit of ${h(q.path)}` : 'Limit a folder', (q ? '' : dirField('')) + field('Limit, in GB', 'gb', q ? q.limitBytes / GB : '10', 'inputmode="decimal" required'), 'Save', async v => { const n = Math.round(parseFloat(v.gb.replace(',', '.')) * GB); if (!(n > 0)) throw new Error('Type a number of gigabytes'); const path = q ? q.path : await dirPath(v.path); await sure(q ? 'PATCH' : 'POST', 'quotas', q ? { source: X.SRC, path } : {}, { source: X.SRC, path, limitBytes: n }); again(); return 'Limit saved'; });
  return [head('Storage') + Object.values(src).map(s => { const used = s.usedAlt || s.used; return card(`<div class="sf"><p class="big">${X.size(used)} <span>of ${X.size(s.total)} used</span></p>${bar(used, s.total)}</div>${row('Content', `${(s.numFiles || 0).toLocaleString('en-GB')} files in ${(s.numDirs || 0).toLocaleString('en-GB')} folders`)}${row('Last check', s.lastScanned ? X.day(Date.parse(s.lastScanned), 1) : 'Not yet')}${s.readOnly ? row('Mode', 'Read only') : ''}`, h(s.name)); }).join('') +
    `<div class="sh sub"><div><h2>Folder limits</h2></div><button class="pill o" data-do="add">${I('plus')}Limit a folder</button></div>` + (quotas.length ? card(quotas.map(q => row(h(q.path), `${X.size(q.usedBytes || 0)} of ${X.size(q.limitBytes)}${bar(q.usedBytes || 0, q.limitBytes)}`, more(q.path, q.path))).join('')) : '<p class="dim">No folder has a limit.</p>') +
    `<h2>Free some space</h2>` + card(row('Largest files', 'The files that take the most room', small('large', 'Show')) + row('Duplicates', 'The same file kept in several places', small('twins', 'Look for them'))) + '<div id="found"></div>', () => {
    const out = box.querySelector('#found'), line = f => `<div class="sr" data-f="${h(f.id)}"><b>${h(f.name)}</b><span>${X.size(f.size)}<small>${h(f.parent)} · ${X.day(f.mod)}</small></span><button class="ib" data-do="go" title="Show in its folder" aria-label="Show ${h(f.name)} in its folder">${I('drive')}</button><button class="ib" data-do="bin" title="Move to trash" aria-label="Move ${h(f.name)} to trash">${I('trash')}</button></div>`, all = new Map(), keep = l => { l.forEach(f => all.set(f.id, f)); return l; }, of = b => all.get(b.closest('[data-f]').dataset.f);
    const wait = async fn => { out.innerHTML = '<p class="dim foot">Looking…</p>'; try { out.innerHTML = await fn(); out.scrollIntoView({ block: 'nearest' }); } catch (e) { out.innerHTML = `<p class="dim foot">${h(e.status === 503 ? 'The server is reading the folders. Try again in a moment.' : e.message)}</p>`; } };
    click({ add: () => edit(), large: () => wait(async () => { const l = keep((await X.find('', { largest: 'true', limit: 200 })).filter(f => f.kind !== 'folder').sort((a, b) => b.size - a.size).slice(0, 30)); return l.length ? card(l.map(line).join(''), 'Largest files') : '<p class="dim foot">No files.</p>'; }),
      twins: () => wait(async () => { const r = await api('GET', 'tools/duplicate-finder', { source: X.SRC, scope: '/', minSizeMb: 1 }), g = (r.groups || []).map(x => keep(X.items(x.files))).filter(x => x.length > 1).sort((a, b) => b[0].size * b.length - a[0].size * a.length); return (g.length ? `<h2>Duplicates</h2><p class="dim">Files of more than 1 MB that look identical: same size, same beginning and same middle. Keep one of each.</p>` + g.map(l => card(l.map(line).join(''))).join('<br>') : '<p class="dim foot">No duplicates among the files of more than 1 MB.</p>') + (r.incomplete ? '<p class="dim">The search stopped before the end: there may be more.</p>' : ''); }),
      go: b => { const f = of(b); X.goTo('files', f.parent).then(() => X.show(f.id)); }, bin: async b => { const f = of(b); b.disabled = true; try { await X.transferTrash([f]); b.closest('.sr').remove(); X.toast(`${f.name} moved to trash`); } catch (e) { b.disabled = false; X.fail(e); } } }); menus(k => { const q = quotas.find(x => x.path === k); return [['edit', 'Change the limit', () => edit(q)], 0, ['trash', 'Remove the limit', () => form('Remove the limit?', `<p>${h(k)} can use all the free space. No file is deleted.</p>`, 'Remove', async () => { await sure('DELETE', 'quotas', { source: X.SRC, path: k }); again(); return 'Limit removed'; }, 1)]]; });
  }];
};

/* ---- OnlyOffice ---- */
DRAW.office = async () => {
  const o = await api('GET', 'settings/office'), on = !!o.url;
  const fields = () => field('Address, as your browser opens it', 'url', o.url || o.configUrl, 'placeholder="https://office.example.com" inputmode="url" required') + field('Address between the two servers (optional)', 'internalUrl', o.internalUrl, 'placeholder="http://office" inputmode="url"') + secret(o.hasSecret ? 'Secret key (leave empty to keep the current one)' : 'Secret key', 'secret', 'autocomplete="off"') + '<p class="dim">The value of JWT_SECRET in the settings of OnlyOffice.</p>' + check('Open documents without editing', 'viewOnly', o.viewOnly);
  // Two paths to check: from this server, which saves the documents, and from this browser, which shows the editor.
  const test = async v => { const r = await sure('POST', 'settings/office/test', {}, v); if (!r.ok) throw new Error(r.message); await fetch(v.url.replace(/\/+$/, '') + '/healthcheck', { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(8000) }).catch(() => { throw new Error(location.protocol === 'https:' && /^http:/i.test(v.url) ? 'Files is opened with https, so the address of OnlyOffice must start with https too' : `${r.message}, but this browser cannot open ${v.url}`); }); return r.message; };
  const edit = () => { const d = form(on ? 'OnlyOffice connection' : 'Connect OnlyOffice', fields() + `<p><button type="button" class="pill o" id="try">Test the connection</button> <span id="tr" role="status"></span></p>` + mine(), on ? 'Save' : 'Connect', async v => { const r = await sure('PUT', 'settings/office', {}, { url: v.url, internalUrl: v.internalUrl, secret: v.secret, viewOnly: v.viewOnly }, v.actor); X.cfg.onlyOfficeUrl = r.url; again(); return on ? 'Connection saved' : 'OnlyOffice is connected'; }); d.querySelector('#try').onclick = async () => { const f = d.querySelector('form').elements, t = d.querySelector('#tr'); t.className = ''; t.textContent = 'Testing…'; try { t.textContent = await test({ url: f.url.value.trim(), internalUrl: f.internalUrl.value.trim(), secret: f.secret.value }); t.className = 'yes'; } catch (e) { t.textContent = e.message; t.className = 'no'; } }; };
  const off = (config, t, text, b, done) => form(t, `<p>${text}</p>` + mine(), b, async v => { const r = await sure('DELETE', 'settings/office', config ? { config: 'true' } : {}, undefined, v.actor); X.cfg.onlyOfficeUrl = r.url; again(); return done; }, !config);
  const back = o.saved && o.configUrl ? '<p class="foot"><button class="pill" data-do="reset">Go back to the server’s configuration file</button></p>' : '';
  return [head('OnlyOffice', 'Opens and edits documents, spreadsheets and presentations in Files.', on ? '' : add('Connect')) + (on ? card(row('Address', h(o.url)) + row('Between the servers', o.internalUrl ? h(o.internalUrl) : '<i>Same address</i>') + row('Secret key', o.hasSecret ? '••••••••' : '<strong class="no">Missing</strong>') + row('Documents', o.viewOnly ? 'Can be read, not edited' : 'Can be edited') + row('Set in', o.saved ? 'This page' : 'The server’s configuration file') + `<div class="sf acts"><button class="pill o" data-do="test">Test</button><button class="pill o" data-do="add">Edit</button><button class="pill no" data-do="off">Remove</button><span id="ts" role="status"></span></div>`) : none('edit', 'OnlyOffice is not connected', 'Documents can still be seen and downloaded.')) + back, () => click({
    add: edit, off: () => off(false, 'Remove OnlyOffice?', 'Documents can no longer be edited in Files. OnlyOffice itself and your files are not touched.', 'Remove', 'OnlyOffice removed'), reset: () => off(true, 'Use the configuration file?', `Files will use ${h(o.configUrl)} again.`, 'Use it', 'Connection of the configuration file restored'),
    test: async () => { const t = box.querySelector('#ts'); t.className = ''; t.textContent = 'Testing…'; try { t.textContent = await test({ url: o.url, internalUrl: o.internalUrl, secret: '' }); t.className = 'yes'; } catch (e) { t.textContent = e.message; t.className = 'no'; } }
  })];
};

/* ---- activity ---- */
const EVENTS = { login: 'Signed in', logout: 'Signed out', signup: 'Signed up', upload: 'Uploaded', download: 'Downloaded', fileModify: 'Edited', move: 'Moved', rename: 'Renamed', copy: 'Copied', delete: 'Deleted', bulkDelete: 'Deleted several items', archive: 'Made an archive', unarchive: 'Opened an archive', shareCreate: 'Shared', shareUpdate: 'Changed a link', shareDelete: 'Stopped sharing', userCreate: 'Added a user', userUpdate: 'Changed a user', userDelete: 'Deleted a user', accessCreate: 'Added an access rule', accessUpdate: 'Changed an access rule', accessDelete: 'Deleted an access rule', quotaCreate: 'Added a limit', quotaUpdate: 'Changed a limit', quotaDelete: 'Removed a limit', passkeyRegister: 'Added a passkey', passkeyDelete: 'Deleted a passkey', tokenCreate: 'Created an access key', tokenDelete: 'Deleted an access key', duplicateFinder: 'Looked for duplicates' };
const KINDS = { '': 'Everything', 'login,logout,signup': 'Sign-ins', 'upload,fileModify,move,rename,copy,delete,bulkDelete,archive,unarchive': 'Changes to files', download: 'Downloads', 'shareCreate,shareUpdate,shareDelete': 'Shared links', 'userCreate,userUpdate,userDelete,accessCreate,accessUpdate,accessDelete,quotaCreate,quotaUpdate,quotaDelete': 'Administration' };
const log = { username: '', eventType: '', days: 7, page: 1 };
DRAW.activity = async () => {
  const q = () => ({ username: log.username, eventType: log.eventType, from: Math.floor(Date.now() / 1000 - log.days * 86400), page: log.page, limit: 50 }), [{ users, p }, r] = await Promise.all([everyone(), api('GET', 'tools/activity', q())]);
  const what = e => { const d = e.details || {}, own = '.files/', path = e.path || d.path || d.fromPath || '', to = d.toPath || d.destination || ''; if (path.includes(own)) return 'Files, for its own use'; return h(d.targetUsername || [path, to].filter(Boolean).join(' → ') || d.name || d.tokenName || ''); };
  return [head('Activity', 'What happened on this server.', `<a class="pill o" href="${h(X.url('tools/activity/export', { ...q(), page: '' }))}">${I('dl')}Export</a>`) + `<div class="filters">${pick('Who', 'username', log.username, [['', 'Everyone'], ...users.map(u => [u.username, p[u.username]?.name || u.username])])}${pick('What', 'eventType', log.eventType, Object.entries(KINDS))}${pick('When', 'days', log.days, [[1, 'Last 24 hours'], [7, 'Last 7 days'], [30, 'Last 30 days']])}</div>` +
    (r.items.length ? card(r.items.map(e => `<div class="sr lg"><time>${X.day(e.createdAt * 1000)}</time><b>${h(p[e.username]?.name || e.username || 'Someone')}</b><span>${EVENTS[e.eventType] || h(e.eventType)}<small>${what(e)}</small></span></div>`).join('')) + (r.totalPages > 1 ? `<p class="pages">${log.page > 1 ? small('prev', 'Newer') : ''}<span>Page ${r.page} of ${r.totalPages}</span>${log.page < r.totalPages ? small('next', 'Older') : ''}</p>` : '') : none('clock', 'Nothing here', 'Try another period.')), () => {
    box.onchange = e => { log[e.target.name] = e.target.value; log.page = 1; again(); }; const go = n => () => { log.page += n; again().then(() => box.scrollTop = 0); }; click({ prev: go(-1), next: go(1) });
  }];
};

/* ---- system ---- */
DRAW.system = async () => {
  const conf = await api('GET', 'settings/config', {}), v = X.cfg.version || (String(conf).match(/\(v[^)]+\)/) || [''])[0].replace(/[()]/g, '');
  return [head('System') + card(row('Engine', `FileBrowser Quantum ${h(v || '')}`) + row('Documentation for programs', 'Every address of the API, to try from the browser', `<a class="pill o" href="${X.BASE}swagger/index.html" target="_blank" rel="noopener">Open</a>`)) + `<h2>Configuration file</h2><p class="dim">Read when the server starts. What you save in these pages wins over it. Passwords and keys are hidden.</p><pre>${h(conf)}</pre>`];
};
