/* HORUS trial request form (docs/TRIAL-DOWNLOAD.md). Same-site script, no libraries. The password is hashed here with PBKDF2-HMAC-SHA256
   (120 000 rounds, 16 random bytes of salt) exactly as the program does it (crates/server/src/license_store.rs `pbkdf2_hex`), and only the
   hash and the salt are sent, as text/plain JSON (no CORS preflight) to the licence service. */
(function (root) {
  'use strict';
  var SERVICE_URL = 'https://script.google.com/macros/s/AKfycbyN6xL5xg9eOVKNNWur9J4FMRlT70TunWX_hwDz2HkuMtZIH0UjeGW-mENH__1Kda8mNw/exec';
  var ITERATIONS = 120000;
  var MIN_PASSWORD = 8;

  function hexOf(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) { s += (b[i] < 16 ? '0' : '') + b[i].toString(16); }
    return s;
  }
  function bytesOf(hex) {
    var o = new Uint8Array(hex.length / 2);
    for (var i = 0; i < o.length; i++) { o[i] = parseInt(hex.substr(i * 2, 2), 16); }
    return o;
  }
  function randomHex(n) {
    var a = new Uint8Array(n);
    (root.crypto || require('node:crypto').webcrypto).getRandomValues(a);
    return hexOf(a);
  }
  /** Hex of PBKDF2-HMAC-SHA256(password UTF-8, salt, iterations, 32 bytes). */
  function pbkdf2Hex(password, saltHex, iterations) {
    var c = root.crypto || require('node:crypto').webcrypto;
    return c.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']).then(function (key) {
      return c.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytesOf(saltHex), iterations: iterations }, key, 256);
    }).then(hexOf);
  }

  var TEXT = {
    he: {
      name: 'נא למלא שם', email: 'כתובת האימייל אינה תקינה', short: 'הסיסמה קצרה מדי: לפחות 8 תווים', repeat: 'הסיסמאות אינן זהות',
      consent: 'כדי לשלוח צריך לסמן את ההסכמה', sending: 'שולחים...', network: 'לא הצלחנו להתחבר לשירות. נסו שוב בעוד רגע.',
      limited: 'נשלחו יותר מדי בקשות. נסו שוב מאוחר יותר.', failed: 'השליחה נכשלה. נסו שוב בעוד רגע.',
      done: 'הבקשה נשלחה. כשהיא תאושר תקבלו מייל עם קישור להורדה.'
    },
    en: {
      name: 'Please fill in your name', email: 'The e-mail address is not valid', short: 'The password is too short: at least 8 characters', repeat: 'The passwords do not match',
      consent: 'Please tick the consent to send', sending: 'Sending...', network: 'Could not reach the service. Please try again in a moment.',
      limited: 'Too many requests were sent. Please try again later.', failed: 'Sending failed. Please try again in a moment.',
      done: 'The request was sent. When it is approved you will receive an e-mail with a download link.'
    }
  };

  /** The first problem of a form as a text key, or null. `f` = {name, email, password, repeat, consent}. */
  function problem(f) {
    if (!String(f.name || '').trim()) { return 'name'; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(f.email || '').trim())) { return 'email'; }
    if (Array.from(String(f.password || '')).length < MIN_PASSWORD) { return 'short'; }
    if (f.password !== f.repeat) { return 'repeat'; }
    if (f.consent !== true) { return 'consent'; }
    return null;
  }

  /** The body of request_create for a valid form. */
  function buildBody(f, saltHex, hashHex) {
    return {
      op: 'request_create',
      request: {
        kind: 'horus-licence-request', source: 'web', status: 'pending', request_kind: 'trial', id: '',
        email: String(f.email).trim().toLowerCase(), name: String(f.name).trim(), company: String(f.company || '').trim(),
        phone: String(f.phone || '').trim(), notes: String(f.notes || '').trim(),
        password_hash: hashHex, password_salt: saltHex, hash_iterations: ITERATIONS, consent: true
      }
    };
  }

  function send(f, fetchFn) {
    var salt = randomHex(16);
    return pbkdf2Hex(f.password, salt, ITERATIONS).then(function (hash) {
      return (fetchFn || root.fetch)(SERVICE_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(buildBody(f, salt, hash)), redirect: 'follow', credentials: 'omit', referrerPolicy: 'no-referrer' });
    }).then(function (r) { return r.json(); });
  }

  function init() {
    var form = document.getElementById('trial-form');
    if (!form) { return; }
    var lang = document.documentElement.lang === 'he' ? 'he' : 'en';
    var T = TEXT[lang];
    var status = document.getElementById('trial-status');
    var btn = form.querySelector('button[type=submit]');
    function say(msg, ok) { status.textContent = msg; status.className = 'form-status ' + (ok ? 'ok' : 'err'); }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var g = function (n) { return form.elements[n]; };
      var f = { name: g('name').value, company: g('company').value, email: g('email').value, phone: g('phone').value, notes: g('notes').value, password: g('password').value, repeat: g('repeat').value, consent: g('consent').checked };
      var p = problem(f);
      if (p) { say(T[p], false); return; }
      btn.disabled = true; say(T.sending, true);
      send(f).then(function (a) {
        if (a && a.ok === true) {
          form.reset(); form.hidden = true; say(T.done, true);
          var d = document.getElementById('trial-done'); if (d) { d.hidden = false; d.textContent = T.done; status.textContent = ''; }
        } else {
          btn.disabled = false;
          say(a && a.error === 'limited' ? T.limited : ((a && (lang === 'he' ? a.message_he : a.message_en)) || T.failed), false);
        }
      }).catch(function () { btn.disabled = false; say(T.network, false); });
    });
  }

  var api = { pbkdf2Hex: pbkdf2Hex, problem: problem, buildBody: buildBody, send: send, randomHex: randomHex, ITERATIONS: ITERATIONS, SERVICE_URL: SERVICE_URL };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  else if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
