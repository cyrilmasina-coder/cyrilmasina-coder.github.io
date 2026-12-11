/* Afro Vibe 1.3 core: shared helpers, new navigation (bottom bar, header shield + DMs, sidebar),
   share + deep links, Share Afro Vibe invite, Home showcase. Loads after av-v12.js. */
(function () {
  'use strict';
  var W = window, D = document;
  var SITE = 'https://afrovibe.co';
  var APP_STORE = 'https://apps.apple.com/app/id6841020995';
  var A = W.AV13 = W.AV13 || {};
  A.SITE = SITE; A.APP_STORE = APP_STORE;

  /* ---------------- helpers ---------------- */
  function $(id) { return D.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function sb() { return W.avCloud && avCloud.client && avCloud.client(); }
  function me() { return (W.avCloud && avCloud.user && avCloud.user.id) || null; }
  function toast(m) { if (typeof showToast === 'function') showToast(m); }
  function S() { try { return state; } catch (e) { return null; } }
  function ago(t) { try { return timeAgo(t); } catch (e) { return ''; } }
  function pubUrl(bucket, path) { if (!path) return ''; if (/^https?:/.test(path)) return path; try { return sb().storage.from(bucket).getPublicUrl(path).data.publicUrl; } catch (e) { return ''; } }
  function initial(n) { return esc(String(n || '?').trim().charAt(0).toUpperCase() || '?'); }
  function avatar(p, size) {
    var u = p && p.avatar_path ? pubUrl('avatars', p.avatar_path) : '';
    var st = 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.42) + 'px;';
    return u ? '<img class="v13-av" style="' + st + '" src="' + esc(u) + '" alt="">' : '<span class="v13-av v13-av-i" style="' + st + '">' + initial(p && (p.display_name || p.name)) + '</span>';
  }
  function needSignIn() { if (me() && sb()) return false; toast('Sign in with an email code (Profile → ⚙) to use this.'); return true; }
  function isNative() { return !!(W.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); }
  function plugin(n) { return W.Capacitor && Capacitor.Plugins && Capacitor.Plugins[n]; }
  function haptic() { try { var h = plugin('Haptics'); if (h) h.impact({ style: 'LIGHT' }); else if (navigator.vibrate) navigator.vibrate(10); } catch (e) {} }
  function slug(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90) || 'venue'; }
  function saDate(d) { var x = new Date((d || new Date()).getTime() + 2 * 3600000); return x.toISOString().slice(0, 10); }
  function nightKey() { var now = new Date(), sa = new Date(now.getTime() + 2 * 3600000); if (sa.getUTCHours() < 6) sa = new Date(sa.getTime() - 86400000); return sa.toISOString().slice(0, 10); }
  function myName() { try { return typeof myDisplayName === 'function' ? myDisplayName() : 'You'; } catch (e) { return 'You'; } }
  function myCity() { var s = S(); return (s && s.profile && s.profile.city) || (s && s.locCity) || ''; }
  async function profilesByIds(ids) {
    ids = Array.from(new Set((ids || []).filter(Boolean))); var out = {};
    if (!ids.length || !sb()) return out;
    var r = await sb().from('people_directory').select('id,display_name,handle,city,avatar_path,is_private,interests').in('id', ids);
    (r.data || []).forEach(function (p) { out[p.id] = p; });
    return out;
  }
  Object.assign(A, { $: $, esc: esc, sb: sb, me: me, toast: toast, S: S, ago: ago, pubUrl: pubUrl, avatar: avatar, needSignIn: needSignIn, isNative: isNative, plugin: plugin, haptic: haptic, slug: slug, saDate: saDate, nightKey: nightKey, myName: myName, myCity: myCity, profilesByIds: profilesByIds });

  /* ---------------- styles ---------------- */
  var CSS = '' +
    '.v13-av{border-radius:50%;object-fit:cover;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}' +
    '.v13-av-i{background:linear-gradient(135deg,#7c3aed,#de3831);color:#fff;font-weight:800;}' +
    '.v13-lock{display:inline-flex;align-items:center;gap:4px;}' +
    /* full-screen sheet */
    '#v13Sheet{position:fixed;inset:0;z-index:9100;background:var(--bg,#0c0c0f);color:var(--text,#f8f8fc);display:none;flex-direction:column;max-width:480px;margin:0 auto;}' +
    '#v13Sheet.open{display:flex;}' +
    '.v13-head{display:flex;align-items:center;gap:8px;padding:calc(8px + var(--safe-t,0px)) 12px 8px;border-bottom:1px solid var(--border,#2e2e38);flex-shrink:0;}' +
    '.v13-head h3{flex:1;margin:0;font-size:1.05rem;text-align:center;}' +
    '.v13-head button{width:auto;min-width:44px;min-height:40px;padding:6px 10px;background:transparent;box-shadow:none;border:0;color:var(--text);font-size:1.1rem;}' +
    '.v13-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 14px calc(40px + var(--safe-b,0px));}' +
    /* bottom sheet */
    '#v13Bottom{position:fixed;inset:0;z-index:9600;display:none;}#v13Bottom.open{display:block;}' +
    '#v13Bottom .v13-dim{position:absolute;inset:0;background:rgba(0,0,0,.55);}' +
    '#v13Bottom .v13-panel{position:absolute;left:50%;transform:translateX(-50%);bottom:0;width:100%;max-width:480px;max-height:88vh;height:65vh;background:var(--card,#18181d);border-radius:18px 18px 0 0;display:flex;flex-direction:column;transition:height .2s;}' +
    '#v13Bottom .v13-panel.full{height:92vh;}#v13Bottom .v13-panel.auto{height:auto;}' +
    '.v13-grab{width:44px;height:5px;border-radius:3px;background:#555;margin:8px auto 4px;flex-shrink:0;}' +
    '.v13-btitle{text-align:center;font-weight:800;padding:2px 0 8px;border-bottom:1px solid var(--border);flex-shrink:0;}' +
    '.v13-bbody{flex:1;overflow-y:auto;padding:10px 14px;-webkit-overflow-scrolling:touch;}' +
    '.v13-bfoot{flex-shrink:0;border-top:1px solid var(--border);padding:8px 10px calc(8px + var(--safe-b,0px));}' +
    /* common bits */
    '.v13-row{display:flex;gap:8px;margin:8px 0;align-items:center;}.v13-row>button{flex:1;}' +
    '.v13-li{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border);}' +
    '.v13-li .v13-main{flex:1;min-width:0;text-align:left;background:none;border:0;box-shadow:none;color:var(--text);padding:0;min-height:0;width:auto;}' +
    '.v13-li .v13-main b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.v13-li .v13-main small{color:var(--muted);display:block;}' +
    '.v13-li>button.v13-btn{width:auto;padding:8px 14px;font-size:.85rem;flex-shrink:0;}' +
    '.v13-sec{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 4px;}.v13-sec h4{margin:0;font-size:.98rem;}' +
    '.v13-sec button{width:auto;padding:4px 8px;min-height:0;background:none;box-shadow:none;border:0;color:var(--accent-lite,#c4b5fd);font-size:.82rem;}' +
    '.v13-card{margin:8px 14px;padding:12px;border-radius:16px;border:1px solid var(--border);background:var(--card);}' +
    '.v13-pill{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--border);border-radius:99px;padding:6px 12px;margin:3px;font-size:.86rem;background:transparent;color:var(--text);width:auto;min-height:0;box-shadow:none;}' +
    '.v13-pill.on{background:var(--accent);border-color:var(--accent);color:#fff;}' +
    '.v13-hrow{display:flex;gap:10px;overflow-x:auto;padding:4px 14px 8px;scrollbar-width:none;}.v13-hrow::-webkit-scrollbar{display:none;}' +
    '.v13-empty{color:var(--muted);text-align:center;padding:24px 8px;}' +
    '.v13-note{font-size:.8rem;color:var(--muted);line-height:1.4;}' +
    '.v13-inp{display:flex;gap:8px;align-items:center;}.v13-inp input,.v13-inp textarea{flex:1;margin:0;}.v13-inp button{width:auto;flex-shrink:0;padding:10px 14px;}' +
    '.v13-field{margin:10px 0;}.v13-field label{display:block;font-size:.82rem;color:var(--muted);margin-bottom:4px;}.v13-field input,.v13-field textarea,.v13-field select{width:100%;margin:0;}' +
    /* header + sidebar */
    'header .v13-menu{width:44px;height:44px;min-height:44px;padding:0;background:none;border:0;box-shadow:none;color:var(--text);font-size:1.4rem;margin-right:2px;flex-shrink:0;}' +
    'header .v13-shield{width:auto;min-height:40px;padding:6px 10px;border-radius:99px;background:linear-gradient(135deg,#de3831,#b91c1c);color:#fff;font-weight:800;font-size:.82rem;border:0;box-shadow:none;}' +
    'html.v13 header [data-action="share-app"],html.v13 header [data-action="open-premium"],html.v13 header #hdrMeBtn,html.v13 header #hdrSosBtn{display:none !important;}' +
    'html.v13 #earlyAccessBanner{display:none !important;}html.v13 #toast{z-index:9800 !important;}' +
    '#v13Side{position:fixed;inset:0;z-index:9050;display:none;}#v13Side.open{display:block;}' +
    '#v13Side .v13-dim{position:absolute;inset:0;background:rgba(0,0,0,.55);}' +
    '#v13Side nav{position:absolute;top:0;bottom:0;left:0;width:82%;max-width:340px;background:var(--bg);border-right:1px solid var(--border);overflow-y:auto;padding:calc(14px + var(--safe-t,0px)) 0 calc(20px + var(--safe-b,0px));transform:translateX(-100%);transition:transform .2s;}' +
    '#v13Side.open nav{transform:none;}' +
    '#v13Side .v13-sme{display:flex;gap:10px;align-items:center;padding:4px 16px 12px;}' +
    '#v13Side h5{margin:14px 16px 4px;font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);}' +
    '#v13Side nav button.v13-si{display:flex;align-items:center;gap:12px;width:100%;min-height:46px;padding:10px 16px;background:none;border:0;box-shadow:none;border-radius:0;color:var(--text);text-align:left;font-size:.98rem;font-weight:600;}' +
    '#v13Side nav button.v13-si:active{background:rgba(255,255,255,.06);}' +
    '#v13Side .v13-invite{margin:0 14px 6px;width:calc(100% - 28px);}' +
    /* bottom nav */
    '.bottom-nav .nav-btn .v13-pulse{position:absolute;top:6px;right:calc(50% - 16px);width:9px;height:9px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 0 rgba(34,197,94,.7);animation:v13p 1.6s infinite;}' +
    '@keyframes v13p{0%{box-shadow:0 0 0 0 rgba(34,197,94,.7);}70%{box-shadow:0 0 0 8px rgba(34,197,94,0);}100%{box-shadow:0 0 0 0 rgba(34,197,94,0);}}' +
    '.v13-pane{padding-bottom:calc(var(--nav-h) + 70px);}' +
    /* home showcase */
    '.v13-composer{display:flex;align-items:center;gap:10px;margin:6px 14px;padding:8px 10px;border:1px solid var(--border);border-radius:16px;background:var(--card);}' +
    '.v13-composer .v13-cbtn{flex:1;text-align:left;background:none;border:0;box-shadow:none;color:var(--muted);padding:8px 4px;min-height:40px;}' +
    '.v13-composer .v13-ic{width:42px;height:40px;min-height:40px;padding:0;background:none;border:0;box-shadow:none;font-size:1.25rem;}' +
    '.v13-addyours{display:flex;align-items:center;gap:10px;margin:8px 14px;padding:12px;border-radius:16px;background:linear-gradient(135deg,rgba(255,182,18,.18),rgba(222,56,49,.18));border:1px solid rgba(255,182,18,.35);}' +
    '.v13-addyours b{flex:1;}.v13-addyours button{width:auto;padding:8px 12px;}' +
    '.v13-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;padding:0 14px;}' +
    '.v13-tile{position:relative;aspect-ratio:3/4;border:0;padding:0;border-radius:6px;overflow:hidden;background:#18181d;min-height:0;width:100%;display:block;box-shadow:none;}' +
    '.v13-tile img,.v13-tile video{width:100%;height:100%;object-fit:cover;display:block;}' +
    '.v13-tile .v13-tl{position:absolute;left:5px;bottom:4px;font-size:.72rem;color:#fff;text-shadow:0 1px 3px #000;font-weight:700;}' +
    '.v13-tile .v13-multi{position:absolute;top:5px;right:6px;background:rgba(0,0,0,.6);color:#fff;border-radius:8px;font-size:.68rem;padding:1px 6px;}' +
    '.v13-mini{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--nav-h) + 4px);width:calc(100% - 16px);max-width:464px;z-index:41;display:none;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:rgba(30,24,44,.97);border:1px solid var(--border);box-shadow:0 6px 20px rgba(0,0,0,.4);}' +
    '.v13-mini.on{display:flex;}.v13-mini b{display:block;font-size:.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.v13-mini small{color:var(--muted);font-size:.74rem;}' +
    '.v13-mini .v13-mt{flex:1;min-width:0;background:none;border:0;box-shadow:none;text-align:left;color:var(--text);padding:0;min-height:0;}' +
    '.v13-mini button.v13-mb{width:40px;height:40px;min-height:40px;padding:0;border-radius:50%;}' +
    '';
  function injectCss() { if ($('v13Css')) return; var s = D.createElement('style'); s.id = 'v13Css'; s.textContent = CSS; D.head.appendChild(s); }
  A.addCss = function (id, css) { if ($(id)) return; var s = D.createElement('style'); s.id = id; s.textContent = css; D.head.appendChild(s); };

  /* ---------------- full-screen sheet stack ---------------- */
  var stack = [];
  function ensureSheet() {
    if ($('v13Sheet')) return;
    var d = D.createElement('div'); d.id = 'v13Sheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = '<div class="v13-head"><button type="button" data-v13="sback" aria-label="Back">←</button><h3 id="v13Title"></h3><button type="button" data-v13="sclose" aria-label="Close">✕</button></div><div class="v13-body" id="v13Body"></div>';
    D.body.appendChild(d);
  }
  function openSheet(title, fn, opts) { ensureSheet(); stack.push({ title: title, fn: fn, opts: opts || {} }); paint(); }
  function paint() {
    var top = stack[stack.length - 1], sh = $('v13Sheet');
    if (!sh) return;
    if (!top) { sh.classList.remove('open'); if (A.onSheetClose) A.onSheetClose(); return; }
    sh.classList.add('open');
    $('v13Title').textContent = top.title;
    var body = $('v13Body'); body.innerHTML = '<p class="v13-empty">Loading…</p>'; body.scrollTop = 0;
    var tok = top.tok = Math.random();
    Promise.resolve(top.fn(body, function () { return stack[stack.length - 1] === top && top.tok === tok; })).catch(function (e) {
      body.innerHTML = '<p class="v13-empty">Could not load this. ' + esc((e && e.message) || '') + '</p>';
    });
  }
  function sheetBack() { var top = stack.pop(); if (top && top.opts.onClose) try { top.opts.onClose(); } catch (e) {} paint(); }
  function sheetClose() { while (stack.length) { var t = stack.pop(); if (t.opts.onClose) try { t.opts.onClose(); } catch (e) {} } paint(); }
  function sheetRefresh() { paint(); }
  function sheetOpen() { return stack.length > 0; }
  Object.assign(A, { openSheet: openSheet, sheetBack: sheetBack, sheetClose: sheetClose, sheetRefresh: sheetRefresh, sheetOpen: sheetOpen });

  /* ---------------- bottom sheet ---------------- */
  var bottom = null;
  function openBottom(title, bodyHtml, footHtml, opts) {
    opts = opts || {};
    var b = $('v13Bottom');
    if (!b) { b = D.createElement('div'); b.id = 'v13Bottom'; D.body.appendChild(b); }
    b.innerHTML = '<div class="v13-dim" data-v13="bclose"></div><div class="v13-panel' + (opts.auto ? ' auto' : '') + '" role="dialog" aria-modal="true"><div class="v13-grab" data-v13="bgrab"></div>' +
      (title ? '<div class="v13-btitle">' + esc(title) + '</div>' : '') + '<div class="v13-bbody" id="v13BBody">' + (bodyHtml || '') + '</div>' + (footHtml ? '<div class="v13-bfoot" id="v13BFoot">' + footHtml + '</div>' : '') + '</div>';
    b.classList.add('open'); bottom = opts;
    fitKeyboard();
    return $('v13BBody');
  }
  function closeBottom() { var b = $('v13Bottom'); if (b) { b.classList.remove('open'); b.innerHTML = ''; } var o = bottom; bottom = null; if (o && o.onClose) try { o.onClose(); } catch (e) {} }
  function fitKeyboard() {
    var vv = W.visualViewport, b = $('v13Bottom'); if (!vv || !b) return;
    var p = b.querySelector('.v13-panel'); if (!p) return;
    var off = Math.max(0, W.innerHeight - vv.height - vv.offsetTop);
    p.style.bottom = off + 'px';
  }
  if (W.visualViewport) { W.visualViewport.addEventListener('resize', fitKeyboard); W.visualViewport.addEventListener('scroll', fitKeyboard); }
  Object.assign(A, { openBottom: openBottom, closeBottom: closeBottom, bottomOpen: function () { return !!bottom; } });

  /* ---------------- 18+ gate ---------------- */
  A.adultOk = async function () {
    if (needSignIn()) return false;
    try { var r = await sb().from('profile_private').select('dob').eq('user_id', me()).maybeSingle(); if (r.data && r.data.dob) { var age = (Date.now() - Date.parse(r.data.dob)) / 31557600000; if (age >= 18) return true; } } catch (e) {}
    toast('This area is 18+. Add your date of birth in Profile → ⚙ to continue.');
    return false;
  };

  /* ---------------- share + deep links ---------------- */
  function linkFor(kind, id) {
    if (kind === 'post') return SITE + '/p/?id=' + encodeURIComponent(id);
    if (kind === 'app') return SITE + '/';
    return SITE + '/app/#' + kind + '=' + encodeURIComponent(id);
  }
  async function share(opts) {
    var url = opts.url || linkFor(opts.kind, opts.id), text = opts.text || 'Check this out on Afro Vibe', title = opts.title || 'Afro Vibe';
    try { var sh = plugin('Share'); if (sh && isNative()) { await sh.share({ title: title, text: text, url: url, dialogTitle: 'Share' }); return true; } } catch (e) { if (/cancel/i.test((e && e.message) || '')) return false; }
    try { if (navigator.share) { await navigator.share({ title: title, text: text, url: url }); return true; } } catch (e) { if (e && e.name === 'AbortError') return false; }
    try { await navigator.clipboard.writeText(text + ' ' + url); toast('Link copied'); return true; } catch (e) { toast(url); }
    return false;
  }
  function shareMenu(opts) {
    var body = '<button type="button" class="secondary" style="width:100%;margin:6px 0" data-v13="share-native">📤 Share to other apps</button>' +
      (opts.dm ? '<button type="button" class="secondary" style="width:100%;margin:6px 0" data-v13="share-dm">✉️ Send in a chat</button>' : '') +
      (opts.story ? '<button type="button" class="secondary" style="width:100%;margin:6px 0" data-v13="share-story">⭕ Add to your story</button>' : '') +
      '<button type="button" class="secondary" style="width:100%;margin:6px 0" data-v13="share-copy">🔗 Copy link</button>';
    A._share = opts;
    openBottom('Share', body, '', { auto: true });
  }
  A.share = share; A.shareMenu = shareMenu; A.linkFor = linkFor;
  function inviteText() { var code = ''; try { code = (W.avV12 && avV12.V && avV12.V.refCode) || ''; } catch (e) {} return 'Join me on Afro Vibe: nightlife, events, photos and people across Africa. Free on iPhone: ' + APP_STORE + ' · ' + SITE; }
  A.inviteApp = function () { share({ url: SITE + '/', title: 'Afro Vibe', text: inviteText() }); };

  function consumeHash() {
    var h = location.hash || '', m;
    if ((m = h.match(/#story=([0-9a-f-]{36})/i)) && A.openStoryById) { A.openStoryById(m[1]); clearHash(); return; }
    if ((m = h.match(/#venue=([a-z0-9-]{2,90})/i)) && A.openVenue) { A.openVenue(m[1], ''); clearHash(); return; }
    if ((m = h.match(/#page=([0-9a-f-]{36})/i)) && A.openPage) { A.openPage(m[1]); clearHash(); return; }
    if ((m = h.match(/#event13=([0-9a-f-]{36})/i)) && A.openEventPage) { A.openEventPage(m[1]); clearHash(); return; }
  }
  function clearHash() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  W.addEventListener('hashchange', consumeHash);
  A.consumeHash = consumeHash;

  /* ---------------- navigation ---------------- */
  var ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5 12 4l8 7.5"/><path d="M6 10.5V20h12v-9.5"/></svg>',
    tonight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
    radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M7 8l9-4"/><circle cx="15.5" cy="14" r="2.5"/><path d="M6.5 12.5h4M6.5 15.5h4"/></svg>',
    me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.2"/><path d="M5 19c1.5-3.4 4-5 7-5s5.5 1.6 7 5"/></svg>'
  };
  var MY_TABS = ['tonight', 'radio13', 'me13'];
  var curTab = 'feed';
  function buildNav() {
    var nav = D.querySelector('.bottom-nav'); if (!nav || nav.getAttribute('data-v13')) return;
    nav.setAttribute('data-v13', '1');
    var badge = $('msgBadge'); if (badge) badge.remove();
    nav.innerHTML =
      '<button type="button" class="nav-btn active" data-tab="feed">' + ICON.home + '<span>Home</span></button>' +
      '<button type="button" class="nav-btn" data-tab="tonight" id="v13NavTonight">' + ICON.tonight + '<span>Tonight</span></button>' +
      '<button type="button" class="nav-post" data-v13="create" aria-label="Create">+</button>' +
      '<button type="button" class="nav-btn" data-tab="radio13">' + ICON.radio + '<span>Vibe Radio</span></button>' +
      '<button type="button" class="nav-btn" data-tab="me13">' + ICON.me + '<span>Profile</span></button>' +
      '<span id="msgBadge" class="nav-badge" style="display:none">0</span>';
    ['tonight', 'radio13', 'me13'].forEach(function (id) {
      if ($(id)) return;
      var p = D.createElement('div'); p.id = id; p.className = 'pane hidden v13-pane'; p.setAttribute('role', 'tabpanel');
      var hub = $('hub'); hub.parentNode.insertBefore(p, hub);
    });
    pulse(); setInterval(pulse, 60000);
  }
  function pulse() {
    var b = $('v13NavTonight'); if (!b) return;
    var on = new Date().getHours() >= 18 || new Date().getHours() < 4;
    var dot = b.querySelector('.v13-pulse');
    if (on && !dot) b.insertAdjacentHTML('beforeend', '<i class="v13-pulse" aria-label="Live tonight"></i>');
    if (!on && dot) dot.remove();
  }
  A.showMyTab = function (tab) {
    curTab = tab;
    ['feed', 'places', 'events', 'messages', 'profile', 'hub'].forEach(function (id) { var el = $(id); if (el) el.classList.add('hidden'); });
    try { if (typeof hubView !== 'undefined' && hubView === 'radio' && W.AVX) AVX.radioStop(); } catch (e) {}
    MY_TABS.forEach(function (id) { var el = $(id); if (el) el.classList.toggle('hidden', id !== tab); });
    D.querySelectorAll('.bottom-nav button[data-tab]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tab') === tab); });
    W.scrollTo(0, 0);
    var fn = { tonight: A.renderTonight, radio13: A.renderRadio, me13: A.renderMe }[tab];
    if (fn) Promise.resolve(fn($(tab))).catch(function (e) { $(tab).innerHTML = '<p class="v13-empty">Could not load. ' + esc(e && e.message) + '</p>'; });
  };
  function wrapShowTab() {
    if (typeof showTab !== 'function' || showTab._v13) return;
    var _st = showTab;
    showTab = function (tab) {
      if (MY_TABS.indexOf(tab) >= 0) return A.showMyTab(tab);
      curTab = tab;
      MY_TABS.forEach(function (id) { var el = $(id); if (el) el.classList.add('hidden'); });
      var r = _st.apply(this, arguments);
      D.querySelectorAll('.bottom-nav button[data-tab]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tab') === tab); });
      if (tab === 'feed') setTimeout(paintShowcase, 0);
      return r;
    };
    showTab._v13 = true;
    if (typeof showHub === 'function' && !showHub._v13) { var _sh = showHub; showHub = function () { MY_TABS.forEach(function (id) { var el = $(id); if (el) el.classList.add('hidden'); }); return _sh.apply(this, arguments); }; showHub._v13 = true; }
  }
  A.curTab = function () { return curTab; };

  function buildHeader() {
    var h = D.querySelector('header'); if (!h || h.getAttribute('data-v13')) return;
    h.setAttribute('data-v13', '1');
    var brand = h.querySelector('.brand');
    if (brand) brand.insertAdjacentHTML('beforebegin', '<button type="button" class="v13-menu" data-v13="side" aria-label="Menu">☰</button>');
    var act = h.querySelector('.hdr-actions');
    if (act) act.insertAdjacentHTML('afterbegin', '<button type="button" class="v13-shield" data-v13="shield" aria-label="Safety Shield">🛡️ Safety</button>');
    D.documentElement.classList.add('v13');
  }

  var SIDE = [
    ['Explore & Community', [['places', '📍', 'Places'], ['pages', '📅', 'Events & Pages'], ['setlists', '🎧', 'Crowd Setlists'], ['games', '🎲', 'Afro Group Games'], ['lobbies', '🤝', 'Link-up Lobbies']]],
    ['Personal & Safety', [['safety', '🛡️', 'Safety Center'], ['memories', '🗓️', 'Memories'], ['saved', '🔖', 'Saved & Close Friends'], ['crew', '👥', 'Trusted Crew'], ['dms', '✉️', 'Messages']]],
    ['Media & Hub', [['news', '📰', 'Breaking News'], ['careers', '🎓', 'Careers'], ['upload', '🎙️', 'Artist Upload Portal'], ['music', '🎵', 'Music'], ['more', '🧭', 'Food, Transport, Trips & more']]]
  ];
  function openSide() {
    var s = $('v13Side');
    if (!s) { s = D.createElement('div'); s.id = 'v13Side'; D.body.appendChild(s); }
    var nm = myName(), meP = { display_name: nm };
    s.innerHTML = '<div class="v13-dim" data-v13="side-close"></div><nav aria-label="Menu">' +
      '<div class="v13-sme">' + avatar(meP, 46) + '<div><b>' + esc(nm) + '</b><br><small class="v13-note">' + (me() ? 'Signed in' : 'Guest on this phone') + '</small></div></div>' +
      '<button type="button" class="v13-invite" data-v13="invite-app">📲 Share Afro Vibe</button>' +
      SIDE.map(function (sec) {
        return '<h5>' + esc(sec[0]) + '</h5>' + sec[1].map(function (it) { return '<button type="button" class="v13-si" data-v13="go" data-go="' + it[0] + '"><span>' + it[1] + '</span>' + esc(it[2]) + '</button>'; }).join('');
      }).join('') +
      '<h5>App</h5><button type="button" class="v13-si" data-v13="go" data-go="settings"><span>⚙️</span>Settings</button>' +
      '<button type="button" class="v13-si" data-v13="go" data-go="support"><span>💬</span>Help & support</button></nav>';
    s.classList.add('open');
  }
  function closeSide() { var s = $('v13Side'); if (s) s.classList.remove('open'); }
  function go(k) {
    closeSide();
    var map = {
      places: function () { showTab('places'); },
      pages: function () { A.openPagesHub && A.openPagesHub(); },
      setlists: function () { A.openSetlists && A.openSetlists(); },
      games: function () { A.openGames && A.openGames(); },
      lobbies: function () { A.openLobbies && A.openLobbies(); },
      safety: function () { A.openSafety && A.openSafety(); },
      memories: function () { A.openMemories && A.openMemories(); },
      saved: function () { A.openSaved && A.openSaved(); },
      crew: function () { A.openCrew && A.openCrew(); },
      dms: function () { showTab('messages'); },
      news: function () { A.openNews && A.openNews(); },
      careers: function () { A.openCareers && A.openCareers(); },
      upload: function () { A.openUpload && A.openUpload(); },
      music: function () { showHub('music'); },
      more: function () { showHub('home'); },
      settings: function () { showTab('profile'); },
      support: function () { openUrl(SITE + '/support.html'); }
    };
    (map[k] || function () {})();
  }
  function openUrl(u) { try { var br = plugin('Browser'); if (br && isNative()) { br.open({ url: u }); return; } } catch (e) {} W.open(u, '_blank', 'noopener'); }
  A.openUrl = openUrl; A.openSide = openSide;

  /* ---------------- Safety Shield ---------------- */
  function openShield() {
    var body = '<p class="v13-note" style="margin-top:0">Your safety tools, one tap away.</p>' +
      '<button type="button" style="width:100%;margin:6px 0;background:#b91c1c" data-v13="shield-sos">🆘 SOS — share live location</button>' +
      '<button type="button" class="secondary" style="width:100%;margin:6px 0" data-v13="shield-check">⏱️ Check on me</button>' +
      '<button type="button" class="secondary" style="width:100%;margin:6px 0" data-v13="shield-home">🏠 Made it home</button>' +
      '<button type="button" class="secondary" style="width:100%;margin:6px 0" data-v13="go" data-go="safety">Safety Center</button>';
    openBottom('🛡️ Safety Shield', body, '', { auto: true });
  }
  A.openShield = openShield;

  /* ---------------- Home showcase ---------------- */
  var ADD_YOURS = ['Show your fit tonight 🔥', 'Your Sunday braai plate 🍖', 'Best view in your city 🌇', 'Your squad, no captions 👯', 'Dezemba mood already ☀️', 'Your go-to amapiano song 🎶', 'Kota or bunny chow? 🥪'];
  function addYoursPrompt() { var d = new Date(), i = (d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % ADD_YOURS.length; return ADD_YOURS[i]; }
  A.addYoursPrompt = addYoursPrompt;
  var fresh = { at: 0, rows: [] };
  async function loadFresh() {
    if (!sb() || !me()) return [];
    if (Date.now() - fresh.at < 60000) return fresh.rows;
    var r = await sb().from('post_media').select('post_id,path,thumb_path,position,created_at').order('created_at', { ascending: false }).limit(40);
    var rows = (r.data || []), seen = {}, out = [];
    rows.forEach(function (x) { if (seen[x.post_id]) return; seen[x.post_id] = 1; out.push(x); });
    if (out.length < 9) {
      var p = await sb().from('posts').select('id,image_path,created_at').not('image_path', 'is', null).order('created_at', { ascending: false }).limit(30);
      (p.data || []).forEach(function (x) { if (!seen[x.id]) { seen[x.id] = 1; out.push({ post_id: x.id, path: x.image_path, created_at: x.created_at }); } });
    }
    var ids = out.map(function (x) { return x.post_id; }), likes = {};
    if (ids.length) { var l = await sb().from('post_likes').select('post_id').in('post_id', ids); (l.data || []).forEach(function (x) { likes[x.post_id] = (likes[x.post_id] || 0) + 1; }); }
    out.forEach(function (x) { x.likes = likes[x.post_id] || 0; });
    fresh = { at: Date.now(), rows: out.slice(0, 12) };
    return fresh.rows;
  }
  A.invalidateFresh = function () { fresh.at = 0; };
  var spot = { at: 0, rows: [] };
  async function loadCheckinsTonight() {
    if (!sb() || !me()) return [];
    if (Date.now() - spot.at < 60000) return spot.rows;
    var since = new Date(Date.now() - 12 * 3600000).toISOString();
    var r = await sb().from('check_ins').select('place_name,venue_key,city,user_id,created_at').gte('created_at', since).order('created_at', { ascending: false }).limit(80);
    var by = {};
    (r.data || []).forEach(function (x) { var k = x.venue_key || slug(x.place_name); if (!x.place_name) return; (by[k] = by[k] || { key: k, name: x.place_name, city: x.city, n: 0, users: {} }); if (!by[k].users[x.user_id]) { by[k].users[x.user_id] = 1; by[k].n++; } });
    spot = { at: Date.now(), rows: Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 10) };
    return spot.rows;
  }
  A.loadCheckinsTonight = loadCheckinsTonight;
  async function paintShowcase() {
    var feed = $('feed'); if (!feed) return;
    var box = $('v13Show');
    if (!box) {
      box = D.createElement('div'); box.id = 'v13Show';
      var anchor = $('homeChips') || $('storiesRow');
      anchor.parentNode.insertBefore(box, anchor.nextSibling);
    }
    var s = S(), dataSaver = s && s.dataSaver;
    var h = '<div class="v13-composer">' + avatar({ display_name: myName() }, 36) +
      '<button type="button" class="v13-cbtn" data-v13="create-post">What’s the vibe today?</button>' +
      '<button type="button" class="v13-ic" data-v13="create-post" aria-label="Photos from gallery">📷</button>' +
      '<button type="button" class="v13-ic" data-v13="camera" aria-label="Open camera">📸</button></div>' +
      '<div class="v13-addyours"><span style="font-size:1.4rem">✨</span><b>Add Yours: ' + esc(addYoursPrompt()) + '</b><button type="button" data-v13="addyours">Add yours</button></div>';
    box.innerHTML = h + '<div id="v13ShowLive"></div>';
    if (!me() || !sb()) return;
    try {
      var rows = await loadFresh(), ci = await loadCheckinsTonight(), mem = A.memoriesToday ? await A.memoriesToday() : [];
      var live = $('v13ShowLive'); if (!live) return;
      var o = '';
      if (mem.length) o += '<div class="v13-card" style="display:flex;gap:10px;align-items:center"><span style="font-size:1.5rem">🗓️</span><div style="flex:1"><b>On this day</b><div class="v13-note">' + mem.length + ' memor' + (mem.length === 1 ? 'y' : 'ies') + ' from past years</div></div><button type="button" style="width:auto" data-v13="go" data-go="memories">Look back</button></div>';
      if (rows.length) {
        o += '<div class="v13-sec"><h4>📸 Fresh photos</h4><button type="button" data-v13="fresh-all">See all</button></div><div class="v13-tiles">' +
          rows.slice(0, 6).map(function (x) {
            var u = pubUrl('post-images', x.thumb_path || x.path);
            return '<button type="button" class="v13-tile" data-v13="post" data-id="' + esc(x.post_id) + '">' + (dataSaver ? '<span class="v13-tl">Tap to view</span>' : '<img src="' + esc(u) + '" alt="" loading="lazy">') + (x.likes ? '<span class="v13-tl">♥ ' + x.likes + '</span>' : '') + '</button>';
          }).join('') + '</div>';
      }
      if (ci.length) o += '<div class="v13-sec"><h4>📍 Checked in tonight</h4><button type="button" data-v13="tab" data-tab="tonight">Tonight</button></div><div class="v13-hrow">' +
        ci.map(function (v) { return '<button type="button" class="v13-pill" data-v13="venue" data-key="' + esc(v.key) + '" data-name="' + esc(v.name) + '">📍 ' + esc(v.name) + ' · ' + v.n + '</button>'; }).join('') + '</div>';
      live.innerHTML = o;
    } catch (e) {}
  }
  A.paintShowcase = paintShowcase;
  function dropPlacesChip() {
    if (typeof homeChipDefs !== 'function' || homeChipDefs._v13) return;
    var _h = homeChipDefs;
    homeChipDefs = function () { return _h.apply(this, arguments).filter(function (x) { return x[0] !== 'places'; }); };
    homeChipDefs._v13 = true;
  }

  /* ---------------- Vibe Radio mini-player (shared) ---------------- */
  function ensureMini() {
    if ($('v13Mini')) return;
    var m = D.createElement('div'); m.id = 'v13Mini'; m.className = 'v13-mini';
    m.innerHTML = '<span style="font-size:1.4rem">📻</span><button type="button" class="v13-mt" data-v13="tab" data-tab="radio13"><b id="v13MiniT">Vibe Radio</b><small id="v13MiniS"></small></button>' +
      '<button type="button" class="v13-mb secondary" data-v13="radio-skip" aria-label="Next">⏭</button><button type="button" class="v13-mb" data-v13="radio-toggle" id="v13MiniP" aria-label="Play or pause">⏸</button>';
    D.body.appendChild(m);
  }
  A.mini = function (on, title, sub, playing) {
    ensureMini(); var m = $('v13Mini');
    m.classList.toggle('on', !!on);
    if (title != null) $('v13MiniT').textContent = title;
    if (sub != null) $('v13MiniS').textContent = sub;
    if (playing != null) $('v13MiniP').textContent = playing ? '⏸' : '▶';
  };

  /* ---------------- click routing ---------------- */
  var handlers = {};
  A.on = function (name, fn) { handlers[name] = fn; };
  D.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-v13]'); if (!t) return;
    var k = t.getAttribute('data-v13');
    var core = {
      sback: sheetBack, sclose: sheetClose, bclose: closeBottom,
      bgrab: function () { var p = D.querySelector('#v13Bottom .v13-panel'); if (p) p.classList.toggle('full'); },
      side: openSide, 'side-close': closeSide, go: function () { go(t.getAttribute('data-go')); },
      'invite-app': function () { closeSide(); A.inviteApp(); },
      shield: openShield,
      'shield-sos': function () { closeBottom(); try { openSos(); } catch (er) {} },
      'shield-check': function () { closeBottom(); A.openCheckOnMe && A.openCheckOnMe(); },
      'shield-home': function () { closeBottom(); A.madeItHome && A.madeItHome(); },
      tab: function () { closeBottom(); sheetClose(); showTab(t.getAttribute('data-tab')); },
      'share-native': function () { var o = A._share || {}; closeBottom(); share(o); },
      'share-copy': function () { var o = A._share || {}; closeBottom(); var u = o.url || linkFor(o.kind, o.id); try { navigator.clipboard.writeText(u).then(function () { toast('Link copied'); }); } catch (er) { toast(u); } },
      'share-dm': function () { var o = A._share || {}; closeBottom(); if (o.dm) o.dm(); },
      'share-story': function () { var o = A._share || {}; closeBottom(); if (o.story) o.story(); },
      fresh: null
    };
    var fn = core[k] || handlers[k];
    if (!fn) return;
    e.preventDefault(); e.stopPropagation();
    try { var r = fn(t, e); if (r && r.catch) r.catch(function (er) { toast((er && er.message) || 'Something went wrong'); }); } catch (er) { toast((er && er.message) || 'Something went wrong'); }
  }, true);
  A.on('post', function (t) { if (W.avV12 && avV12.openPost) avV12.openPost(t.getAttribute('data-id')); });
  A.on('fresh-all', function () {
    openSheet('Fresh photos', async function (body) {
      fresh.at = 0; var rows = await loadFresh();
      body.innerHTML = rows.length ? '<div class="v13-tiles" style="padding:0">' + rows.map(function (x) { return '<button type="button" class="v13-tile" data-v13="post" data-id="' + esc(x.post_id) + '"><img src="' + esc(pubUrl('post-images', x.thumb_path || x.path)) + '" alt="" loading="lazy">' + (x.likes ? '<span class="v13-tl">♥ ' + x.likes + '</span>' : '') + '</button>'; }).join('') + '</div>' : '<p class="v13-empty">No photos yet. Be the first to post one.</p>';
    });
  });

  /* Android back / Escape closes our layers first */
  D.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if ($('v13Bottom') && $('v13Bottom').classList.contains('open')) closeBottom(); else if (sheetOpen()) sheetBack(); else closeSide(); });
  A.handleBack = function () {
    if (A.cameraOpen && A.cameraOpen()) { A.closeCamera(); return true; }
    if (A.layerOpen && A.layerOpen()) { A.closeLayer(); return true; }
    if ($('v13Bottom') && $('v13Bottom').classList.contains('open')) { closeBottom(); return true; }
    if (sheetOpen()) { sheetBack(); return true; }
    var s = $('v13Side'); if (s && s.classList.contains('open')) { closeSide(); return true; }
    return false;
  };
  try { var app = plugin('App'); if (app && app.addListener) app.addListener('backButton', function () { A.handleBack(); }); } catch (e) {}

  /* edge swipe opens the sidebar (not while a camera or sheet is open) */
  var sx = null, sy = 0;
  D.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = (t.clientX < 18 && !sheetOpen() && !(A.cameraOpen && A.cameraOpen())) ? t.clientX : null; sy = t.clientY; }, { passive: true });
  D.addEventListener('touchend', function (e) { if (sx == null) return; var t = e.changedTouches[0]; if (t.clientX - sx > 60 && Math.abs(t.clientY - sy) < 50) openSide(); sx = null; }, { passive: true });

  /* ---------------- boot ---------------- */
  function boot() {
    injectCss(); buildHeader(); buildNav(); wrapShowTab(); dropPlacesChip(); ensureMini();
    try { if (typeof renderHomeChips === 'function') renderHomeChips(); } catch (e) {}
    paintShowcase();
    if (typeof renderStories === 'function' && !renderStories._v13) { var _rs = renderStories; renderStories = function () { var r = _rs.apply(this, arguments); if (A.decorateStories) A.decorateStories(); return r; }; renderStories._v13 = true; }
    setTimeout(consumeHash, 800);
    var tries = 0, iv = setInterval(function () { tries++; if (me() || tries > 20) { clearInterval(iv); paintShowcase(); if (A.afterSignIn) A.afterSignIn(); } }, 1500);
    if (A.boots) A.boots.forEach(function (f) { try { f(); } catch (e) {} });
  }
  A.boots = A.boots || [];
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 120); }); else setTimeout(boot, 120);
})();
