// The pages that ask who you are: sign-in in all its forms, new password, new account, password of a shared link; and passkeys.
let X;
const u8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), b64 = b => b ? btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : null;
const ready = o => { const list = l => l?.map(c => ({ ...c, id: u8(c.id) })); return { ...o, challenge: u8(o.challenge), ...(o.user ? { user: { ...o.user, id: u8(o.user.id) } } : {}), ...(o.allowCredentials ? { allowCredentials: list(o.allowCredentials) } : {}), ...(o.excludeCredentials ? { excludeCredentials: list(o.excludeCredentials) } : {}) }; };
const packed = c => ({ id: c.id, rawId: b64(c.rawId), type: c.type, response: { clientDataJSON: b64(c.response.clientDataJSON), ...(c.response.attestationObject ? { attestationObject: b64(c.response.attestationObject), transports: c.response.getTransports?.() || [] } : { authenticatorData: b64(c.response.authenticatorData), signature: b64(c.response.signature), userHandle: b64(c.response.userHandle) }) } });
const gave = e => e.name === 'NotAllowedError' ? new Error('The passkey was not used') : e;
export const canKey = () => !!(self.isSecureContext && self.PublicKeyCredential && navigator.credentials);   // only over HTTPS
export const newKey = async (url, send, pw, name) => {   // send(): the caller's way to reach the server
  const o = await send('POST', 'auth/webauthn/begin-register', {}, undefined, pw), c = await navigator.credentials.create({ publicKey: ready(o.publicKey) }).catch(e => { throw e.name === 'InvalidStateError' ? new Error('This device already has a passkey here') : gave(e); });
  return send('POST', 'auth/webauthn/finish-register', { session_id: o.sessionID, name }, packed(c), pw);
};
async function post(path, params, headers = {}, body) {
  const r = await fetch(X.url(path, params), { method: 'POST', credentials: 'same-origin', headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }).catch(() => { throw new Error('The server does not answer'); });
  const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = { message: t }; } if (r.ok) return d;
  throw Object.assign(new Error(r.status === 429 ? 'Too many attempts, wait a few minutes' : d.message || ''), { status: r.status });
}
const field = (t, n, more = '') => `<label>${t}<input name="${n}" ${more}></label>`, pass = (t, n, how = 'new-password') => field(t, n, `type="password" autocomplete="${how}" required`);
function page(title, body, button, fn, side = '') {
  const { h } = X; document.getElementById('sign')?.remove(); const d = document.createElement('div'); d.id = 'sign'; document.title = X.cfg.name;
  d.innerHTML = `<form><i class="logo">${X.logo()}</i><h1>${h(title)}</h1>${body}<p role="alert"></p><footer>${side || '<span></span>'}${button ? `<button class="pill f">${button}</button>` : ''}</footer></form>`; document.body.append(d); d.querySelector('input')?.focus();
  const f = d.querySelector('form'), p = d.querySelector('[role=alert]'), b = f.querySelector('.f');
  f.onsubmit = async e => { e.preventDefault(); if (!b || b.disabled) return; b.disabled = true; p.textContent = ''; try { await fn(Object.fromEntries([...f.elements].filter(x => x.name).map(x => [x.name, x.type === 'password' ? x.value : x.value.trim()])), f, p); } catch (x) { p.textContent = x.message || 'Something went wrong'; } b.disabled = false; }; return d;
}
// Back to the page that was asked for, never to another site.
function target() { const q = new URLSearchParams(location.search).get('redirect'), at = location.pathname + location.search, on = location.pathname === X.BASE + 'login'; if (!on) return at; try { const u = new URL(q || X.BASE, location.origin); return u.origin === location.origin && u.pathname !== X.BASE + 'login' && u.pathname.startsWith(X.BASE) ? u.pathname + u.search : X.BASE; } catch { return X.BASE; } }
const enter = () => { const t = target(); if (t === location.pathname + location.search) location.reload(); else location.replace(t); };

