/* Afro Vibe welcome / sign-up flow (v2).
   Steps: welcome -> (email -> code) -> legal (18+ date of birth + Terms) -> app.
   "Browse first" goes welcome -> legal -> app. Name, interests and location are asked later. */
(function () {
  'use strict';
  var step = 'welcome';
  var pendingEmail = '';
  var cooldownLeft = 0, cooldownTimer = null;
  var verifying = false, sending = false;
  var COOLDOWN = 60;   // matches Supabase's one-email-per-minute limit

  function $(id) { return document.getElementById(id); }
  function gate() { return $('ageGate'); }
  function gateOpen() { var g = gate(); return !!g && !g.classList.contains('hidden'); }
  function st() { try { return (typeof state !== 'undefined' && state) || null; } catch (e) { return null; } }
  function cloud() { return window.avCloud || null; }
  function signedIn() { var c = cloud(); return !!(c && c.user); }

  function setErr(id, msg) {
    var el = $(id);
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('hidden', !msg);
  }
  function show(next) {
    step = next;
    var g = gate();
    if (!g) return;
    g.querySelectorAll('[data-step]').forEach(function (el) {
      el.classList.toggle('hidden', el.getAttribute('data-step') !== next);
    });
    ['avEmailErr', 'avCodeErr', 'ageError'].forEach(function (id) { setErr(id, ''); });
    var box = g.querySelector('.age-box');
    if (box) box.scrollTop = 0;
    var focusId = { email: 'signupEmail', code: 'signupOtp', legal: 'avDob' }[next];
    if (focusId) setTimeout(function () { var el = $(focusId); if (el) { try { el.focus(); } catch (e) {} } }, 60);
  }

  /* ---- email + code ---- */
  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e); }

  function startCooldown() {
    cooldownLeft = COOLDOWN;
    tick();
  }
  function tick() {
    var btn = $('avResend');
    if (cooldownTimer) clearTimeout(cooldownTimer);
    if (!btn) return;
    if (cooldownLeft > 0) {
      btn.disabled = true;
      btn.textContent = 'Resend code in ' + cooldownLeft + 's';
      cooldownLeft--;
      cooldownTimer = setTimeout(tick, 1000);
    } else {
      btn.disabled = false;
      btn.textContent = 'Resend code';
    }
  }

  async function sendCode(fromResend) {
    if (sending) return;
    var c = cloud();
    var emailEl = $('signupEmail');
    var email = String((fromResend ? pendingEmail : (emailEl && emailEl.value)) || '').trim().toLowerCase();
    if (!validEmail(email)) { setErr('avEmailErr', 'Enter a valid email address, like you@email.com.'); return; }
    if (!c) { setErr('avEmailErr', 'Loading… try again in a moment.'); return; }
    sending = true;
    var btn = fromResend ? $('avResend') : $('avSendCode');
    var old = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
    var r = await c.sendOtp(email, 'welcome');
    sending = false;
    if (btn && !fromResend) { btn.disabled = false; btn.textContent = old; }
    if (!r || !r.ok) {
      var msg = (r && r.message) || 'Could not send the code. Please try again.';
      if (fromResend) { setErr('avCodeErr', msg); cooldownLeft = Math.min(cooldownLeft, 0); tick(); }
      else setErr('avEmailErr', msg);
      if (r && r.wait) { cooldownLeft = r.wait; if (fromResend) tick(); }
      return;
    }
    pendingEmail = email;
    var to = $('avCodeTo'); if (to) to.textContent = email;
    var code = $('signupOtp'); if (code) code.value = '';
    show('code');
    startCooldown();
  }

  async function verifyCode() {
    if (verifying) return;
    var c = cloud();
    var el = $('signupOtp');
    var token = String((el && el.value) || '').replace(/\D/g, '');
    if (token.length < 6) { setErr('avCodeErr', 'Enter the code from the email.'); return; }
    if (!c) return;
    verifying = true;
    var btn = $('avVerify');
    if (btn) { btn.disabled = true; btn.textContent = 'Checking…'; }
    setErr('avCodeErr', '');
    var r = await c.verifyOtp(pendingEmail, token, 'welcome');
    verifying = false;
    if (btn) { btn.disabled = false; btn.textContent = 'Continue'; }
    if (!r || !r.ok) {
      setErr('avCodeErr', (r && r.message) || 'That code did not work. Please try again.');
      if (el) { try { el.focus(); el.select(); } catch (e) {} }
      return;
    }
    // onSignedIn() moves us to the legal step
    if (gateOpen() && step !== 'legal') afterSignIn();
  }

  function afterSignIn() {
    if (!gateOpen()) return;
    var hiddenDob = $('dobGate');
    var S = st(); var d = S && S.profile && S.profile.dob;
    var inp = $('avDob');
    if (inp && !inp.value && d && /^\d{4}-\d{2}-\d{2}$/.test(d)) inp.value = d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
    var lead = $('avLegalLead');
    if (lead) lead.textContent = signedIn() ? "You're in. One last step: confirm you are 18 or older." : 'Confirm you are 18 or older to look around.';
    show('legal');
  }

  /* ---- date of birth: one box, auto-formats DD/MM/YYYY ---- */
  function formatDobInput(inp) {
    var raw = inp.value;
    var out;
    if (/^\d{4}[\/.\-\s]/.test(raw) && typeof parseDobText === 'function') {
      var p = parseDobText(raw);
      if (p) out = pad(p.day) + '/' + pad(p.month) + '/' + p.year;
    }
    if (!out) {
      var d = raw.replace(/\D/g, '').slice(0, 8);
      out = d.slice(0, 2) + (d.length > 2 ? '/' + d.slice(2, 4) : '') + (d.length > 4 ? '/' + d.slice(4, 8) : '');
    }
    if (out !== raw) inp.value = out;
    setErr('ageError', '');
  }
  function pad(v) { v = String(v); return v.length === 1 ? '0' + v : v; }

  // Returns the same shape as validateDob(): { ok, iso, age, error }
  function readDob() {
    var inp = $('avDob');
    var v = String((inp && inp.value) || '').trim();
    if (!v) return { ok: false, error: 'Enter your date of birth, like 02/04/1990.' };
    var m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return { ok: false, error: 'Enter the full date: day, month, year, like 02/04/1990.' };
    var root = $('dobGate');
    if (typeof fillDob === 'function' && root) fillDob(root, { day: m[1], month: m[2], year: m[3] });
    var res = typeof validateDob === 'function' && root ? validateDob(root) : { ok: false, error: 'Enter a valid date.' };
    if (!res.ok) res = { ok: false, error: res.error };
    return res;
  }

  /* ---- later asks: name (first post), "save your nights" nudge ---- */
  function needsName() {
    var S = st(); var n = S && S.profile && S.profile.name;
    return !n || n === 'You';
  }
  function askName(done) {
    if (document.getElementById('avNameAsk')) return;
    var wrap = document.createElement('div');
    wrap.id = 'avNameAsk';
    wrap.className = 'overlay modal-overlay';
    wrap.style.zIndex = '130';
    wrap.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true" aria-label="Your name">' +
      '<h3>What should we call you?</h3>' +
      '<p class="legal">This is the name shown on your post. You can change it any time in Me.</p>' +
      '<input id="avNameInput" maxlength="40" autocomplete="nickname" placeholder="Your name">' +
      '<button type="button" id="avNameSave" style="width:100%;">Save and post</button>' +
      '<button type="button" class="secondary" id="avNameSkip" style="width:100%;margin-top:8px;">Post as "You"</button></div>';
    document.body.appendChild(wrap);
    var inp = document.getElementById('avNameInput');
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 80);
    function close(doSave) {
      var v = String(inp.value || '').trim();
      if (doSave && v) {
        st().profile.name = v.slice(0, 40);
        try { save(); } catch (e) {}
        try { if (typeof fillProfileForm === 'function') fillProfileForm(); } catch (e) {}
      }
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      done();
    }
    document.getElementById('avNameSave').onclick = function () { close(true); };
    document.getElementById('avNameSkip').onclick = function () { close(false); };
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); close(true); } });
  }

  function wrapPublish() {
    if (typeof publishPost !== 'function' || publishPost._avWelcome) return;
    var cloudWrapped = !!publishPost._avCloud;
    var orig = publishPost;
    publishPost = function () {
      var cap = $('caption');
      var hasContent = (cap && cap.value.trim()) || (typeof pendingPhoto !== 'undefined' && pendingPhoto);
      if (hasContent && needsName() && !window._avNameAsked) {
        window._avNameAsked = true;     // ask once per session
        askName(function () { orig(); });
        return;
      }
      orig();
    };
    publishPost._avWelcome = true;
    publishPost._avCloud = cloudWrapped;
  }

  function nudge() {
    try { if (localStorage.getItem('av_save_nudge')) return; } catch (e) {}
    if (signedIn()) return;
    setTimeout(function () {
      if (signedIn() || gateOpen() || document.getElementById('avNudge')) return;
      var bar = document.createElement('div');
      bar.id = 'avNudge';
      bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:90;background:#1b1b22;border:1px solid var(--border,#333);border-radius:14px;padding:10px 12px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.45);';
      bar.innerHTML = '<span style="flex:1;font-size:0.88rem;">Save your nights across phones — sign in with your email.</span>' +
        '<button type="button" id="avNudgeGo" style="width:auto;margin:0;padding:8px 12px;">Sign in</button>' +
        '<button type="button" class="secondary" id="avNudgeX" aria-label="Dismiss" style="width:auto;margin:0;padding:8px 10px;">✕</button>';
      document.body.appendChild(bar);
      function done() { try { localStorage.setItem('av_save_nudge', '1'); } catch (e) {} if (bar.parentNode) bar.parentNode.removeChild(bar); }
      document.getElementById('avNudgeGo').onclick = function () { done(); if (typeof openMe === 'function') openMe(); };
      document.getElementById('avNudgeX').onclick = done;
    }, 45000);
  }

  /* ---- OAuth buttons: only shown when the provider is switched on in Supabase ---- */
  async function showProviders() {
    var c = cloud();
    if (!c || !c.providers) return;
    var p = await c.providers();
    var a = $('avApple'), g = $('avGoogle');
    var iosNative = !!(window.Capacitor && Capacitor.getPlatform && Capacitor.getPlatform() === 'ios');
    // App Store rule 4.8: if Google is offered on iPhone, Sign in with Apple must be offered too
    var showGoogle = p.google && (!iosNative || p.apple);
    if (a) a.classList.toggle('hidden', !p.apple);
    if (g) g.classList.toggle('hidden', !showGoogle);
  }
  async function oauth(provider) {
    var c = cloud();
    setErr('avWelcomeErr', '');
    if (!c || !c.oauth) return;
    var r = await c.oauth(provider);
    if (r && !r.ok) setErr('avWelcomeErr', r.message || 'Could not start sign-in. Try the email code instead.');
  }

  /* ---- events ---- */
  function onClick(e) {
    var el = e.target.closest && e.target.closest('[data-av]');
    if (!el) return;
    var a = el.getAttribute('data-av');
    if (a === 'go-email') show('email');
    else if (a === 'back-welcome') show('welcome');
    else if (a === 'send-code') sendCode(false);
    else if (a === 'resend') sendCode(true);
    else if (a === 'verify-code') verifyCode();
    else if (a === 'change-email') { show('email'); }
    else if (a === 'browse') afterSignIn();
    else if (a === 'oauth-apple') oauth('apple');
    else if (a === 'oauth-google') oauth('google');
    else if (a === 'back-from-legal') { if (!signedIn()) show('welcome'); }
  }

  function init() {
    var g = gate();
    if (!g) return;
    g.addEventListener('click', onClick);
    var email = $('signupEmail');
    if (email) email.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendCode(false); } });
    var code = $('signupOtp');
    if (code) {
      code.addEventListener('input', function () {
        var d = code.value.replace(/\D/g, '').slice(0, 8);
        if (d !== code.value) code.value = d;
        setErr('avCodeErr', '');
        if (d.length === 8) verifyCode();
      });
      code.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); verifyCode(); } });
    }
    var dob = $('avDob');
    if (dob) {
      dob.addEventListener('input', function () { formatDobInput(dob); });
      dob.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (typeof confirmAge === 'function') confirmAge(true); } });
    }
    // restore a half-finished DOB from this device
    var S0 = st(); var d0 = S0 && S0.profile && S0.profile.dob;
    if (dob && d0 && /^\d{4}-\d{2}-\d{2}$/.test(d0)) dob.value = d0.slice(8, 10) + '/' + d0.slice(5, 7) + '/' + d0.slice(0, 4);
    // wait for the cloud layer, then react to sessions and providers
    var tries = 0;
    (function wait() {
      var c = cloud();
      if (c && c.init) {
        showProviders();
        if (c.user && gateOpen()) afterSignIn();
        wrapPublishWhenReady();
        return;
      }
      if (tries++ < 40) setTimeout(wait, 250);
    })();
  }
  function wrapPublishWhenReady() {
    var n = 0;
    (function t() {
      if (typeof publishPost === 'function' && publishPost._avCloud) { wrapPublish(); return; }
      if (n++ < 30) setTimeout(t, 250); else wrapPublish();
    })();
  }

  window.avWelcome = {
    show: show,
    readDob: readDob,
    onSignedIn: function () { if (gateOpen() && step !== 'legal') afterSignIn(); },
    afterEnter: nudge
  };

  if (document.readyState === 'complete') setTimeout(init, 0);
  else window.addEventListener('load', function () { setTimeout(init, 0); });
})();
