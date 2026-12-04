/* Afro Vibe 1.2 layer: search+tags, cloud follows/stories, privacy, carousels, profile Media/Collections,
   sharing + deep links, invites, find friends, welcome flow, text size. Loads after av-cloud.js. */
(function () {
  'use strict';
  var W = window, D = document;
  var V = { pendingMedia: [], reqCount: 0, sugCache: null, sugAt: 0, stack: [], myPriv: null };
  var INTERESTS = ['Amapiano', 'Afrobeats', 'Nightlife', 'Food', 'Travel', 'Sports', 'Fashion', 'Art', 'Comedy', 'Dance', 'Tech', 'Business', 'Fitness', 'Gaming', 'Faith', 'Culture'];
  var SITE = 'https://afrovibe.co';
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
    return u ? '<img class="v12-av" style="' + st + '" src="' + esc(u) + '" alt="">' : '<span class="v12-av v12-av-i" style="' + st + '">' + initial(p && p.display_name) + '</span>';
  }

  /* ---------------- text size + readable contrast ---------------- */
  var TS = { normal: 100, large: 115, xl: 130 };
  function textSize() { var k = 'normal'; try { k = localStorage.getItem('av_text_size') || 'normal'; } catch (e) {} return TS[k] ? k : 'normal'; }
  function applyTextSize() { var k = textSize(); D.documentElement.style.fontSize = TS[k] + '%'; D.documentElement.setAttribute('data-ts', k); }
  function setTextSize(k) { try { localStorage.setItem('av_text_size', k); } catch (e) {} applyTextSize(); }
  applyTextSize();

  var CSS = '' +
    'html:not([data-theme="light"]){--muted:#c9c9d6;}' +
    '.legal,.handle,.location,.post-meta,.person-stats{color:var(--muted);}' +
    '.legal{font-size:.84rem;line-height:1.45;}' +
    'input::placeholder,textarea::placeholder{color:#9d9dab;opacity:1;}' +
    'html[data-ts="large"] button,html[data-ts="xl"] button{min-height:44px;}' +
    '#v12Sheet{position:fixed;inset:0;z-index:9000;background:var(--bg,#0c0c0f);color:var(--text,#f8f8fc);display:none;flex-direction:column;max-width:480px;margin:0 auto;}' +
    '#v12Sheet.open{display:flex;}' +
    '.v12-head{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border,#2e2e38);flex-shrink:0;}' +
    '.v12-head h3{flex:1;margin:0;font-size:1.05rem;text-align:center;}' +
    '.v12-head button{width:auto;min-width:44px;padding:8px 12px;background:transparent;box-shadow:none;border:1px solid var(--border,#2e2e38);color:var(--text,#f8f8fc);}' +
    '.v12-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 14px 40px;}' +
    '.v12-av{border-radius:50%;object-fit:cover;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}' +
    '.v12-av-i{background:linear-gradient(135deg,#7c3aed,#de3831);color:#fff;font-weight:800;}' +
    '.v12-hero{text-align:center;}.v12-hero h2{margin:8px 0 2px;font-size:1.25rem;}' +
    '.v12-stats{display:flex;justify-content:center;gap:22px;margin:12px 0;}.v12-stats button{background:none;border:0;box-shadow:none;width:auto;padding:4px 8px;color:var(--text);min-height:0;}' +
    '.v12-stats b{display:block;font-size:1.15rem;}.v12-stats span{font-size:.78rem;color:var(--muted);}' +
    '.v12-row{display:flex;gap:8px;margin:8px 0;}.v12-row>button{flex:1;}' +
    '.v12-tabs{display:flex;border-bottom:1px solid var(--border,#2e2e38);margin:14px -14px 10px;}' +
    '.v12-tabs button{flex:1;background:none;border:0;border-bottom:2px solid transparent;border-radius:0;box-shadow:none;color:var(--muted);padding:12px 4px;}' +
    '.v12-tabs button.on{color:var(--text);border-bottom-color:var(--accent-soft,#a78bfa);font-weight:700;}' +
    '.v12-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;}' +
    '.v12-cell{position:relative;aspect-ratio:1;background:#18181d;overflow:hidden;border:0;padding:0;border-radius:4px;cursor:pointer;display:block;width:100%;min-height:0;}' +
    '.v12-cell img{width:100%;height:100%;object-fit:cover;display:block;}' +
    '.v12-cell .v12-multi{position:absolute;top:5px;right:6px;background:rgba(0,0,0,.6);color:#fff;border-radius:8px;font-size:.7rem;padding:1px 6px;}' +
    '.v12-cell .v12-txt{padding:8px;font-size:.78rem;text-align:left;color:var(--muted);overflow:hidden;height:100%;}' +
    '.v12-li{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border,#2e2e38);}' +
    '.v12-li .v12-main{flex:1;min-width:0;text-align:left;background:none;border:0;box-shadow:none;color:var(--text);padding:0;min-height:0;width:auto;}' +
    '.v12-li .v12-main b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.v12-li .v12-main small{color:var(--muted);display:block;}' +
    '.v12-li>button.v12-btn{width:auto;padding:8px 14px;font-size:.85rem;flex-shrink:0;}' +
    '.v12-car{position:relative;margin:0 -14px;}.v12-car-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;}' +
    '.v12-car-track::-webkit-scrollbar{display:none;}.v12-car-track img{flex:0 0 100%;width:100%;scroll-snap-align:center;max-height:70vh;object-fit:cover;display:block;}' +
    '.v12-dots{display:flex;justify-content:center;gap:5px;padding:7px 0 2px;}.v12-dots i{width:6px;height:6px;border-radius:50%;background:#6b6b7a;display:block;}.v12-dots i.on{background:var(--accent-soft,#a78bfa);}' +
    '.v12-count{position:absolute;top:8px;right:20px;background:rgba(0,0,0,.6);color:#fff;border-radius:10px;font-size:.72rem;padding:2px 8px;}' +
    'article.post .v12-car{margin:0;}article.post .v12-car-track img{max-height:420px;}' +
    '.v12-pill{display:inline-block;border:1px solid var(--border,#2e2e38);border-radius:99px;padding:6px 12px;margin:3px;font-size:.86rem;background:transparent;color:var(--text);width:auto;min-height:0;}' +
    '.v12-pill.on{background:var(--accent,#7c3aed);border-color:var(--accent,#7c3aed);color:#fff;}' +
    '.v12-hrow{display:flex;gap:10px;overflow-x:auto;padding:4px 14px 8px;scrollbar-width:none;}.v12-hrow::-webkit-scrollbar{display:none;}' +
    '.v12-sug{flex:0 0 138px;border:1px solid var(--border,#2e2e38);background:var(--card,#18181d);border-radius:14px;padding:12px 8px;text-align:center;}' +
    '.v12-sug b{display:block;font-size:.9rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:6px;}.v12-sug small{display:block;color:var(--muted);font-size:.74rem;min-height:2.2em;}' +
    '.v12-sug button.v12-fb{width:100%;padding:7px;font-size:.84rem;margin-top:6px;}' +
    '.v12-sec{display:flex;align-items:center;justify-content:space-between;padding:6px 14px 0;}.v12-sec h4{margin:0;font-size:.95rem;}.v12-sec button{width:auto;padding:4px 8px;min-height:0;background:none;box-shadow:none;border:0;color:var(--accent-lite,#c4b5fd);font-size:.82rem;}' +
    '.v12-banner{margin:8px 14px;padding:10px 12px;border-radius:14px;border:1px solid var(--border);background:color-mix(in srgb,var(--accent) 14%,transparent);display:flex;gap:8px;align-items:center;justify-content:space-between;font-weight:650;font-size:.9rem;}.v12-banner button{width:auto;padding:7px 12px;font-size:.82rem;}' +
    '.v12-prog{display:flex;gap:6px;margin:10px 0;}.v12-prog i{flex:1;height:10px;border-radius:6px;background:#2e2e38;display:block;}.v12-prog i.on{background:linear-gradient(90deg,#ffb612,#de3831);}' +
    '.v12-link{word-break:break-all;background:#101015;border:1px dashed var(--border);border-radius:10px;padding:10px;font-size:.88rem;margin:8px 0;}' +
    '.v12-opt{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--border,#2e2e38);}.v12-opt label{flex:1;}' +
    '.v12-seg{display:flex;gap:6px;margin:6px 0 12px;}.v12-seg button{flex:1;padding:10px 4px;font-size:.88rem;background:transparent;border:1px solid var(--border);box-shadow:none;color:var(--text);}.v12-seg button.on{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:700;}' +
    '.v12-thumbs{display:flex;gap:6px;overflow-x:auto;margin:6px 0;padding-top:6px;}.v12-thumbs div{position:relative;flex:0 0 64px;height:64px;}.v12-thumbs img{width:64px;height:64px;object-fit:cover;border-radius:8px;}.v12-thumbs button{position:absolute;top:-4px;right:-4px;width:22px;height:22px;min-height:0;padding:0;border-radius:50%;font-size:.7rem;background:#000;}' +
    '.v12-com{padding:7px 0;font-size:.92rem;border-bottom:1px solid var(--border);}.v12-com b{margin-right:4px;}' +
    '.v12-act{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;}.v12-act button{width:auto;padding:8px 13px;font-size:.88rem;}' +
    '.v12-inp{display:flex;gap:8px;margin-top:8px;}.v12-inp input{flex:1;margin:0;}.v12-inp button{width:auto;}' +
    '.v12-empty{text-align:center;color:var(--muted);padding:26px 8px;font-size:.92rem;}' +
    '.v12-lock{text-align:center;padding:28px 10px;color:var(--muted);}.v12-lock b{display:block;font-size:2rem;margin-bottom:6px;}' +
    '#v12SearchExtra{display:none;margin-top:8px;padding:8px 12px 12px;background:var(--card,#16161c);border:1px solid var(--border,#2e2e38);border-radius:16px;max-height:min(50vh,380px);overflow-x:hidden;overflow-y:auto;position:relative;z-index:9;}' +
    '#v12SearchExtra:not(.hidden){display:block;}' +
    '#v12SearchExtra h5{margin:10px 0 6px;font-size:.82rem;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;}' +
    '.v12-switch{position:relative;flex:0 0 52px;width:52px;height:32px;align-self:center;}' +
    '.v12-switch input{position:absolute;inset:0;opacity:0;margin:0;width:100%;height:100%;cursor:pointer;z-index:2;}' +
    '.v12-switch i{pointer-events:none;display:block;width:52px;height:32px;border-radius:16px;background:#3a3a46;transition:background .15s ease;}' +
    '.v12-switch i::after{content:"";position:absolute;top:3px;left:3px;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.4);transition:transform .15s ease;}' +
    '.v12-switch input:checked + i{background:#7c3aed;}' +
    '.v12-switch input:checked + i::after{transform:translateX(20px);}' +
    '.v12-switch input:focus-visible + i{outline:2px solid #a78bfa;outline-offset:2px;}' +
    '.v12-hero-art{font-size:2.6rem;text-align:center;margin:4px 0;}' +
    '.v12-founding{display:inline-block;margin:6px 0 0;padding:3px 10px;border-radius:999px;font-size:.72rem;font-weight:800;letter-spacing:.02em;background:linear-gradient(90deg,#ffb612,#de3831);color:#140b08;vertical-align:middle;}' +
    'h2 .v12-founding{margin-left:8px;margin-top:0;font-size:.68rem;}' +
    '.v12-free-note{text-align:center;margin:8px 14px 0;padding:8px 12px;border-radius:12px;background:color-mix(in srgb,#ffb612 16%,transparent);color:var(--text);font-size:.88rem;}' +
    '#premiumModal .plan-price.v12-free-now{color:#ffb612;font-weight:800;}' +
    '#premiumModal .v12-free-note{text-align:left;margin:8px 0 12px;}';
  function injectCss() { if ($('v12Css')) return; var s = D.createElement('style'); s.id = 'v12Css'; s.textContent = CSS; D.head.appendChild(s); }

  /* ---------------- sheet stack ---------------- */
  function ensureSheet() {
    if ($('v12Sheet')) return;
    var d = D.createElement('div'); d.id = 'v12Sheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = '<div class="v12-head"><button type="button" data-v12="back" aria-label="Back">←</button><h3 id="v12Title"></h3><button type="button" data-v12="close" aria-label="Close">✕</button></div><div class="v12-body" id="v12Body"></div>';
    D.body.appendChild(d);
  }
  function openSheet(title, renderFn) { ensureSheet(); V.stack.push({ title: title, fn: renderFn }); paintSheet(); }
  function paintSheet() {
    var top = V.stack[V.stack.length - 1], sh = $('v12Sheet');
    if (!sh) return;
    if (!top) { sh.classList.remove('open'); return; }
    sh.classList.add('open');
    $('v12Title').textContent = top.title;
    var body = $('v12Body'); body.innerHTML = '<p class="v12-empty">Loading…</p>';
    var tok = top.tok = Math.random();
    Promise.resolve(top.fn(body, function () { return V.stack[V.stack.length - 1] === top && top.tok === tok; })).catch(function (e) {
      body.innerHTML = '<p class="v12-empty">Could not load this. ' + esc((e && e.message) || '') + '</p>';
    });
  }
  function back() { V.stack.pop(); paintSheet(); }
  function closeAll() { V.stack = []; paintSheet(); }
  function refresh() { paintSheet(); }
  function needSignIn() { if (me() && sb()) return false; toast('Sign in with an email code (Me tab) to use this.'); return true; }

  /* ---------------- images ---------------- */
  function blobToDataUrl(b) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(b); }); }
  function compressFile(file, maxEdge, maxBytes) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('read')); };
      img.onload = function () {
        URL.revokeObjectURL(url);
        var scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale), q = 0.86;
        (function attempt() {
          var c = D.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
          c.toBlob(function (b) {
            if (!b) return reject(new Error('encode'));
            if (b.size > maxBytes && q > 0.45) { q -= 0.1; return attempt(); }
            if (b.size > maxBytes && w > 600) { w = Math.round(w * 0.8); h = Math.round(h * 0.8); q = 0.8; return attempt(); }
            blobToDataUrl(b).then(function (d) { resolve({ blob: b, dataUrl: d, w: w, h: h }); });
          }, 'image/jpeg', q);
        })();
      };
      img.src = url;
    });
  }
  var MAXB = 950000;

  /* ---------------- carousel ---------------- */
  function carousel(urls) {
    urls = (urls || []).filter(Boolean);
    if (!urls.length) return '';
    if (urls.length === 1) return '<div class="v12-car"><div class="v12-car-track"><img src="' + esc(urls[0]) + '" alt="" loading="lazy"></div></div>';
    return '<div class="v12-car" data-n="' + urls.length + '"><div class="v12-car-track">' + urls.map(function (u) { return '<img src="' + esc(u) + '" alt="" loading="lazy">'; }).join('') + '</div>' +
      '<span class="v12-count">1/' + urls.length + '</span><div class="v12-dots">' + urls.map(function (_, i) { return '<i' + (i === 0 ? ' class="on"' : '') + '></i>'; }).join('') + '</div></div>';
  }
  D.addEventListener('scroll', function (e) {
    var t = e.target; if (!t || !t.classList || !t.classList.contains('v12-car-track')) return;
    var i = Math.round(t.scrollLeft / Math.max(t.clientWidth, 1)), car = t.parentNode;
    var dots = car.querySelectorAll('.v12-dots i'); for (var k = 0; k < dots.length; k++) dots[k].classList.toggle('on', k === i);
    var c = car.querySelector('.v12-count'); if (c) c.textContent = (i + 1) + '/' + dots.length;
  }, true);

  /* ---------------- data helpers ---------------- */
  async function attachMedia(rows) {
    var ids = rows.map(function (r) { return r.id; }), map = {};
    if (ids.length) {
      var m = await sb().from('post_media').select('post_id,path,position').in('post_id', ids).order('position');
      (m.data || []).forEach(function (x) { (map[x.post_id] = map[x.post_id] || []).push(pubUrl('post-images', x.path)); });
    }
    rows.forEach(function (r) { r.media = (map[r.id] && map[r.id].length) ? map[r.id] : (r.image_path ? [pubUrl('post-images', r.image_path)] : []); });
    return rows;
  }
  var POSTCOLS = 'id,author_id,author_name,body,image_path,location,tags,created_at';
  async function profilesByIds(ids) {
    ids = Array.from(new Set(ids.filter(Boolean))); var out = {};
    if (!ids.length) return out;
    var r = await sb().from('people_directory').select('id,display_name,handle,city,avatar_path,is_private,interests').in('id', ids);
    (r.data || []).forEach(function (p) { out[p.id] = p; });
    return out;
  }
  function cellHtml(p) {
    var cover = p.media && p.media[0];
    return '<button type="button" class="v12-cell" data-v12="post" data-id="' + esc(p.id) + '">' +
      (cover ? '<img src="' + esc(cover) + '" alt="" loading="lazy">' + (p.media.length > 1 ? '<span class="v12-multi">⧉ ' + p.media.length + '</span>' : '') : '<div class="v12-txt">' + esc((p.body || '').slice(0, 90)) + '</div>') + '</button>';
  }
  function personRow(p, extra) {
    return '<div class="v12-li">' + avatar(p, 44) + '<button type="button" class="v12-main" data-v12="profile" data-id="' + p.id + '"><b>' + esc(p.display_name) + (p.is_private ? ' 🔒' : '') + '</b><small>' + (p.handle ? '@' + esc(p.handle) : '') + (p.city ? ' · ' + esc(p.city) : '') + '</small></button>' + (extra || '') + '</div>';
  }

  /* ---------------- follow ---------------- */
  async function relation(id) { var r = await sb().from('follows').select('status').eq('follower_id', me()).eq('followee_id', id).maybeSingle(); return r.data ? r.data.status : null; }
  async function followToggle(id, name) {
    if (needSignIn()) return null;
    var rel = await relation(id), res;
    if (rel) { res = await sb().from('follows').delete().eq('follower_id', me()).eq('followee_id', id); if (res.error) { toast(res.error.message); return rel; } toast('Unfollowed' + (name ? ' ' + name : '')); rel = null; }
    else {
      res = await sb().from('follows').insert({ follower_id: me(), followee_id: id }); if (res.error) { toast(res.error.message || 'Could not follow'); return rel; }
      rel = await relation(id); toast(rel === 'pending' ? 'Request sent. ' + (name || 'They') + ' needs to approve it.' : 'Following ' + (name || ''));
    }
    syncLocalFollowing(id, rel === 'accepted'); V.sugCache = null;
    return rel;
  }
  function syncLocalFollowing(id, on) {
    var s = S(); if (!s) return; s.following = s.following || []; var k = 'cloud:' + id, i = s.following.indexOf(k);
    if (on && i < 0) s.following.push(k); if (!on && i >= 0) s.following.splice(i, 1);
    try { save(); } catch (e) {}
  }
  async function pullFollows() {
    if (!sb() || !me()) return;
    var r = await sb().from('follows').select('follower_id,followee_id,status').or('follower_id.eq.' + me() + ',followee_id.eq.' + me());
    var s = S(); if (!s || r.error) return;
    var mine = (r.data || []).filter(function (x) { return x.follower_id === me() && x.status === 'accepted'; }).map(function (x) { return 'cloud:' + x.followee_id; });
    s.following = (s.following || []).filter(function (x) { return String(x).indexOf('cloud:') !== 0; }).concat(mine);
    V.reqCount = (r.data || []).filter(function (x) { return x.followee_id === me() && x.status === 'pending'; }).length;
    try { save(); } catch (e) {}
    paintHome();
  }
  function relBtn(rel, id, name) {
    var label = rel === 'accepted' ? 'Following' : rel === 'pending' ? 'Requested' : 'Follow';
    return '<button type="button" class="' + (rel === 'accepted' ? '' : 'secondary') + '" data-v12="follow" data-id="' + esc(id) + '" data-name="' + esc(name || '') + '">' + label + '</button>';
  }

  /* ---------------- profile (posts / media / collections) ---------------- */
  function openProfile(id) {
    if (!id) return;
    V.curProfile = id; if (!V.profileTab || V.profileTab.id !== id) V.profileTab = { id: id, tab: 'posts' };
    var pm = $('personModal'); if (pm) pm.classList.add('hidden');
    openSheet('Profile', async function (body, alive) {
      var q = await sb().from('profiles').select('id,display_name,handle,bio,city,country,avatar_path,interests,is_private,who_can_message,is_founding').eq('id', id).maybeSingle();
      var p = q.data; if (!p) { body.innerHTML = '<p class="v12-empty">This profile is not available.</p>'; return; }
      var mine = id === me();
      var c = await sb().rpc('follow_counts', { uid: id });
      var cc = (c.data && c.data[0]) || { followers: 0, following: 0, my_status: null };
      var canSee = mine || !p.is_private || cc.my_status === 'accepted';
      var posts = [], cols = [], postCount = 0;
      if (canSee) {
        var pr = await sb().from('posts').select(POSTCOLS).eq('author_id', id).order('created_at', { ascending: false }).limit(60);
        posts = await attachMedia(pr.data || []); postCount = posts.length;
        var cr = await sb().from('collections').select('id,name,is_public,collection_items(count)').eq('owner_id', id).order('created_at', { ascending: false });
        cols = cr.data || [];
      }
      if (!alive()) return;
      var msgNote = '';
      if (!mine) {
        if (p.who_can_message === 'nobody') msgNote = 'Not accepting messages';
        else if (p.who_can_message === 'followers' && cc.my_status !== 'accepted') msgNote = 'Follow to message';
      }
      var h = '<div class="v12-hero">' + avatar(p, 92) + '<h2>' + esc(p.display_name) + (p.is_private ? ' 🔒' : '') + (p.is_founding ? ' <span class="v12-founding">Founding member</span>' : '') + '</h2>' +
        '<div class="handle">' + (p.handle ? '@' + esc(p.handle) : '') + (p.city ? ' · ' + esc(p.city) : '') + '</div>' +
        (p.bio ? '<p>' + esc(p.bio) + '</p>' : '') +
        '<div class="tags">' + (p.interests || []).map(function (t) { return '<span class="tag">#' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<div class="v12-stats"><button type="button"><b>' + postCount + '</b><span>Posts</span></button>' +
        '<button type="button" data-v12="people" data-id="' + id + '" data-kind="followers"><b>' + cc.followers + '</b><span>Followers</span></button>' +
        '<button type="button" data-v12="people" data-id="' + id + '" data-kind="following"><b>' + cc.following + '</b><span>Following</span></button></div></div>';
      if (mine) h += '<div class="v12-row"><button type="button" data-v12="privacy">Privacy &amp; settings</button><button type="button" class="secondary" data-v12="invite">Invite friends</button></div>';
      else {
        h += '<div class="v12-row">' + relBtn(cc.my_status, id, p.display_name) + (msgNote ? '<button type="button" class="secondary" disabled>' + msgNote + '</button>' : '<button type="button" class="secondary" data-v12="message" data-id="' + id + '">Message</button>') + '</div>' +
          '<div class="v12-row"><button type="button" class="ghost" data-v12="report-user" data-id="' + id + '" data-name="' + esc(p.display_name) + '">Report</button><button type="button" class="ghost" data-v12="block-user" data-id="' + id + '" data-name="' + esc(p.display_name) + '">Block</button></div>';
      }
      if (!canSee) {
        h += '<div class="v12-lock"><b>🔒</b>This account is private.<br>' + (cc.my_status === 'pending' ? 'Your follow request is waiting for approval.' : 'Follow to request access to their posts, media and collections.') + '</div>';
      } else {
        var tab = V.profileTab.tab;
        h += '<div class="v12-tabs"><button type="button" data-v12="ptab" data-tab="posts" class="' + (tab === 'posts' ? 'on' : '') + '">Posts</button><button type="button" data-v12="ptab" data-tab="media" class="' + (tab === 'media' ? 'on' : '') + '">Media</button><button type="button" data-v12="ptab" data-tab="cols" class="' + (tab === 'cols' ? 'on' : '') + '">Collections</button></div>';
        if (tab === 'media') {
          var withImg = posts.filter(function (x) { return x.media.length; });
          h += withImg.length ? '<div class="v12-grid">' + withImg.map(cellHtml).join('') + '</div>' : '<p class="v12-empty">No photos yet.</p>';
        } else if (tab === 'cols') {
          var vis = cols.filter(function (x) { return mine || x.is_public; });
          h += (mine ? '<div class="v12-row"><button type="button" class="secondary" data-v12="new-collection">＋ New collection</button></div>' : '') +
            (vis.length ? vis.map(function (x) {
              var n = x.collection_items && x.collection_items[0] ? x.collection_items[0].count : 0;
              return '<div class="v12-li"><button type="button" class="v12-main" data-v12="collection" data-id="' + x.id + '"><b>🔖 ' + esc(x.name) + '</b><small>' + n + ' saved post' + (n === 1 ? '' : 's') + (x.is_public ? '' : ' · private') + '</small></button></div>';
            }).join('') : '<p class="v12-empty">' + (mine ? 'Save posts into collections like “Weekend plans” or “Food spots”.' : 'No collections yet.') + '</p>');
        } else {
          h += posts.length ? '<div class="v12-grid">' + posts.map(cellHtml).join('') + '</div>' : '<p class="v12-empty">No posts yet.</p>';
        }
      }
      body.innerHTML = h;
    });
  }
  function peopleList(id, kind) {
    openSheet(kind === 'followers' ? 'Followers' : 'Following', async function (body) {
      var col = kind === 'followers' ? 'follower_id' : 'followee_id', other = kind === 'followers' ? 'followee_id' : 'follower_id';
      var r = await sb().from('follows').select('follower_id,followee_id,status').eq(other, id).eq('status', 'accepted').limit(200);
      var ids = (r.data || []).map(function (x) { return x[col]; }), pm = await profilesByIds(ids);
      var list = ids.map(function (i) { return pm[i]; }).filter(Boolean);
      body.innerHTML = list.length ? list.map(function (p) { return personRow(p); }).join('') : '<p class="v12-empty">Nobody here yet.</p>';
    });
  }

  /* ---------------- post viewer ---------------- */
  var REASONS = ['Spam', 'Harassment', 'Fake profile', 'Inappropriate content', 'Safety concern', 'Other'];
  function openPost(pid) {
    openSheet('Post', async function (body, alive) {
      var r = await sb().from('posts').select(POSTCOLS).eq('id', pid).maybeSingle();
      if (!r.data) { body.innerHTML = '<p class="v12-empty">This post is not available. It may have been removed, or the account is private.</p>'; return; }
      var post = (await attachMedia([r.data]))[0];
      var likes = await sb().from('post_likes').select('user_id').eq('post_id', pid);
      var cm = await sb().from('post_comments').select('id,author_id,author_name,body,created_at').eq('post_id', pid).order('created_at').limit(200);
      var au = (await profilesByIds([post.author_id]))[post.author_id] || { display_name: post.author_name || 'Member', id: post.author_id };
      if (!alive()) return;
      var liked = (likes.data || []).some(function (x) { return x.user_id === me(); }), mine = post.author_id === me();
      V.viewing = post;
      body.innerHTML = '<div class="v12-li" style="border:0;padding-top:0">' + avatar(au, 40) + '<button type="button" class="v12-main" data-v12="profile" data-id="' + post.author_id + '"><b>' + esc(au.display_name) + '</b><small>' + esc(ago(Date.parse(post.created_at))) + (post.location ? ' · 📍 ' + esc(post.location) : '') + '</small></button></div>' +
        carousel(post.media) +
        '<p style="line-height:1.5;margin:10px 0;">' + esc(post.body || '') + '</p>' +
        '<div class="tags">' + (post.tags || []).map(function (t) { return '<button type="button" class="tag" data-v12="tag" data-tag="' + esc(t) + '">#' + esc(t) + '</button>'; }).join('') + '</div>' +
        '<div class="v12-act"><button type="button" class="' + (liked ? '' : 'secondary') + '" data-v12="like" data-id="' + pid + '" data-liked="' + (liked ? 1 : 0) + '">' + (liked ? '♥' : '♡') + ' ' + (likes.data || []).length + '</button>' +
        '<button type="button" class="secondary" data-v12="save" data-id="' + pid + '">🔖 Save</button>' +
        '<button type="button" class="secondary" data-v12="share" data-id="' + pid + '">↗ Share</button>' +
        (mine ? '' : '<button type="button" class="ghost" data-v12="report-post" data-id="' + pid + '" data-uid="' + post.author_id + '" data-name="' + esc(au.display_name) + '">Report</button><button type="button" class="ghost" data-v12="block-user" data-id="' + post.author_id + '" data-name="' + esc(au.display_name) + '">Block</button>') + '</div>' +
        '<h4 style="margin:14px 0 4px">Comments</h4><div id="v12Cmts">' +
        ((cm.data || []).map(function (c) { return '<div class="v12-com"><b>' + esc(c.author_name || 'Member') + '</b>' + esc(c.body) + (c.author_id === me() ? ' <button type="button" class="ghost" style="width:auto;padding:0 6px;min-height:0" data-v12="del-comment" data-id="' + c.id + '">✕</button>' : '') + '</div>'; }).join('') || '<p class="legal">No comments yet.</p>') + '</div>' +
        '<div class="v12-inp"><input id="v12CmtIn" maxlength="500" placeholder="Add a comment"><button type="button" data-v12="comment" data-id="' + pid + '">Send</button></div>';
    });
  }

  /* ---------------- reports / blocks / likes / comments ---------------- */
  function reportSheet(target) {
    V.reportTarget = target;
    openSheet('Report', function (body) {
      body.innerHTML = '<p>Why are you reporting ' + esc(target.name || 'this') + '?</p>' + REASONS.map(function (r) { return '<button type="button" class="secondary" style="width:100%;margin-bottom:8px" data-v12="do-report" data-reason="' + esc(r) + '">' + esc(r) + '</button>'; }).join('') + '<p class="legal">Our safety team reviews every report within 24 hours.</p>';
    });
  }
  async function doReport(reason) {
    var t = V.reportTarget; if (!t || needSignIn()) return;
    var row = { reported_user_id: t.uid || null, reported_name: String(t.name || '').slice(0, 80) || null, target_type: t.type || 'post', target_ref: t.ref || null, reason: reason, excerpt: t.excerpt ? String(t.excerpt).slice(0, 1000) : null };
    var r = await sb().from('content_reports').insert(row);
    toast(r.error ? 'Could not send report: ' + r.error.message : 'Reported. Our safety team reviews every report within 24 hours.');
    back();
    if (!r.error && t.uid && t.uid !== me() && confirm('Also block ' + (t.name || 'this member') + '?')) blockUser12(t.uid, t.name, true);
  }
  async function blockUser12(id, name, skipConfirm) {
    if (needSignIn()) return;
    if (!skipConfirm && !confirm('Block ' + (name || 'this member') + '? Their posts and messages are hidden and they cannot message you.')) return;
    var r = await sb().from('user_blocks').insert({ blocker_id: me(), blocked_id: id });
    if (r.error && r.error.code !== '23505') { toast('Could not block: ' + r.error.message); return; }
    toast((name || 'Member') + ' blocked'); V.sugCache = null;
    try { avCloud.pullFeed(true); } catch (e) {}
    closeAll();
  }
  async function toggleLike(pid, liked) {
    if (needSignIn()) return;
    var r = liked ? await sb().from('post_likes').delete().eq('post_id', pid).eq('user_id', me()) : await sb().from('post_likes').insert({ post_id: pid, user_id: me() });
    if (r.error) { toast(r.error.message); return; }
    refresh();
  }
  async function addComment12(pid) {
    var inp = $('v12CmtIn'); var t = inp && inp.value.trim(); if (!t || needSignIn()) return;
    var r = await sb().from('post_comments').insert({ post_id: pid, author_id: me(), body: t.slice(0, 500) });
    if (r.error) { toast(/row-level|policy/i.test(r.error.message) ? 'This member limits who can comment.' : r.error.message); return; }
    refresh();
  }

  /* ---------------- collections ---------------- */
  function saveSheet(pid) {
    if (needSignIn()) return;
    openSheet('Save to collection', async function (body) {
      var r = await sb().from('collections').select('id,name,is_public').eq('owner_id', me()).order('created_at', { ascending: false });
      var inC = await sb().from('collection_items').select('collection_id').eq('post_id', pid), has = {};
      (inC.data || []).forEach(function (x) { has[x.collection_id] = 1; });
      body.innerHTML = '<div class="v12-row"><input id="v12ColName" maxlength="40" placeholder="New collection name" style="margin:0"><button type="button" style="flex:0 0 auto" data-v12="create-col" data-pid="' + pid + '">Create</button></div>' +
        ((r.data || []).map(function (c) { return '<div class="v12-li"><span class="v12-main"><b>🔖 ' + esc(c.name) + '</b><small>' + (c.is_public ? 'Shown on your profile' : 'Private') + '</small></span><button type="button" class="v12-btn ' + (has[c.id] ? '' : 'secondary') + '" data-v12="toggle-in-col" data-col="' + c.id + '" data-pid="' + pid + '" data-in="' + (has[c.id] ? 1 : 0) + '">' + (has[c.id] ? 'Saved ✓' : 'Save') + '</button></div>'; }).join('') || '<p class="v12-empty">Create your first collection above, for example “Weekend plans”.</p>');
    });
  }
  async function createCollection(name, pid) {
    name = String(name || '').trim().slice(0, 40); if (!name) { toast('Give it a name'); return; }
    var r = await sb().from('collections').insert({ owner_id: me(), name: name }).select('id').maybeSingle();
    if (r.error) { toast(/duplicate|unique/i.test(r.error.message) ? 'You already have that collection' : /row-level/i.test(r.error.message) ? 'You can have up to 20 collections' : r.error.message); return; }
    if (pid && r.data) await sb().from('collection_items').insert({ collection_id: r.data.id, post_id: pid });
    toast(pid ? 'Saved to ' + name : 'Collection created');
    refresh();
  }
  async function toggleInCollection(col, pid, isIn) {
    var r = isIn ? await sb().from('collection_items').delete().eq('collection_id', col).eq('post_id', pid) : await sb().from('collection_items').insert({ collection_id: col, post_id: pid });
    if (r.error) { toast(r.error.message); return; }
    refresh();
  }
  function openCollection(id) {
    openSheet('Collection', async function (body) {
      var c = await sb().from('collections').select('id,name,is_public,owner_id').eq('id', id).maybeSingle();
      if (!c.data) { body.innerHTML = '<p class="v12-empty">Not available.</p>'; return; }
      var it = await sb().from('collection_items').select('post_id,added_at').eq('collection_id', id).order('added_at', { ascending: false });
      var ids = (it.data || []).map(function (x) { return x.post_id; });
      var posts = ids.length ? await attachMedia((await sb().from('posts').select(POSTCOLS).in('id', ids)).data || []) : [];
      var mine = c.data.owner_id === me();
      body.innerHTML = '<h2 style="margin:0 0 4px">🔖 ' + esc(c.data.name) + '</h2><p class="legal">' + posts.length + ' saved post' + (posts.length === 1 ? '' : 's') + (c.data.is_public ? '' : ' · private') + '</p>' +
        (mine ? '<div class="v12-row"><button type="button" class="secondary" data-v12="col-vis" data-id="' + id + '" data-pub="' + (c.data.is_public ? 1 : 0) + '">' + (c.data.is_public ? 'Make private' : 'Show on profile') + '</button><button type="button" class="ghost" data-v12="col-del" data-id="' + id + '">Delete collection</button></div>' : '') +
        (posts.length ? '<div class="v12-grid">' + posts.map(cellHtml).join('') + '</div>' : '<p class="v12-empty">Nothing saved here yet.</p>');
    });
  }

  /* ---------------- search: posts, hashtags, tag directory ---------------- */
  function cleanQ(q) { return String(q || '').replace(/[%_,(){}"\\]/g, ' ').replace(/^#/, '').trim().slice(0, 60); }
  async function searchPosts(q, tagOnly) {
    q = cleanQ(q); if (!q || !sb() || !me()) return [];
    var query = sb().from('posts').select(POSTCOLS).order('created_at', { ascending: false }).limit(tagOnly ? 60 : 12);
    query = tagOnly ? query.contains('tags', [q.toLowerCase()]) : query.or('body.ilike.%' + q + '%,tags.cs.{' + q.toLowerCase() + '}');
    var r = await query; return r.error ? [] : await attachMedia(r.data || []);
  }
  function snippet(p) { return '<div class="v12-li">' + (p.media[0] ? '<img class="v12-av" style="border-radius:8px;width:48px;height:48px" src="' + esc(p.media[0]) + '" alt="">' : '<span class="v12-av v12-av-i" style="border-radius:8px;width:48px;height:48px">✎</span>') + '<button type="button" class="v12-main" data-v12="post" data-id="' + p.id + '"><b>' + esc((p.body || '').slice(0, 70) || 'Photo post') + '</b><small>' + esc(p.author_name || 'Member') + ' · ' + esc(ago(Date.parse(p.created_at))) + '</small></button></div>'; }
  var searchTimer = null;
  function runExtraSearch() {
    var inp = $('homePeopleSearch'), box = $('v12SearchExtra'); if (!inp || !box) return;
    var q = inp.value.trim();
    if (q.length < 2 || !me()) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async function () {
      var posts = await searchPosts(q, false), tags = [];
      try { var t = await sb().rpc('tag_directory', { lim: 100 }), ql = cleanQ(q).toLowerCase(); tags = (t.data || []).filter(function (x) { return x.tag.indexOf(ql) >= 0; }).slice(0, 6); } catch (e) {}
      if (inp.value.trim() !== q) return;
      var h = '';
      if (tags.length) h += '<h5>Hashtags</h5>' + tags.map(function (x) { return '<button type="button" class="v12-pill" data-v12="tag" data-tag="' + esc(x.tag) + '">#' + esc(x.tag) + ' · ' + x.n + '</button>'; }).join('');
      if (posts.length) h += '<h5>Posts</h5>' + posts.map(snippet).join('');
      if (!h) h = '<h5>Posts &amp; hashtags</h5><p class="legal">No posts match “' + esc(q) + '” yet.</p>';
      box.innerHTML = h; box.classList.remove('hidden');
    }, 320);
  }
  function openTag(tag) {
    openSheet('#' + tag, async function (body) {
      var posts = await searchPosts(tag, true);
      body.innerHTML = '<div class="v12-row"><button type="button" class="secondary" data-v12="tag-feed" data-tag="' + esc(tag) + '">Show in my feed</button></div>' + (posts.length ? '<div class="v12-grid">' + posts.map(cellHtml).join('') + '</div>' : '<p class="v12-empty">No posts with #' + esc(tag) + ' yet. Be the first!</p>');
    });
  }
  function openTagDirectory() {
    if (needSignIn()) return;
    openSheet('Tags', async function (body) {
      var r = await sb().rpc('tag_directory', { lim: 60 }), list = r.data || [];
      body.innerHTML = '<p class="legal">Popular hashtags from the last 4 months. Tap one to see its posts.</p>' + (list.length ? list.map(function (x) { return '<button type="button" class="v12-pill" data-v12="tag" data-tag="' + esc(x.tag) + '">#' + esc(x.tag) + ' <small>' + x.n + '</small></button>'; }).join('') : '<p class="v12-empty">No hashtags yet. Add tags when you post.</p>');
    });
  }

  /* ---------------- stories (cloud) ---------------- */
  async function postStory(src, caption, postId) {
    var blob = src;
    if (typeof src === 'string') blob = await (await fetch(src)).blob();
    if (blob.size > 1048576) blob = (await compressFile(blob, 1200, MAXB)).blob;
    var path = me() + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
    var up = await sb().storage.from('story-images').upload(path, blob, { contentType: 'image/jpeg' });
    if (up.error) throw up.error;
    var r = await sb().from('stories').insert({ author_id: me(), media_path: path, caption: String(caption || '').slice(0, 300), expires_at: new Date(Date.now() + 24 * 3600000).toISOString(), post_id: postId || null }).select('id').maybeSingle();
    if (r.error) throw r.error; return r.data && r.data.id;
  }
  async function pullStories() {
    if (!sb() || !me() || !S()) return;
    var now = new Date().toISOString();
    var r = await sb().from('stories').select('id,author_id,media_path,caption,expires_at,created_at,post_id').order('created_at', { ascending: false }).limit(60);
    if (r.error) return;
    var rows = r.data || [], old = rows.filter(function (x) { return x.author_id === me() && x.expires_at <= now; });
    if (old.length) { try { await sb().storage.from('story-images').remove(old.map(function (x) { return x.media_path; }).filter(Boolean)); await sb().from('stories').delete().in('id', old.map(function (x) { return x.id; })); } catch (e) {} }
    rows = rows.filter(function (x) { return x.expires_at > now; });
    var pm = await profilesByIds(rows.map(function (x) { return x.author_id; }));
    var s = S(), cid = (typeof countryId === 'function') ? countryId() : 'za', keep = {};
    s.stories = s.stories || [];
    rows.forEach(function (x) {
      keep[x.id] = 1;
      var nm = x.author_id === me() ? ((typeof myDisplayName === 'function') ? myDisplayName() : 'You') : ((pm[x.author_id] || {}).display_name || 'Member');
      var o = { cloudId: x.id, authorId: x.author_id, user: nm, photo: pubUrl('story-images', x.media_path), caption: x.caption || '', place: '', time: Date.parse(x.created_at), expires: Date.parse(x.expires_at), country: cid, postId: x.post_id };
      var ex = s.stories.filter(function (e) { return e.cloudId === x.id; })[0];
      if (ex) Object.assign(ex, o); else s.stories.unshift(Object.assign({ id: 'cs_' + x.id }, o));
    });
    s.stories = s.stories.filter(function (e) { return !e.cloudId || keep[e.cloudId]; });
    try { save(); renderStories(); } catch (e) {}
  }

  /* ---------------- privacy / settings ---------------- */
  function seg(name, cur, opts, act) { return '<div class="v12-seg">' + opts.map(function (o) { return '<button type="button" data-v12="' + (act || 'setpriv') + '" data-k="' + name + '" data-v="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
  function openPrivacy12() {
    openSheet('Privacy & settings', async function (body) {
      var h = '<h4 style="margin:0 0 4px">Text size</h4><p class="legal" style="margin-top:0">Makes everything in Afro Vibe easier to read.</p>' + seg('ts', textSize(), [['normal', 'Normal'], ['large', 'Large'], ['xl', 'Extra large']], 'settext');
      if (!me() || !sb()) { body.innerHTML = h + '<p class="legal">Sign in with an email code (Me tab) to use private accounts and message or comment limits.</p>'; return; }
      var pr = await sb().from('profiles').select('is_private,who_can_message,who_can_comment').eq('id', me()).maybeSingle();
      var p = pr.data || { is_private: false, who_can_message: 'everyone', who_can_comment: 'everyone' };
      var rq = await sb().from('follows').select('follower_id').eq('followee_id', me()).eq('status', 'pending');
      var pm = await profilesByIds((rq.data || []).map(function (x) { return x.follower_id; }));
      V.reqCount = (rq.data || []).length;
      h += '<h4 style="margin:18px 0 4px">Account</h4><div class="v12-opt"><label for="v12Priv"><b>Private account</b><br><span class="legal">People must send a follow request. Only approved followers see your posts, stories, media and collections.</span></label><span class="v12-switch"><input id="v12Priv" type="checkbox" data-v12="privtoggle" ' + (p.is_private ? 'checked' : '') + '><i></i></span></div>' +
        '<h4 style="margin:18px 0 0">Who can message me</h4>' + seg('who_can_message', p.who_can_message, [['everyone', 'Everyone'], ['followers', 'Followers'], ['nobody', 'Nobody']]) +
        '<h4 style="margin:6px 0 0">Who can comment on my posts</h4>' + seg('who_can_comment', p.who_can_comment, [['everyone', 'Everyone'], ['followers', 'Followers'], ['nobody', 'Nobody']]) +
        '<h4 style="margin:18px 0 4px">Follow requests' + (V.reqCount ? ' (' + V.reqCount + ')' : '') + '</h4>' +
        ((rq.data || []).map(function (x) { var q = pm[x.follower_id]; return q ? personRow(q, '<button type="button" class="v12-btn" data-v12="accept" data-id="' + q.id + '">Accept</button><button type="button" class="v12-btn ghost" data-v12="decline" data-id="' + q.id + '">Decline</button>') : ''; }).join('') || '<p class="legal">No pending requests.</p>') +
        '<h4 style="margin:18px 0 4px">Your data</h4><button type="button" class="secondary" style="width:100%" data-v12="export">Download my data (JSON)</button><p class="legal">Includes your profile, posts, comments, likes, follows, blocks, collections, stories, reports and messages you sent.</p>' +
        '<p class="legal">To delete your account: Me tab → Delete my account.</p>';
      body.innerHTML = h;
    });
  }
  async function setPriv(k, v) {
    if (needSignIn()) return; var o = {}; o[k] = v;
    var r = await sb().from('profiles').update(o).eq('id', me());
    if (r.error) { toast('Could not save: ' + r.error.message); return; }
    toast('Saved'); refresh(); pullFollows();
  }
  async function respond(id, accept) {
    var r = accept ? await sb().from('follows').update({ status: 'accepted' }).eq('follower_id', id).eq('followee_id', me()) : await sb().from('follows').delete().eq('follower_id', id).eq('followee_id', me());
    if (r.error) { toast(r.error.message); return; }
    toast(accept ? 'Request accepted' : 'Request declined'); refresh(); pullFollows();
  }
  async function exportData() {
    if (needSignIn()) return; toast('Preparing your data…');
    var id = me(), out = { exported_at: new Date().toISOString(), account: { id: id, email: (avCloud.user || {}).email || null } }, c = sb();
    async function grab(key, q) { try { var r = await q; out[key] = r.error ? { error: r.error.message } : (r.data || []); } catch (e) { out[key] = { error: String(e.message || e) }; } }
    await Promise.all([
      grab('profile', c.from('profiles').select('*').eq('id', id)), grab('private_details', c.from('profile_private').select('*').eq('user_id', id)),
      grab('posts', c.from('posts').select('*').eq('author_id', id)), grab('post_media', c.from('post_media').select('*').eq('author_id', id)),
      grab('comments', c.from('post_comments').select('*').eq('author_id', id)), grab('likes', c.from('post_likes').select('*').eq('user_id', id)),
      grab('follows', c.from('follows').select('*').or('follower_id.eq.' + id + ',followee_id.eq.' + id)), grab('blocks', c.from('user_blocks').select('*').eq('blocker_id', id)),
      grab('collections', c.from('collections').select('*, collection_items(*)').eq('owner_id', id)), grab('stories', c.from('stories').select('*').eq('author_id', id)),
      grab('reports_sent', c.from('content_reports').select('*').eq('reporter_id', id)), grab('messages_sent', c.from('messages').select('*').eq('sender_id', id)),
      grab('event_rsvps', c.from('event_rsvps').select('*').eq('user_id', id)), grab('check_ins', c.from('check_ins').select('*').eq('user_id', id)),
      grab('entitlements', c.from('entitlements').select('*').eq('user_id', id))
    ]);
    var json = JSON.stringify(out, null, 2), name = 'afro-vibe-my-data-' + new Date().toISOString().slice(0, 10) + '.json';
    try { var file = new File([json], name, { type: 'application/json' }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'My Afro Vibe data' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { var a = D.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; D.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500); toast('Your data was downloaded.'); } catch (e) {}
    openSheet('My data', function (b) { b.innerHTML = '<p class="legal">If nothing downloaded, copy this text and save it as a .json file.</p><textarea id="v12Json" style="width:100%;height:50vh;font-size:.7rem" readonly></textarea><button type="button" style="width:100%" data-v12="copyjson">Copy</button>'; $('v12Json').value = json; });
  }


  /* ---------------- Super User (free for early members) ---------------- */
  async function pullSuperStatus() {
    if (!sb()) return;
    try {
      var r = await sb().rpc('superuser_status'), st = r.data || {};
      V.superFree = !!st.free;
      V.founding = !!st.founding;
      V.memberCount = st.members || 0;
      V.superThreshold = st.threshold || 50000;
      V.superReady = true;
    } catch (e) { return; }
    try { if (typeof applyPremiumUI === 'function') applyPremiumUI(); } catch (e) {}
    try { if (typeof renderSuperMe === 'function') renderSuperMe(); } catch (e) {}
  }
  function paintFreePremium() {
    var box = D.querySelector('#premiumModal .modal-box'), modal = $('premiumModal');
    if (!box || !modal) return;
    var founding = V.founding ? ' <span class="v12-founding">Founding member</span>' : '';
    var on = typeof isSuperUser === 'function' && isSuperUser();
    box.innerHTML = '<h3>Afro Vibe Super User</h3>' +
      '<p class="v12-free-note">Super User is free for early members. We’ll let you know before it becomes a paid plan.</p>' +
      (on ? '<p><span class="super-pill">Super User</span> Super User is free for early members.' + founding + '</p>'
          : '<p class="legal">Sign in (Me tab) to use Super User — it is free for early members.</p>') +
      '<div class="plan-compare"><div class="plan-col super"><h4>Super User</h4>' +
        '<p class="plan-price v12-free-now">Free for now</p>' +
        '<ul><li>No ads</li><li>Super User badge and exclusive themes</li><li>See who viewed your profile</li>' +
        '<li>Priority in friend suggestions</li><li>Voice notes up to 5 minutes</li>' +
        '<li>Early access to events and tickets</li><li>Boost one post a week</li></ul></div></div>' +
      '<button type="button" class="secondary" style="width:100%;margin-top:10px;" data-action="close-premium">Close</button>';
    modal.classList.remove('hidden');
  }
  function relabelPremium() { if (V.superFree) paintFreePremium(); }
  function annotateSuperMe() {
    var box = $('superMeCard'); if (!box || !V.superFree) return;
    var p = box.querySelector('p');
    if (p && /preview is on/i.test(p.textContent || '')) {
      p.innerHTML = '<span class="super-pill">Super User</span> Super User is free for early members.';
    }
    if (V.founding && box.querySelector('.section-card') && !box.querySelector('.v12-founding')) {
      var h = box.querySelector('h4');
      if (h) h.insertAdjacentHTML('afterend', '<span class="v12-founding">Founding member</span>');
    }
    if (!box.querySelector('.v12-free-note')) {
      var card = box.querySelector('.section-card');
      if (card) {
        var n = D.createElement('p'); n.className = 'v12-free-note'; n.style.textAlign = 'left';
        n.style.margin = '8px 0';
        n.textContent = 'Super User is free for early members.';
        var firstP = card.querySelector('p');
        if (firstP) firstP.insertAdjacentElement('afterend', n);
        else card.appendChild(n);
      }
    }
  }

  /* ---------------- invite + referrals ---------------- */
  function inviteText(code) { return 'Join me on Afro Vibe: nightlife, events and people across Africa. ' + SITE + '/?ref=' + code; }
  function refCode() { try { return localStorage.getItem('av_ref') || ''; } catch (e) { return ''; } }
  function openInvite() {
    if (needSignIn()) return;
    openSheet('Invite friends', async function (body) {
      var r = await sb().rpc('referral_stats'), st = r.data || {}, n = st.invited || 0, code = st.code || '';
      var link = SITE + '/?ref=' + code;
      body.innerHTML = '<div class="v12-hero-art">✉️</div><h2 style="text-align:center;margin:0">Invite friends to Afro Vibe</h2>' +
        '<p class="legal" style="text-align:center">Share your link. Friends who join with it are counted on your invite list.</p>' +
        (V.superFree ? '<p class="v12-free-note">Super User is free for early members.</p>' : '') +
        '<p style="text-align:center;margin:10px 0 0"><b>' + n + '</b> friend' + (n === 1 ? '' : 's') + ' joined with your link</p>' +
        '<div class="v12-link">' + esc(link) + '</div>' +
        '<div class="v12-row"><button type="button" data-v12="share-invite" data-code="' + esc(code) + '">Share link</button><button type="button" class="secondary" data-v12="wa-invite" data-code="' + esc(code) + '">WhatsApp</button></div>' +
        '<div class="v12-row"><button type="button" class="secondary" data-v12="copy-invite" data-code="' + esc(code) + '">Copy link</button></div>' +
        '<h4 style="margin:18px 0 4px">Got an invite code?</h4><div class="v12-inp"><input id="v12RefIn" maxlength="12" placeholder="Friend’s code" value="' + esc(refCode()) + '"><button type="button" data-v12="claim">Apply</button></div><p class="legal">Codes work within 3 days of joining.</p>';
    });
  }
  async function claimRef(code) {
    code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12); if (!code || !me()) return;
    var r = await sb().rpc('claim_referral', { code: code }), d = r.data || {}, manual = V.manualClaim; V.manualClaim = false;
    if (d.ok) { toast('Invite applied. Welcome to Afro Vibe!'); try { localStorage.removeItem('av_ref'); } catch (e) {} }
    else if (d.reason === 'already' || d.reason === 'too_late') { try { localStorage.removeItem('av_ref'); } catch (e) {} if (manual) toast(d.reason === 'already' ? 'You already used an invite.' : 'Invite codes work within 3 days of joining.'); }
    else if (manual) toast('That code was not found.');
  }
  try { var rp = new URLSearchParams(location.search).get('ref'); if (rp && /^[A-Za-z0-9]{4,12}$/.test(rp)) localStorage.setItem('av_ref', rp.toLowerCase()); } catch (e) {}

  /* ---------------- find friends + welcome ---------------- */
  async function suggestions(lim) {
    if (V.sugCache && Date.now() - V.sugAt < 60000 && V.sugCache.length >= Math.min(lim, 5)) return V.sugCache;
    var r = await sb().rpc('suggest_people', { lim: lim }); if (r.error) return [];
    V.sugCache = r.data || []; V.sugAt = Date.now(); return V.sugCache;
  }
  function why(p) { var a = []; if (p.mutuals) a.push(p.mutuals + ' mutual'); if (p.same_city) a.push('Same city'); if (p.shared) a.push(p.shared + ' shared interest' + (p.shared > 1 ? 's' : '')); return a.join(' · ') || 'New on Afro Vibe'; }
  function sugCard(p) { return '<div class="v12-sug">' + avatar(p, 56) + '<button type="button" style="all:unset;display:block;cursor:pointer;width:100%" data-v12="profile" data-id="' + p.id + '"><b>' + esc(p.display_name) + '</b></button><small>' + esc(why(p)) + '</small><button type="button" class="v12-fb" data-v12="sug-follow" data-id="' + p.id + '" data-name="' + esc(p.display_name) + '">Follow</button></div>'; }
  function sugDismissed() { try { return Date.now() - Number(localStorage.getItem('av_sug_hide') || 0) < 3 * 86400000; } catch (e) { return false; } }
  async function paintHome() {
    var host = $('v12Home'); if (!host) return;
    if (!me() || !sb()) { host.innerHTML = ''; return; }
    var h = '';
    if (V.reqCount) h += '<div class="v12-banner"><span>👋 ' + V.reqCount + ' follow request' + (V.reqCount > 1 ? 's' : '') + '</span><button type="button" data-v12="privacy">Review</button></div>';
    var list = []; try { if (!sugDismissed()) list = await suggestions(10); } catch (e) {}
    if (list.length) h += '<div class="v12-sec"><h4>Find friends</h4><button type="button" data-v12="dismiss-sug">Hide</button></div><div class="v12-hrow">' + list.map(sugCard).join('') + '</div>';
    h += '<div class="v12-hrow" style="padding-top:0"><button type="button" class="v12-pill" data-v12="tags">#️⃣ Tags</button><button type="button" class="v12-pill" data-v12="invite">🎁 Invite friends</button><button type="button" class="v12-pill" data-v12="myprofile">👤 My profile</button></div>';
    host.innerHTML = h;
  }
  async function sugFollow(id, name, btn) {
    var rel = await followToggle(id, name);
    if (btn) { btn.textContent = rel === 'accepted' ? 'Following' : rel === 'pending' ? 'Requested' : 'Follow'; btn.classList.toggle('secondary', rel !== null && rel !== undefined); }
  }
  function openWelcome() {
    if (needSignIn()) return;
    V.welcomePicked = []; V.stack = [];
    openSheet('Welcome to Afro Vibe', function (body) {
      body.innerHTML = '<div class="v12-hero-art">🌍</div><h2 style="text-align:center;margin:0">What are you into?</h2><p class="legal" style="text-align:center">Pick a few and we’ll find people and plans you’ll love.</p><div style="text-align:center">' +
        INTERESTS.map(function (i) { return '<button type="button" class="v12-pill" data-v12="wint" data-i="' + i + '">' + i + '</button>'; }).join('') + '</div>' +
        '<button type="button" style="width:100%;margin-top:14px" data-v12="wnext">Continue</button><button type="button" class="ghost" style="width:100%" data-v12="wskip">Skip for now</button>';
    });
  }
  async function welcomeStep2() {
    var pick = V.welcomePicked || [];
    if (pick.length) await sb().from('profiles').update({ interests: pick }).eq('id', me());
    V.sugCache = null; V.stack.pop();
    openSheet('People to follow', async function (body) {
      var list = (await suggestions(5)).slice(0, 5);
      body.innerHTML = '<h2 style="text-align:center;margin:0">Follow 5 people to start</h2><p class="legal" style="text-align:center">Your Home will fill up with their posts and stories.</p>' +
        (list.map(function (p) { return personRow(p, '<button type="button" class="v12-btn" data-v12="sug-follow" data-id="' + p.id + '" data-name="' + esc(p.display_name) + '">Follow</button>'); }).join('') || '<p class="v12-empty">You are one of the first here. Invite friends so your feed comes alive.</p>') +
        '<div class="v12-row" style="margin-top:14px"><button type="button" data-v12="wdone">Done</button><button type="button" class="secondary" data-v12="invite">Invite friends</button></div>';
    });
  }
  function welcomeDone() { try { localStorage.setItem('av_v12_welcome_' + me(), '1'); } catch (e) {} closeAll(); paintHome(); try { avCloud.pullFeed(true); } catch (e) {} }
  async function maybeWelcome() {
    if (!me() || !sb()) return;
    try { if (localStorage.getItem('av_v12_welcome_' + me())) return; } catch (e) {}
    var gate = $('avWelcome'); if (gate && gate.offsetParent !== null) { setTimeout(maybeWelcome, 4000); return; }
    var p = await sb().from('profiles').select('interests,display_name').eq('id', me()).maybeSingle();
    if (p.data && p.data.display_name !== 'You' && p.data.interests && p.data.interests.length) { try { localStorage.setItem('av_v12_welcome_' + me(), '1'); } catch (e) {} return; }
    openWelcome();
  }

  /* ---------------- sharing ---------------- */
  function postUrl(id) { return SITE + '/p/?id=' + id; }
  function sharePostCloud(id) {
    var p = null; try { p = (S().posts || []).filter(function (x) { return String(x.id) === String(id) || x.cloudId === id; })[0]; } catch (e) {}
    var cid = (p && p.cloudId) || (/^[0-9a-f-]{36}$/i.test(String(id)) ? id : null);
    if (!cid) return false;
    var v = V.viewing && V.viewing.id === cid ? V.viewing : null, cap = (p && p.caption) || (v && v.body) || '';
    shareOrSheet({ title: 'Afro Vibe post', text: ((p && p.user) ? p.user + ': ' : '') + (cap ? cap.slice(0, 120) : 'Check out this post on Afro Vibe'), url: postUrl(cid), postId: cid, cover: (p && ((p.media && p.media[0]) || p.photo)) || (v && v.media && v.media[0]) || '', caption: cap });
    return true;
  }
  function decorateShareSheet(payload) {
    var host = $('shareGroupList'); if (!host || !payload || !payload.postId) return;
    var s = S(), names = [];
    try { Object.keys(s.dms || {}).forEach(function (n) { var cp = avCloud.peerFor(n); if (cp && cp.cloudId) names.push([n, cp.cloudId]); }); } catch (e) {}
    host.insertAdjacentHTML('afterbegin', '<p class="legal" style="margin:10px 0 6px">Send inside Afro Vibe</p><button type="button" class="secondary" style="width:100%;margin-bottom:6px" data-v12="share-story">📸 Add to my story</button>' +
      names.slice(0, 4).map(function (n) { return '<button type="button" class="secondary" style="width:100%;margin-bottom:6px" data-v12="share-dm" data-peer="' + esc(n[1]) + '" data-name="' + esc(n[0]) + '">💬 Send to ' + esc(n[0]) + '</button>'; }).join('') +
      '<button type="button" class="secondary" style="width:100%;margin-bottom:6px" data-v12="share-pick">💬 Send to someone I follow…</button>');
  }
  function curPayload() { try { return sharePayload; } catch (e) { return null; } }
  async function shareToDm(peerId, name) {
    var pl = curPayload(); if (!pl) return;
    try { await avCloud.sendText(peerId, (pl.text ? pl.text + '\n' : '') + pl.url); toast('Sent to ' + name); closeShare(); } catch (e) { toast('Could not send: ' + (e.message || e)); }
  }
  async function shareToStory() {
    var pl = curPayload(); if (!pl || needSignIn()) return;
    if (!pl.cover) { toast('This post has no photo to put in a story.'); return; }
    try { toast('Adding to your story…'); await postStory(await (await fetch(pl.cover)).blob(), (pl.caption || '').slice(0, 200) + ' ' + pl.url, pl.postId); closeShare(); toast('Added to your story'); pullStories(); }
    catch (e) { toast('Could not add: ' + (e.message || e)); }
  }
  function sharePicker() {
    var pl = curPayload(); if (!pl) return; V.sharePl = pl;
    try { closeShare(); } catch (e) {}
    openSheet('Send to…', async function (body) {
      var r = await sb().from('follows').select('followee_id').eq('follower_id', me()).eq('status', 'accepted').limit(60);
      var pm = await profilesByIds((r.data || []).map(function (x) { return x.followee_id; }));
      body.innerHTML = Object.keys(pm).map(function (k) { return personRow(pm[k], '<button type="button" class="v12-btn" data-v12="pick-send" data-id="' + k + '" data-name="' + esc(pm[k].display_name) + '">Send</button>'); }).join('') || '<p class="v12-empty">Follow people to send them posts.</p>';
    });
  }

  /* ---------------- composer: up to 10 photos ---------------- */
  function paintThumbs() {
    var box = $('v12Thumbs'); if (!box) return;
    box.innerHTML = V.pendingMedia.length ? '<div class="v12-thumbs">' + V.pendingMedia.map(function (m, i) { return '<div><img src="' + m.dataUrl + '" alt=""><button type="button" data-v12="rm-thumb" data-i="' + i + '" aria-label="Remove photo">✕</button></div>'; }).join('') + '</div><p class="legal" style="margin:0">' + V.pendingMedia.length + '/10 photos' + (V.pendingMedia.length > 1 ? ' · swipeable carousel' : '') + '</p>' : '<p class="legal" style="margin:2px 0">Up to 10 photos, each resized to under 1 MB.</p>';
    var pv = $('photoPreview'); if (pv && V.pendingMedia.length !== 1) pv.style.display = 'none';
  }
  async function onPhotos(e) {
    var inp = e.target; if (!inp || inp.id !== 'photoInput') return;
    e.stopImmediatePropagation();
    var files = Array.prototype.slice.call(inp.files || []); if (!files.length) return;
    var signed = !!me(), total = files.length;
    if (!signed) { if (total > 1) toast('Sign in (Me tab) to post up to 10 photos. Guests can post 1.'); V.pendingMedia = []; files = files.slice(0, 1); }
    else { var room = 10 - V.pendingMedia.length; if (total > room) toast('Up to 10 photos per post.'); files = files.slice(0, Math.max(room, 0)); }
    toast('Preparing photos…');
    for (var i = 0; i < files.length; i++) { try { V.pendingMedia.push(await compressFile(files[i], 1440, MAXB)); } catch (err) { toast('Could not read one photo'); } }
    inp.value = '';
    if (V.pendingMedia.length) {
      try { pendingPhoto = (await compressFile(V.pendingMedia[0].blob, 900, 250000)).dataUrl; } catch (err) { pendingPhoto = V.pendingMedia[0].dataUrl; }
      var pv = $('photoPreview'); if (pv && V.pendingMedia.length === 1) { pv.src = V.pendingMedia[0].dataUrl; pv.style.display = 'block'; }
    }
    paintThumbs();
  }
  function prepComposer() {
    var inp = $('photoInput'); if (!inp || inp.dataset.v12) return;
    inp.dataset.v12 = '1'; inp.setAttribute('multiple', '');
    var d = D.createElement('div'); d.id = 'v12Thumbs'; inp.parentNode.insertBefore(d, inp.nextSibling); paintThumbs();
  }

  /* ---------------- feed enhancement + wrapping ---------------- */
  function enhanceFeed() {
    var s = S(); if (!s) return;
    D.querySelectorAll('#posts article.post[data-post-id]').forEach(function (a) {
      var pid = a.getAttribute('data-post-id'), p = (s.posts || []).filter(function (x) { return String(x.id) === pid; })[0];
      if (!p || a.dataset.v12) return; a.dataset.v12 = '1';
      if (p.media && p.media.length > 1) {
        var first = a.firstElementChild, holder = D.createElement('div'); holder.innerHTML = carousel(p.media);
        if (first && (first.tagName === 'IMG' || first.classList.contains('data-saver-ph'))) a.replaceChild(holder.firstChild, first); else a.insertBefore(holder.firstChild, a.firstChild);
      }
      if (p.cloudId) {
        var acts = a.querySelector('.post-actions');
        if (acts) acts.insertAdjacentHTML('afterbegin', '<button type="button" class="secondary" style="padding:8px 14px;font-size:.85rem" data-v12="save" data-id="' + esc(p.cloudId) + '">🔖 Save</button>');
        var nm = a.querySelector('.post-meta strong'); if (nm && p.authorId) { nm.setAttribute('data-v12', 'profile'); nm.setAttribute('data-id', p.authorId); nm.style.cursor = 'pointer'; nm.style.textDecoration = 'underline'; }
      }
    });
  }
  function ensureHomeHost() {
    var row = $('storiesRow'); if (!row || $('v12Home')) return;
    var d = D.createElement('div'); d.id = 'v12Home'; row.parentNode.insertBefore(d, row.nextSibling);
    var res = $('homePeopleSearchResults');
    if (res && !$('v12SearchExtra')) { var e = D.createElement('div'); e.id = 'v12SearchExtra'; e.className = 'hidden'; res.parentNode.insertBefore(e, res.nextSibling); }
    var inp = $('homePeopleSearch'); if (inp) { inp.setAttribute('placeholder', 'Search people, posts, #tags'); inp.setAttribute('aria-label', 'Search people, posts and hashtags'); }
  }
  function addMeCard() {
    var box = $('meCloudBox'); if (!box || $('v12MeCard')) return;
    var d = D.createElement('div'); d.id = 'v12MeCard'; d.className = 'section-card';
    d.innerHTML = (V.superFree ? '<p class="v12-free-note" style="text-align:left;margin:0 0 10px">Super User is free for early members.' + (V.founding ? ' <span class="v12-founding">Founding member</span>' : '') + '</p>' : '') + '<h4>Profile, privacy &amp; accessibility</h4><div class="v12-row"><button type="button" class="secondary" data-v12="myprofile">My profile</button><button type="button" class="secondary" data-v12="privacy">Privacy &amp; text size</button></div><div class="v12-row"><button type="button" class="secondary" data-v12="invite">🎁 Invite friends</button><button type="button" class="secondary" data-v12="export">Download my data</button></div>';
    box.parentNode.insertBefore(d, box);
  }
  function wrap() {
    if (typeof isSuperUser === 'function' && !isSuperUser._v12) {
      var _isu = isSuperUser;
      isSuperUser = function () { return !!(V.superFree && me()) || _isu.apply(this, arguments); };
      isSuperUser._v12 = true;
    }
    if (typeof openPremium === 'function' && !openPremium._v12) {
      var _op = openPremium;
      openPremium = function () {
        if (V.superFree) { paintFreePremium(); return; }
        _op.apply(this, arguments);
      };
      openPremium._v12 = true;
    }
    if (typeof renderSuperMe === 'function' && !renderSuperMe._v12) {
      var _rsm = renderSuperMe;
      renderSuperMe = function () { _rsm.apply(this, arguments); try { annotateSuperMe(); } catch (e) {} };
      renderSuperMe._v12 = true;
    }
    if (typeof render === 'function' && !render._v12) { var _r = render; render = function () { _r.apply(this, arguments); try { enhanceFeed(); } catch (e) {} }; render._v12 = true; }
    if (typeof renderHome === 'function' && !renderHome._v12) { var _rh = renderHome; renderHome = function () { _rh.apply(this, arguments); try { ensureHomeHost(); paintHome(); } catch (e) {} }; renderHome._v12 = true; }
    if (typeof toggleFollow === 'function' && !toggleFollow._v12) {
      var _tf = toggleFollow;
      toggleFollow = function (id) {
        var p = null; try { p = findPerson(id); } catch (e) {}
        if (p && p.cloudId && me()) { followToggle(p.cloudId, p.name).then(function () { try { renderPeopleSearch(); } catch (e) {} }); return; }
        _tf(id);
      }; toggleFollow._v12 = true;
    }
    if (typeof openPerson === 'function' && !openPerson._v12) {
      var _op = openPerson;
      openPerson = function (id) { var p = null; try { p = findPerson(id); } catch (e) {} if (p && p.cloudId && me() && sb()) openProfile(p.cloudId); else _op(id); }; openPerson._v12 = true;
    }
    if (typeof sharePost === 'function' && !sharePost._v12) { var _sp = sharePost; sharePost = function (id) { if (!sharePostCloud(id)) _sp(id); }; sharePost._v12 = true; }
    if (typeof openShareSheet === 'function' && !openShareSheet._v12) { var _os = openShareSheet; openShareSheet = function (pl) { _os(pl); try { decorateShareSheet(pl); } catch (e) {} }; openShareSheet._v12 = true; }
    if (typeof addStoryFromComposer === 'function' && !addStoryFromComposer._v12) {
      var _as = addStoryFromComposer;
      addStoryFromComposer = function (photo, caption, place) {
        _as(photo, caption, place);
        if (me() && sb() && photo && /^data:image\//.test(photo)) {
          var local = (S().stories || [])[0];
          postStory(photo, caption || '', null).then(function (cid) { if (local && cid) { local.cloudId = cid; local.authorId = me(); } pullStories(); }).catch(function (e) { toast('Story saved on this phone. Cloud: ' + (e.message || e)); });
        }
      }; addStoryFromComposer._v12 = true;
    }
    if (typeof openStory === 'function' && !openStory._v12) {
      var _ost = openStory;
      openStory = function (id) {
        _ost(id);
        var s = (S().stories || []).filter(function (x) { return x.id === id; })[0], meta = D.querySelector('#storyModalBody .story-meta');
        if (!s || !s.cloudId || !meta) return;
        if (s.authorId === me()) meta.insertAdjacentHTML('beforeend', '<div class="v12-act"><button type="button" class="ghost" data-v12="del-story" data-id="' + s.cloudId + '">Delete story</button></div>');
        else meta.insertAdjacentHTML('beforeend', '<div class="v12-act"><button type="button" class="ghost" data-v12="report-story" data-id="' + s.cloudId + '" data-uid="' + s.authorId + '" data-name="' + esc(s.user) + '">Report</button><button type="button" class="ghost" data-v12="block-user" data-id="' + s.authorId + '" data-name="' + esc(s.user) + '">Block</button></div>');
        if (s.postId) meta.insertAdjacentHTML('beforeend', '<div class="v12-act"><button type="button" class="secondary" data-v12="story-post" data-id="' + s.postId + '">View post</button></div>');
      }; openStory._v12 = true;
    }
    if (typeof publishPost === 'function' && !publishPost._v12) {
      var _pp = publishPost;
      publishPost = function () {
        W.__avPostMedia = V.pendingMedia.length ? V.pendingMedia.slice() : null;
        var before = (S().posts || [])[0];
        try { _pp.apply(this, arguments); } finally { W.__avPostMedia = null; }
        if ((S().posts || [])[0] !== before) { V.pendingMedia = []; paintThumbs(); }
      }; publishPost._v12 = true;
    }
    if (typeof openComposer === 'function' && !openComposer._v12) { var _oc = openComposer; openComposer = function () { V.pendingMedia = []; _oc.apply(this, arguments); prepComposer(); paintThumbs(); }; openComposer._v12 = true; }
  }

  /* ---------------- deep links: afrovibe.co/p/?id=<uuid> ---------------- */
  function consumePostLink() {
    var m = (location.hash + location.search).match(/[#&?](?:post|id)=([0-9a-f-]{36})/i);
    if (!m) return false;
    if (!me() || !sb()) { V.wantPost = m[1]; return true; }
    V.wantPost = null; try { history.replaceState(null, '', location.pathname); } catch (e) {} openPost(m[1]); return true;
  }
  W.addEventListener('hashchange', consumePostLink);

  /* ---------------- clicks ---------------- */
  function copyText(tx) { try { navigator.clipboard.writeText(tx).then(function () { toast('Copied'); }); } catch (e) { toast('Copy not available'); } }
  async function messageUser(id) {
    var r = await sb().from('people_directory').select('id,display_name,handle,bio,city,country,interests,avatar_path').eq('id', id).maybeSingle();
    if (!r.data) { toast('Cannot message this member.'); return; }
    var p = avCloud.ensurePeer(r.data); closeAll();
    try { showTab('messages'); startChat(p.name); } catch (e) { toast('Open Messages to chat.'); }
  }
  D.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-v12]'); if (!t) return;
    var a = t.getAttribute('data-v12'), id = t.getAttribute('data-id');
    if (a === 'privtoggle') return;
    e.preventDefault(); e.stopPropagation();
    var acts = {
      close: closeAll, back: back,
      profile: function () { openProfile(id); }, post: function () { openPost(id); }, 'story-post': function () { try { closeStory(); } catch (e2) {} openPost(id); },
      myprofile: function () { if (!needSignIn()) openProfile(me()); },
      follow: async function () { await followToggle(id, t.getAttribute('data-name')); refresh(); },
      'sug-follow': function () { sugFollow(id, t.getAttribute('data-name'), t); },
      people: function () { peopleList(id, t.getAttribute('data-kind')); },
      ptab: function () { V.profileTab = { id: V.curProfile, tab: t.getAttribute('data-tab') }; refresh(); },
      message: function () { messageUser(id); },
      like: function () { toggleLike(id, t.getAttribute('data-liked') === '1'); }, comment: function () { addComment12(id); },
      'del-comment': async function () { await sb().from('post_comments').delete().eq('id', id); refresh(); },
      save: function () { saveSheet(id); }, share: function () { sharePostCloud(id); },
      'create-col': function () { createCollection($('v12ColName').value, t.getAttribute('data-pid')); },
      'new-collection': function () { var n = prompt('Collection name'); if (n) createCollection(n, null); },
      'toggle-in-col': function () { toggleInCollection(t.getAttribute('data-col'), t.getAttribute('data-pid'), t.getAttribute('data-in') === '1'); },
      collection: function () { openCollection(id); },
      'col-vis': async function () { await sb().from('collections').update({ is_public: t.getAttribute('data-pub') !== '1' }).eq('id', id); refresh(); },
      'col-del': async function () { if (confirm('Delete this collection? The posts themselves are not deleted.')) { await sb().from('collections').delete().eq('id', id); back(); } },
      tag: function () { openTag(t.getAttribute('data-tag')); }, tags: openTagDirectory,
      'tag-feed': function () { closeAll(); try { setFeedTag(t.getAttribute('data-tag')); } catch (e2) {} },
      'report-user': function () { reportSheet({ type: 'profile', uid: id, name: t.getAttribute('data-name'), ref: 'profile:' + id }); },
      'report-post': function () { reportSheet({ type: 'post', uid: t.getAttribute('data-uid'), name: t.getAttribute('data-name'), ref: 'post:' + id, excerpt: V.viewing && V.viewing.body }); },
      'report-story': function () { try { closeStory(); } catch (e2) {} reportSheet({ type: 'story', uid: t.getAttribute('data-uid'), name: t.getAttribute('data-name'), ref: 'story:' + id }); },
      'do-report': function () { doReport(t.getAttribute('data-reason')); },
      'block-user': function () { try { closeStory(); } catch (e2) {} blockUser12(id, t.getAttribute('data-name')); },
      'del-story': async function () {
        var r = await sb().from('stories').select('media_path').eq('id', id).maybeSingle();
        if (r.data) await sb().storage.from('story-images').remove([r.data.media_path]);
        await sb().from('stories').delete().eq('id', id); try { closeStory(); } catch (e2) {}
        var s = S(); s.stories = (s.stories || []).filter(function (x) { return x.cloudId !== id; }); try { save(); renderStories(); } catch (e2) {} toast('Story deleted');
      },
      privacy: openPrivacy12, export: exportData,
      settext: function () { setTextSize(t.getAttribute('data-v')); refresh(); },
      setpriv: function () { setPriv(t.getAttribute('data-k'), t.getAttribute('data-v')); },
      accept: function () { respond(id, true); }, decline: function () { respond(id, false); },
      invite: openInvite, claim: function () { V.manualClaim = true; claimRef($('v12RefIn').value); },
      'share-invite': function () { var tx = inviteText(t.getAttribute('data-code')); if (navigator.share) navigator.share({ title: 'Afro Vibe', text: tx }).catch(function () {}); else copyText(tx); },
      'wa-invite': function () { window.open('https://wa.me/?text=' + encodeURIComponent(inviteText(t.getAttribute('data-code'))), '_blank'); },
      'copy-invite': function () { copyText(inviteText(t.getAttribute('data-code'))); },
      copyjson: function () { var x = $('v12Json'); copyText(x ? x.value : ''); },
      'dismiss-sug': function () { try { localStorage.setItem('av_sug_hide', String(Date.now())); } catch (e2) {} paintHome(); },
      wint: function () { var i = t.getAttribute('data-i'), k = V.welcomePicked.indexOf(i); if (k >= 0) V.welcomePicked.splice(k, 1); else V.welcomePicked.push(i); t.classList.toggle('on', k < 0); },
      wnext: welcomeStep2, wskip: welcomeDone, wdone: welcomeDone,
      'share-story': shareToStory, 'share-dm': function () { shareToDm(t.getAttribute('data-peer'), t.getAttribute('data-name')); }, 'share-pick': sharePicker,
      'pick-send': async function () { var pl = V.sharePl; try { await avCloud.sendText(id, (pl.text ? pl.text + '\n' : '') + pl.url); toast('Sent to ' + t.getAttribute('data-name')); back(); } catch (er) { toast('Could not send'); } },
      'rm-thumb': function () { V.pendingMedia.splice(+t.getAttribute('data-i'), 1); paintThumbs(); }
    };
    if (acts[a]) acts[a]();
  }, true);
  D.addEventListener('change', function (e) { var t = e.target; if (t && t.getAttribute && t.getAttribute('data-v12') === 'privtoggle') setPriv('is_private', t.checked); }, true);
  D.addEventListener('change', onPhotos, true);
  D.addEventListener('input', function (e) { if (e.target && e.target.id === 'homePeopleSearch') runExtraSearch(); }, true);
  D.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#homePeopleSearchClear')) setTimeout(runExtraSearch, 80); }, true);

  /* ---------------- boot ---------------- */
  function onSignedInTick() {
    pullFollows(); pullStories(); paintHome(); pullSuperStatus();
    var rc = refCode(); if (rc) claimRef(rc);
    if (V.wantPost) consumePostLink(); else setTimeout(maybeWelcome, 2500);
  }
  function boot() {
    injectCss(); ensureSheet(); wrap(); ensureHomeHost(); addMeCard(); prepComposer();
    try { renderHome(); } catch (e) {}
    var lastUser = null;
    setInterval(function () {
      if (me() !== lastUser) { lastUser = me(); if (lastUser) onSignedInTick(); else { var h = $('v12Home'); if (h) h.innerHTML = ''; } }
      ensureHomeHost(); addMeCard(); if (sb() && !V.superReady) pullSuperStatus();
    }, 1200);
    setInterval(function () { if (me() && D.visibilityState === 'visible') { pullStories(); pullFollows(); pullSuperStatus(); } }, 90000);
    pullSuperStatus(); consumePostLink();
    if (/v12welcome/.test(location.hash)) setTimeout(openWelcome, 1500);
  }
  W.avV12 = { openProfile: openProfile, openPost: openPost, openInvite: openInvite, openPrivacy: openPrivacy12, openWelcome: openWelcome, openTagDirectory: openTagDirectory, openCollection: openCollection, setTextSize: setTextSize, pullStories: pullStories, carousel: carousel, V: V };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 50); }); else setTimeout(boot, 50);
})();