export function signIn(ctx) {
  X = ctx; const { cfg, BASE, h } = X, oidc = cfg.oidcAvailable ? BASE + 'api/auth/oidc/login?redirect=' + encodeURIComponent(target()) : '', typed = cfg.passwordAvailable || cfg.ldapAvailable;
  if (!typed) { if (oidc && !new URLSearchParams(location.search).has('stay')) return void location.replace(oidc); return void page(`Sign in to ${cfg.name}`, oidc ? `<p><a class="pill f" href="${h(oidc)}">${h(cfg.oidcLoginButtonText || 'Continue')}</a></p>` : '<p>Sign in through the service that gives access to this site.</p>', ''); }
  const d = page(`Sign in to ${cfg.name}`, field('User name', 'username', 'autocomplete="username" autocapitalize="none" spellcheck="false" required') + pass('Password', 'password', 'current-password') + `<label id="otp" hidden>Code from your app<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8"></label>`, 'Sign in', async (v, f, p) => {
    const auth = { 'X-Password': encodeURIComponent(v.password), ...(v.code ? { 'X-Secret': v.code.replace(/\s/g, '') } : {}) };
    try { await post('auth/login', { username: v.username }, auth); return enter(); } catch (e) {
      const m = e.message;
      if (/password change is required/i.test(m)) return renew(v, auth);
      if (/not configured|authentication is enforced/i.test(m) && /otp/i.test(m)) return firstCode(v);
      if (/otp|totp|2fa/i.test(m)) { d.querySelector('#otp').hidden = false; f.code.focus(); p.textContent = v.code ? 'This code is not the right one' : 'Type the code given by your app'; return; }
      throw e.status === 429 || !e.status ? e : new Error('Wrong user name or password');
    }
  }, cfg.signup ? '<button type="button" class="pill" id="su">Create an account</button>' : '');
  if (oidc) d.querySelector('form').insertAdjacentHTML('beforeend', `<p class="or"><a class="pill o" href="${h(oidc)}">${h(cfg.oidcLoginButtonText || 'Sign in another way')}</a></p>`);
  if (cfg.passkeyAvailable && canKey()) {
    d.querySelector('form').insertAdjacentHTML('beforeend', `<p class="or"><button type="button" class="pill o" id="pk">${h(cfg.passkeyLoginButtonText || 'Sign in with a passkey')}</button></p>`);
    const k = d.querySelector('#pk'), p = d.querySelector('[role=alert]');
    k.onclick = async () => { k.disabled = true; p.textContent = ''; try { await withKey(); } catch (e) { p.textContent = e.message; } k.disabled = false; };
  }
  const su = d.querySelector('#su'); if (su) su.onclick = signUp;
}
async function withKey() {
  const o = await post('auth/webauthn/begin-login'), c = await navigator.credentials.get({ publicKey: ready(o.publicKey) }).catch(e => { throw gave(e); });
  await post('auth/webauthn/finish-login', { session_id: o.sessionID }, {}, packed(c)).catch(e => { throw e.status === 403 ? new Error(/password change/i.test(e.message) ? 'Sign in with your password: it must be changed' : 'This passkey is not accepted here. Sign in with your password') : e; });
  enter();
}
const same = v => { if (v.next !== v.again) throw new Error('The two passwords are different'); if (v.next.length < (X.cfg.passwordMinLength || 0)) throw new Error(`Use at least ${X.cfg.passwordMinLength} characters`); };
function renew(v, auth) { page('Choose a new password', '<p class="say">It replaces the one you were given.</p>' + pass('New password', 'next') + pass('New password, again', 'again'), 'Continue', async n => { same(n); if (n.next === v.password) throw new Error('Choose a password different from the current one'); await post('auth/password/change-required', { username: v.username }, auth, { password: n.next, passwordConfirm: n.next }); await post('auth/login', { username: v.username }, { ...auth, 'X-Password': encodeURIComponent(n.next) }).then(enter, () => signIn(X)); }); }
function signUp() { page('Create an account', field('User name', 'username', 'autocomplete="username" autocapitalize="none" required') + pass('Password', 'next') + pass('Password, again', 'again'), 'Create', async v => { same(v); await post('auth/signup', {}, {}, { username: v.username, password: v.next }).catch(e => { throw e.status === 409 ? new Error('This user name is already taken') : e; }); await post('auth/login', { username: v.username }, { 'X-Password': encodeURIComponent(v.next) }).then(enter, () => signIn(X)); }, '<button type="button" class="pill" id="bk">Back</button>').querySelector('#bk').onclick = () => signIn(X); }
async function firstCode(v) {   // the administrator wants a code from everybody
  const auth = { 'X-Password': encodeURIComponent(v.password) }, r = await post('auth/otp/generate', { username: v.username }, auth), key = new URL(r.url).searchParams.get('secret') || '';
  page('Add a second step', `<p class="say">This server asks for a code at each sign-in. In an app that gives codes on your phone, enter this key by hand:</p><p class="key">${X.h(key.replace(/(.{4})/g, '$1 ').trim())}</p><p class="say">On a phone, <a href="${X.h(r.url)}">open it directly in the app</a>.</p>` + field('Code given by the app', 'code', 'inputmode="numeric" maxlength="8" required'), 'Continue', async n => { const c = { ...auth, 'X-Secret': n.code.replace(/\s/g, '') }; await post('auth/otp/verify', { username: v.username }, c).catch(() => { throw new Error('This code is not the right one'); }); await post('auth/login', { username: v.username }, c); enter(); });
}
export function linkPassword(ctx) {
  X = ctx; return new Promise(ok => page(X.LINK.title || 'This link is protected', '<p class="say">Type the password you were given with the link.</p>' + pass('Password', 'password', 'off'), 'Open', async v => { const r = await fetch(X.url('resources', { path: '/' }), { credentials: 'same-origin', headers: { 'X-SHARE-PASSWORD': encodeURIComponent(v.password) } }); if (r.status === 401) throw new Error('This password is not the right one'); document.getElementById('sign').remove(); ok(); }));
}
