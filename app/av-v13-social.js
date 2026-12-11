/* Afro Vibe 1.3 social: IG-style post cards (double-tap like, picture likes, local reactions, 🔐 gifts),
   comments sheet (whole post or one picture, replies, comment likes), story rings + viewer (views, reactions,
   polls, questions, Add Yours, replies), highlights, close friends, Profile tab. */
(function () {
  'use strict';
  var W = window, D = document, A = W.AV13;
  var $ = A.$, esc = A.esc, sb = A.sb, me = A.me, toast = A.toast, S = A.S, ago = A.ago, pubUrl = A.pubUrl, avatar = A.avatar;

  A.addCss('v13SocialCss', '' +
    'article.post.v13p{padding:0;overflow:hidden;}' +
    '.v13p-h{display:flex;align-items:center;gap:10px;padding:10px 12px;}' +
    '.v13p-h .v13-main{flex:1;min-width:0;text-align:left;background:none;border:0;box-shadow:none;color:var(--text);padding:0;min-height:0;width:auto;}' +
    '.v13p-h .v13-main b{font-size:.95rem;}.v13p-h .v13-main small{display:block;color:var(--muted);font-size:.76rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
    '.v13p-h .v13-more{width:40px;min-height:40px;padding:0;background:none;border:0;box-shadow:none;color:var(--text);font-size:1.2rem;}' +
    '.v13p-m{position:relative;background:#000;user-select:none;-webkit-user-select:none;}' +
    '.v13p-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;height:100%;}.v13p-track::-webkit-scrollbar{display:none;}' +
    '.v13p-slide{flex:0 0 100%;scroll-snap-align:center;position:relative;height:100%;}' +
    '.v13p-slide img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;}' +
    '.v13p-pl{position:absolute;left:8px;bottom:8px;display:flex;gap:6px;}' +
    '.v13p-pl button{width:auto;min-height:30px;padding:3px 10px;border-radius:99px;background:rgba(0,0,0,.55);color:#fff;border:0;box-shadow:none;font-size:.78rem;}' +
    '.v13p-pl button.on{color:#ff4d6d;}' +
    '.v13p-cnt{position:absolute;top:10px;right:10px;background:rgba(0,0,0,.6);color:#fff;border-radius:10px;font-size:.72rem;padding:2px 8px;}' +
    '.v13p-heart{position:absolute;left:50%;top:50%;font-size:92px;transform:translate(-50%,-50%) scale(0);opacity:0;pointer-events:none;text-shadow:0 6px 24px rgba(0,0,0,.4);}' +
    '.v13p-heart.go{animation:v13h .7s ease-out;}@keyframes v13h{0%{transform:translate(-50%,-50%) scale(.2);opacity:0}25%{transform:translate(-50%,-50%) scale(1.15);opacity:1}55%{transform:translate(-50%,-50%) scale(.95);opacity:1}100%{transform:translate(-50%,-50%) scale(1);opacity:0}}' +
    '.v13p-dots{display:flex;justify-content:center;gap:5px;padding:7px 0 0;}.v13p-dots i{width:6px;height:6px;border-radius:50%;background:#6b6b7a;display:block;}.v13p-dots i.on{background:var(--accent-soft,#a78bfa);}' +
    '.v13p-a{display:flex;align-items:center;gap:2px;padding:4px 6px 0;}' +
    '.v13p-a button{width:auto;min-width:44px;min-height:44px;padding:6px 8px;background:none;border:0;box-shadow:none;color:var(--text);font-size:1.3rem;display:inline-flex;align-items:center;gap:4px;}' +
    '.v13p-a button small{font-size:.86rem;font-weight:700;}.v13p-a .sp{flex:1;}.v13p-a button.liked{color:#ff4d6d;}' +
    '.v13p-b{padding:0 14px 12px;font-size:.95rem;line-height:1.45;}.v13p-b .v13p-rx{font-size:.84rem;color:var(--muted);margin:2px 0;}' +
    '.v13p-b .v13p-vc{background:none;border:0;box-shadow:none;color:var(--muted);padding:4px 0;min-height:0;width:auto;font-size:.88rem;}' +
    '.v13p-b .v13p-t{font-size:.74rem;color:var(--muted);text-transform:uppercase;letter-spacing:.03em;margin-top:2px;}' +
    '.v13-rxbar{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;}.v13-rxbar button{width:auto;min-height:46px;padding:8px 12px;border-radius:99px;font-weight:800;}' +
    '.v13-cm{display:flex;gap:10px;padding:8px 0;}.v13-cm.rep{padding-left:40px;}' +
    '.v13-cm .tx{flex:1;min-width:0;font-size:.92rem;line-height:1.4;}.v13-cm .tx b{margin-right:4px;}.v13-cm .tx small{display:block;color:var(--muted);font-size:.74rem;margin-top:2px;}' +
    '.v13-cm .tx small button{background:none;border:0;box-shadow:none;color:var(--muted);padding:0 8px 0 0;min-height:0;width:auto;font-size:.74rem;font-weight:700;}' +
    '.v13-cm .lk{width:36px;min-height:36px;padding:0;background:none;border:0;box-shadow:none;color:var(--muted);font-size:.9rem;display:flex;flex-direction:column;align-items:center;}' +
    '.v13-cm .lk.on{color:#ff4d6d;}.v13-cm .ptag{display:inline-block;font-size:.7rem;background:rgba(124,58,237,.25);border-radius:6px;padding:0 5px;margin-left:4px;}' +
    '.v13-emo{display:flex;justify-content:space-between;padding:0 4px 6px;}.v13-emo button{width:auto;min-height:36px;padding:2px 4px;background:none;border:0;box-shadow:none;font-size:1.4rem;}' +
    '.v13-gift{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}.v13-gift button{min-height:96px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid var(--border);box-shadow:none;color:var(--text);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:.8rem;}' +
    '.v13-gift button span{font-size:1.8rem;}.v13-gift button.rev{border-color:#ffb612;}' +
    /* stories */
    '#storiesRow .story-ring.v13u .story-avatar{box-shadow:0 0 0 2px var(--bg),0 0 0 4.5px #ffb612;}' +
    '#storiesRow .story-ring.v13s .story-avatar{box-shadow:0 0 0 2px var(--bg),0 0 0 4px #555;}' +
    '#storiesRow .story-ring.v13c .story-avatar{box-shadow:0 0 0 2px var(--bg),0 0 0 4.5px #22c55e;}' +
    '.v13-sv{position:fixed;inset:0;z-index:9400;background:#000;color:#fff;max-width:480px;margin:0 auto;display:flex;flex-direction:column;touch-action:none;}' +
    '.v13-sv .bars{display:flex;gap:3px;padding:calc(8px + var(--safe-t,0px)) 8px 6px;position:absolute;left:0;right:0;top:0;z-index:3;}' +
    '.v13-sv .bars i{flex:1;height:3px;background:rgba(255,255,255,.35);border-radius:2px;overflow:hidden;display:block;}.v13-sv .bars i b{display:block;height:100%;width:0;background:#fff;}' +
    '.v13-sv .who{position:absolute;top:calc(20px + var(--safe-t,0px));left:10px;right:10px;display:flex;align-items:center;gap:8px;z-index:3;text-shadow:0 1px 3px rgba(0,0,0,.6);}' +
    '.v13-sv .who b{font-size:.92rem;}.v13-sv .who small{opacity:.8;font-size:.78rem;}.v13-sv .who .sp{flex:1;}' +
    '.v13-sv .who button{width:40px;min-height:40px;padding:0;background:none;border:0;box-shadow:none;color:#fff;font-size:1.2rem;}' +
    '.v13-sv .med{flex:1;position:relative;}.v13-sv .med img,.v13-sv .med video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}' +
    '.v13-sv .ovl{position:absolute;transform-origin:center;text-align:center;white-space:pre-wrap;font-weight:800;padding:4px 10px;border-radius:10px;}' +
    '.v13-sv .ist{position:absolute;transform:translate(-50%,-50%);background:#fff;color:#111;border-radius:16px;padding:10px 12px;min-width:210px;box-shadow:0 6px 20px rgba(0,0,0,.35);font-weight:800;text-align:center;z-index:2;}' +
    '.v13-sv .ist .o{display:flex;gap:6px;margin-top:8px;}.v13-sv .ist .o button{flex:1;min-height:40px;border-radius:10px;background:#eee;color:#111;border:0;box-shadow:none;font-weight:800;position:relative;overflow:hidden;}' +
    '.v13-sv .ist .o button i{position:absolute;left:0;top:0;bottom:0;background:rgba(124,58,237,.3);}.v13-sv .ist .o button span{position:relative;}' +
    '.v13-sv .ist input{width:100%;margin:8px 0 0;background:#f1f1f1;color:#111;border:0;}.v13-sv .ist button.go{margin-top:6px;width:100%;}' +
    '.v13-sv .foot{display:flex;gap:8px;align-items:center;padding:8px 10px calc(10px + var(--safe-b,0px));z-index:3;}' +
    '.v13-sv .foot input{flex:1;margin:0;border-radius:99px;background:transparent;border:1px solid rgba(255,255,255,.6);color:#fff;}' +
    '.v13-sv .foot button{width:auto;min-width:42px;min-height:42px;padding:0 8px;background:none;border:0;box-shadow:none;color:#fff;font-size:1.3rem;}' +
    '.v13-sv .qr{display:flex;gap:4px;justify-content:center;padding:0 0 4px;}.v13-sv .qr button{width:auto;min-height:36px;padding:2px 6px;background:none;border:0;box-shadow:none;font-size:1.5rem;}' +
    '.v13-sv .cap{position:absolute;left:0;right:0;bottom:8px;text-align:center;padding:6px 14px;font-size:.95rem;text-shadow:0 1px 4px #000;}' +
    /* profile */
    '.v13-hl{display:flex;gap:14px;overflow-x:auto;padding:8px 14px;scrollbar-width:none;}.v13-hl::-webkit-scrollbar{display:none;}' +
    '.v13-hl button{flex:0 0 auto;width:68px;background:none;border:0;box-shadow:none;color:var(--text);padding:0;min-height:0;font-size:.74rem;text-align:center;}' +
    '.v13-hl .c{width:62px;height:62px;border-radius:50%;margin:0 auto 4px;border:2px solid var(--border);overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:1.4rem;background:#18181d;}' +
    '.v13-hl .c img{width:100%;height:100%;object-fit:cover;}' +
    '.v13-pro{padding:14px;}.v13-pro .top{display:flex;align-items:center;gap:16px;}.v13-pro .st{flex:1;display:flex;justify-content:space-around;text-align:center;}' +
    '.v13-pro .st b{display:block;font-size:1.1rem;}.v13-pro .st small{color:var(--muted);font-size:.76rem;}' +
    '.v13-badge{display:inline-block;font-size:.72rem;border-radius:99px;padding:2px 8px;margin:4px 4px 0 0;background:rgba(34,197,94,.18);color:#86efac;font-weight:700;}' +
    '.v13-tabs{display:flex;border-bottom:1px solid var(--border);margin:10px 0 3px;}.v13-tabs button{flex:1;background:none;border:0;border-bottom:2px solid transparent;border-radius:0;box-shadow:none;color:var(--muted);padding:10px 4px;min-height:44px;}' +
    '.v13-tabs button.on{color:var(--text);border-bottom-color:var(--text);font-weight:700;}' +
    '.v12-cell{aspect-ratio:3/4 !important;}' +
    '');

  /* ---------------- post meta (aspect, picture likes, reactions, place, collabs) ---------------- */
  var META = {}, metaAt = 0, metaBusy = false;
  async function loadMeta(ids, force) {
    if (!sb() || !me() || metaBusy) return;
    ids = ids.filter(function (id) { return force || !META[id]; });
    if (!ids.length && !force) return;
    if (force) ids = Object.keys(META).concat(ids);
    ids = Array.from(new Set(ids)).slice(0, 100); if (!ids.length) return;
    metaBusy = true;
    try {
      var q = await Promise.all([
        sb().from('posts').select('id,aspect,place_name,kind').in('id', ids),
        sb().from('post_media').select('post_id,position,thumb_path,width,height').in('post_id', ids),
        sb().from('media_likes').select('post_id,position,user_id').in('post_id', ids),
        sb().from('post_reactions').select('post_id,user_id,kind').in('post_id', ids),
        sb().from('post_comments').select('post_id,media_position').in('post_id', ids).not('media_position', 'is', null),
        sb().from('post_collabs').select('post_id,user_id,status').in('post_id', ids).eq('status', 'accepted')
      ]);
      ids.forEach(function (id) { META[id] = { aspect: null, place: null, ml: {}, mine: {}, rx: {}, myrx: null, pc: {}, collab: [] }; });
      (q[0].data || []).forEach(function (r) { META[r.id].aspect = r.aspect; META[r.id].place = r.place_name; });
      (q[1].data || []).forEach(function (r) { var m = META[r.post_id]; if (r.position === 0 && !m.aspect && r.width && r.height) m.ratio = r.width / r.height; });
      (q[2].data || []).forEach(function (r) { var m = META[r.post_id]; m.ml[r.position] = (m.ml[r.position] || 0) + 1; if (r.user_id === me()) m.mine[r.position] = true; });
      (q[3].data || []).forEach(function (r) { var m = META[r.post_id]; m.rx[r.kind] = (m.rx[r.kind] || 0) + 1; if (r.user_id === me()) m.myrx = r.kind; });
      (q[4].data || []).forEach(function (r) { var m = META[r.post_id]; m.pc[r.media_position] = (m.pc[r.media_position] || 0) + 1; });
      var cids = (q[5].data || []).map(function (r) { return r.user_id; }), pm = await A.profilesByIds(cids);
      (q[5].data || []).forEach(function (r) { META[r.post_id].collab.push((pm[r.user_id] || {}).display_name || 'Member'); });
      metaAt = Date.now();
    } catch (e) {} finally { metaBusy = false; }
  }
  A.postMeta = function (cid) { return META[cid]; };

  /* ---------------- feed render (IG layout) ---------------- */
  var RX = [['yoh', 'Yoh!'], ['awe', 'Awe!'], ['dezemba', 'Ke Dezemba'], ['fire', '🔥'], ['love', '😍']];
  function aspectCss(m) {
    var a = m && m.aspect, r = a === '1:1' ? 1 : a === '4:5' ? 0.8 : a === '3:4' ? 0.75 : a === '1.91:1' ? 1.91 : (m && m.ratio) || 0.8;
    r = Math.max(0.75, Math.min(1.91, r)); return 'aspect-ratio:' + r.toFixed(3) + ';';
  }
  function cardHtml(p) {
    var cid = p.cloudId, m = cid ? META[cid] : null, urls = (p.media && p.media.length) ? p.media : (p.photo ? [p.photo] : []);
    var s = S(), saver = s && s.dataSaver, id = esc(p.id), own = false; try { own = isOwnPost(p); } catch (e) { own = !!p.mine; }
    var place = (m && m.place) || p.location || '', ncom = (p.comments || []).length;
    var h = '<article class="post v13p' + (typeof highlightShareKey !== 'undefined' && highlightShareKey && p.shareKey === highlightShareKey ? ' highlight' : '') + '" data-post-id="' + id + '"' + (cid ? ' data-cid="' + esc(cid) + '"' : '') + '>' +
      '<div class="v13p-h">' + avatar({ display_name: p.user }, 36) + '<button type="button" class="v13-main" data-v13="author" data-id="' + id + '"><b>' + esc(p.user) + '</b>' + (m && m.collab.length ? ' <span class="v13-note">with ' + esc(m.collab.join(', ')) + '</span>' : '') + '<small>' + esc(ago(p.time)) + (place ? ' · 📍 ' + esc(place) : '') + '</small></button>' +
      '<button type="button" class="v13-more" data-v13="post-more" data-id="' + id + '" aria-label="More">⋯</button></div>';
    if (urls.length) {
      if (saver && !p._show) h += '<button type="button" class="secondary" style="margin:0 12px 8px;width:calc(100% - 24px)" data-v13="show-photo" data-id="' + id + '">🖼 Tap to load photo' + (urls.length > 1 ? 's (' + urls.length + ')' : '') + '</button>';
      else {
        h += '<div class="v13p-m" style="' + aspectCss(m) + '" data-v13dbl="' + id + '"><div class="v13p-track">' + urls.map(function (u, i) {
          var ml = m ? (m.ml[i] || 0) : 0, mine = m && m.mine[i], pc = m ? (m.pc[i] || 0) : 0;
          return '<div class="v13p-slide"><img src="' + esc(u) + '" alt="" loading="lazy">' + (cid ? '<div class="v13p-pl"><button type="button" class="' + (mine ? 'on' : '') + '" data-v13="pic-like" data-id="' + id + '" data-i="' + i + '">' + (mine ? '♥' : '♡') + ' ' + ml + '</button><button type="button" data-v13="comments" data-id="' + id + '" data-i="' + i + '">💬 ' + pc + '</button></div>' : '') + '</div>';
        }).join('') + '</div>' + (urls.length > 1 ? '<span class="v13p-cnt">1/' + urls.length + '</span>' : '') + '<span class="v13p-heart">❤️</span></div>' +
          (urls.length > 1 ? '<div class="v13p-dots">' + urls.map(function (_, i) { return '<i' + (i === 0 ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' : '');
      }
    }
    var rx = m ? Object.keys(m.rx).sort(function (a, b) { return m.rx[b] - m.rx[a]; }) : [];
    h += '<div class="v13p-a"><button type="button" class="' + (p.liked ? 'liked' : '') + '" data-action="like" data-id="' + id + '" aria-label="Like">' + (p.liked ? '♥' : '♡') + '<small>' + (p.likes || 0) + '</small></button>' +
      '<button type="button" data-v13="comments" data-id="' + id + '" aria-label="Comments">💬<small>' + ncom + '</small></button>' +
      '<button type="button" data-v13="share-post" data-id="' + id + '" aria-label="Share">✈️</button>' +
      (cid ? '<button type="button" data-v13="react" data-id="' + id + '" aria-label="React">' + (m && m.myrx ? rxLabel(m.myrx) : '😀') + '</button><button type="button" data-v13="gift" data-id="' + id + '" aria-label="Send a gift">🎁</button>' : '') +
      '<span class="sp"></span>' + (cid ? '<button type="button" data-v13="save-post" data-id="' + id + '" aria-label="Save">🔖</button>' : '') + '</div>' +
      '<div class="v13p-b">' + (rx.length ? '<div class="v13p-rx">' + rx.slice(0, 3).map(function (k) { return rxLabel(k) + ' ' + m.rx[k]; }).join(' · ') + '</div>' : '') +
      (p.caption ? '<div><b>' + esc(p.user) + '</b> ' + linkify(p.caption) + '</div>' : '') +
      ((p.tags || []).length ? '<div class="tags">' + p.tags.map(function (t) { return '<button type="button" class="tag" data-action="filter-tag" data-tag="' + esc(t) + '">#' + esc(t) + '</button>'; }).join('') + '</div>' : '') +
      (ncom ? '<button type="button" class="v13p-vc" data-v13="comments" data-id="' + id + '">View all ' + ncom + ' comment' + (ncom === 1 ? '' : 's') + '</button>' : '') +
      (p.shared ? '<div class="v13p-t">Shared with you</div>' : '') + (own ? '' : '') + '</div></article>';
    return h;
  }
  function rxLabel(k) { var r = RX.filter(function (x) { return x[0] === k; })[0]; return r ? r[1] : k; }
  function linkify(t) {
    var out = '', re = /#([\p{L}0-9_]{2,40})/gu, last = 0, m; t = String(t || '');
    while ((m = re.exec(t))) { out += esc(t.slice(last, m.index)) + '<button type="button" class="tag" style="padding:0;border:0;background:none;color:var(--accent-lite)" data-action="filter-tag" data-tag="' + esc(m[1]) + '">#' + esc(m[1]) + '</button>'; last = m.index + m[0].length; }
    return out + esc(t.slice(last));
  }
  function patchRender() {
    if (typeof render !== 'function' || render._v13) return;
    var _r = render;
    render = function () {
      _r.apply(this, arguments);
      try {
        var list = visiblePosts(), box = $('posts'); if (!box || !list.length) return;
        var cards = list.map(cardHtml);
        if (typeof injectSponsored === 'function') cards = injectSponsored(cards);
        box.innerHTML = cards.join('');
        var need = list.filter(function (p) { return p.cloudId && !META[p.cloudId]; }).map(function (p) { return p.cloudId; });
        if (need.length || Date.now() - metaAt > 45000) loadMeta(list.filter(function (p) { return p.cloudId; }).map(function (p) { return p.cloudId; }), Date.now() - metaAt > 45000).then(function () { if (need.length || true) softRepaint(); });
      } catch (e) { /* keep the classic cards if anything fails */ }
    };
    render._v13 = true;
  }
  var repaintT = null, repainting = false;
  function softRepaint() { clearTimeout(repaintT); repaintT = setTimeout(function () { if (repainting) return; repainting = true; try { var box = $('posts'), list = visiblePosts(); if (!box) return; var y = W.scrollY; var cards = list.map(cardHtml); if (typeof injectSponsored === 'function') cards = injectSponsored(cards); box.innerHTML = cards.join(''); W.scrollTo(0, y); } catch (e) {} repainting = false; }, 60); }
  A.softRepaint = softRepaint;
  function findPost(id) { try { return (state.posts || []).filter(function (p) { return String(p.id) === String(id); })[0] || null; } catch (e) { return null; } }
  A.findPost = findPost;

  /* carousel counter */
  D.addEventListener('scroll', function (e) {
    var t = e.target; if (!t || !t.classList || !t.classList.contains('v13p-track')) return;
    var i = Math.round(t.scrollLeft / Math.max(t.clientWidth, 1)), m = t.parentNode, art = m.closest('article');
    var c = m.querySelector('.v13p-cnt'), n = t.children.length; if (c) c.textContent = (i + 1) + '/' + n;
    if (art) art.querySelectorAll('.v13p-dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
  }, true);
  /* double-tap to like (never unlikes) */
  var lastTap = { t: 0, id: null };
  D.addEventListener('pointerup', function (e) {
    var m = e.target.closest && e.target.closest('[data-v13dbl]'); if (!m || e.target.closest('button')) return;
    var id = m.getAttribute('data-v13dbl'), now = Date.now();
    if (lastTap.id === id && now - lastTap.t < 320) {
      lastTap = { t: 0, id: null };
      var h = m.querySelector('.v13p-heart'); if (h) { h.classList.remove('go'); void h.offsetWidth; h.classList.add('go'); }
      A.haptic();
      var p = findPost(id); if (p && !p.liked) setTimeout(function () { try { toggleLike(id); } catch (er) {} }, 380);
    } else lastTap = { t: now, id: id };
  });

  A.on('show-photo', function (t) { var p = findPost(t.getAttribute('data-id')); if (p) { p._show = true; softRepaint(); } });
  A.on('author', function (t) { var p = findPost(t.getAttribute('data-id')); if (!p) return; if (p.authorId && W.avV12) avV12.openProfile(p.authorId); else try { openPerson(p.user); } catch (e) {} });
  A.on('share-post', function (t) {
    var p = findPost(t.getAttribute('data-id')); if (!p) return;
    if (!p.cloudId) { try { sharePost(p.id); } catch (e) {} return; }
    A.shareMenu({ kind: 'post', id: p.cloudId, text: (p.caption ? p.caption.slice(0, 80) + ' — ' : '') + 'on Afro Vibe', dm: function () { try { sharePost(p.id); } catch (e) {} }, story: function () { shareToStory(p); } });
  });
  async function shareToStory(p) {
    if (A.needSignIn()) return;
    try {
      var url = (p.media && p.media[0]) || p.photo; if (!url) { toast('Only photo posts can go to a story'); return; }
      var img = await new Promise(function (res, rej) { var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { res(i); }; i.onerror = rej; i.src = url; });
      var c = D.createElement('canvas'); c.width = 1080; c.height = 1920; var x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 1080, 1920); g.addColorStop(0, '#2a1446'); g.addColorStop(1, '#5a1414'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
      var s = Math.min(900 / img.width, 1300 / img.height), w = img.width * s, h = img.height * s, l = (1080 - w) / 2, tp = (1920 - h) / 2 - 60;
      x.fillStyle = '#fff'; x.fillRect(l - 16, tp - 16, w + 32, h + 120); x.drawImage(img, l, tp, w, h);
      x.fillStyle = '#111'; x.font = '800 40px -apple-system,system-ui,sans-serif'; x.fillText(String(p.user).slice(0, 30), l, tp + h + 66);
      A.openStoryEditor({ canvas: c, type: 'image', postId: p.cloudId });
    } catch (e) { toast('Could not prepare the story'); }
  }
  A.on('save-post', function (t) { var p = findPost(t.getAttribute('data-id')); if (p && p.cloudId) { try { avV12 && D.dispatchEvent(new CustomEvent('noop')); } catch (e) {} saveToCollection(p.cloudId); } });
  function saveToCollection(cid) {
    // reuse the 1.2 collections sheet through its button handler
    var b = D.createElement('button'); b.setAttribute('data-v12', 'save'); b.setAttribute('data-id', cid); b.style.display = 'none'; D.body.appendChild(b); b.click(); b.remove();
  }
  A.on('post-more', function (t) {
    var p = findPost(t.getAttribute('data-id')); if (!p) return; var own = false; try { own = isOwnPost(p); } catch (e) { own = !!p.mine; }
    var b = (own ? '<button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="pm-del" data-id="' + esc(p.id) + '">🗑 Delete post</button>' + (p.cloudId ? '<button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="pm-hl" data-id="' + esc(p.id) + '">⭐ Pin to an album</button>' : '')
      : '<button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="pm-msg" data-id="' + esc(p.id) + '">✉️ Message ' + esc(p.user) + '</button>' +
        '<button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="pm-report" data-id="' + esc(p.id) + '">⚑ Report</button>' +
        '<button type="button" class="secondary" style="width:100%;margin:5px 0;color:#f87171" data-v13="pm-block" data-id="' + esc(p.id) + '">⛔ Block ' + esc(p.user) + '</button>') +
      '<button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="pm-copy" data-id="' + esc(p.id) + '">🔗 Copy link</button>';
    A.openBottom('', b, '', { auto: true });
  });
  function legacy(action, attrs) { var b = D.createElement('button'); b.setAttribute('data-action', action); Object.keys(attrs).forEach(function (k) { b.setAttribute('data-' + k, attrs[k]); }); b.style.display = 'none'; D.body.appendChild(b); b.click(); b.remove(); }
  A.on('pm-del', function (t) { A.closeBottom(); legacy('delete-post', { id: t.getAttribute('data-id') }); });
  A.on('pm-msg', function (t) { A.closeBottom(); var p = findPost(t.getAttribute('data-id')); if (p) legacy('message', { user: p.user }); });
  A.on('pm-report', function (t) { A.closeBottom(); var p = findPost(t.getAttribute('data-id')); if (p) legacy('report-post', { user: p.user, id: p.id }); });
  A.on('pm-block', function (t) { A.closeBottom(); var p = findPost(t.getAttribute('data-id')); if (p) legacy('block-user', { user: p.user }); });
  A.on('pm-copy', function (t) { A.closeBottom(); var p = findPost(t.getAttribute('data-id')); if (!p) return; var u = p.cloudId ? A.linkFor('post', p.cloudId) : A.SITE; try { navigator.clipboard.writeText(u).then(function () { toast('Link copied'); }); } catch (e) { toast(u); } });
  A.on('pm-hl', function (t) { A.closeBottom(); var p = findPost(t.getAttribute('data-id')); if (p && p.cloudId) saveToCollection(p.cloudId); });

  /* picture likes */
  A.on('pic-like', async function (t) {
    if (A.needSignIn()) return;
    var p = findPost(t.getAttribute('data-id')), i = +t.getAttribute('data-i'); if (!p || !p.cloudId) return;
    var m = META[p.cloudId] || (META[p.cloudId] = { ml: {}, mine: {}, rx: {}, pc: {}, collab: [] }), on = !!m.mine[i];
    m.mine[i] = !on; m.ml[i] = Math.max(0, (m.ml[i] || 0) + (on ? -1 : 1)); t.classList.toggle('on', !on); t.textContent = (!on ? '♥' : '♡') + ' ' + m.ml[i]; A.haptic();
    var r = on ? await sb().from('media_likes').delete().eq('post_id', p.cloudId).eq('position', i).eq('user_id', me()) : await sb().from('media_likes').insert({ post_id: p.cloudId, position: i, user_id: me() });
    if (r.error && r.error.code !== '23505') { toast(r.error.message); m.mine[i] = on; m.ml[i] += on ? 1 : -1; softRepaint(); }
  });
  /* local reactions */
  A.on('react', function (t) {
    var p = findPost(t.getAttribute('data-id')); if (!p || !p.cloudId || A.needSignIn()) return; var m = META[p.cloudId] || {};
    A.openBottom('React', '<div class="v13-rxbar">' + RX.map(function (r) { return '<button type="button" class="' + (m.myrx === r[0] ? '' : 'secondary') + '" data-v13="rx" data-k="' + r[0] + '" data-id="' + esc(p.id) + '">' + r[1] + '</button>'; }).join('') + '</div>' + (m.myrx ? '<button type="button" class="ghost" style="width:100%;margin-top:10px" data-v13="rx" data-k="" data-id="' + esc(p.id) + '">Remove my reaction</button>' : ''), '', { auto: true });
  });
  A.on('rx', async function (t) {
    var p = findPost(t.getAttribute('data-id')), k = t.getAttribute('data-k'); A.closeBottom(); if (!p) return;
    var r = k ? await sb().from('post_reactions').upsert({ post_id: p.cloudId, user_id: me(), kind: k }, { onConflict: 'post_id,user_id' }) : await sb().from('post_reactions').delete().eq('post_id', p.cloudId).eq('user_id', me());
    if (r.error) { toast(r.error.message); return; }
    A.haptic(); await loadMeta([p.cloudId], false); delete META[p.cloudId]; await loadMeta([p.cloudId]); softRepaint();
  });
  /* gifts: 🔐 until tapped, price on tap, bought through Apple In-App Purchase (coming soon) */
  var GIFTS = [['🌹', 'Rose', 'R9', '£0.49'], ['🔥', 'Fire', 'R19', '£0.99'], ['🍾', 'Bubbly', 'R39', '£1.99'], ['👑', 'Crown', 'R59', '£2.99'], ['💎', 'Diamond', 'R99', '£4.99'], ['🚀', 'Rocket', 'R189', '£9.99']];
  A.on('gift', function (t) {
    var p = findPost(t.getAttribute('data-id')); if (!p) return;
    A.openBottom('Send a gift to ' + p.user, '<div class="v13-gift">' + GIFTS.map(function (g, i) { return '<button type="button" data-v13="gift-tap" data-i="' + i + '"><span>' + g[0] + '</span>' + esc(g[1]) + '<b class="v13-lock">🔐</b></button>'; }).join('') + '</div><p class="v13-note" id="v13GiftNote">Tap a gift to see its price.</p>', '', { auto: true });
  });
  A.on('gift-tap', function (t) {
    var g = GIFTS[+t.getAttribute('data-i')];
    D.querySelectorAll('[data-v13="gift-tap"]').forEach(function (b) { b.classList.remove('rev'); b.querySelector('b').textContent = '🔐'; });
    t.classList.add('rev'); t.querySelector('b').textContent = g[2] + ' · ' + g[3];
    $('v13GiftNote').innerHTML = esc(g[1]) + ' costs ' + esc(g[2]) + ' (' + esc(g[3]) + '). Gifts are bought with Apple In-App Purchase and are switching on soon.';
  });

  /* ---------------- comments sheet ---------------- */
  var CS = null;
  A.on('comments', function (t) {
    var p = findPost(t.getAttribute('data-id')); if (!p) return;
    if (!p.cloudId) { try { var b = D.querySelector('article[data-post-id="' + CSS.escape(String(p.id)) + '"]'); } catch (e) {} toast('Comments sync once you are signed in.'); return; }
    var i = t.getAttribute('data-i');
    openComments(p, i == null ? null : +i);
  });
  async function openComments(p, pos) {
    CS = { p: p, pos: pos, reply: null };
    var n = ((p.media && p.media.length) || (p.photo ? 1 : 0));
    var chips = n > 1 || pos != null ? '<div class="v13-hrow" style="padding:0 0 6px">' + '<button type="button" class="v13-pill' + (pos == null ? ' on' : '') + '" data-v13="cs-pos" data-i="">Whole post</button>' + Array.from({ length: Math.max(n, 1) }).map(function (_, i) { return '<button type="button" class="v13-pill' + (pos === i ? ' on' : '') + '" data-v13="cs-pos" data-i="' + i + '">📷 ' + (i + 1) + '</button>'; }).join('') + '</div>' : '';
    A.openBottom('Comments', chips + '<div id="v13CmList"><p class="v13-empty">Loading…</p></div>',
      '<div class="v13-emo">' + ['❤️', '🙌', '🔥', '👏', '😂', '😍', '😮', '🇿🇦'].map(function (e) { return '<button type="button" data-v13="cs-emo" data-e="' + e + '">' + e + '</button>'; }).join('') + '</div>' +
      '<div id="v13RepTo" class="v13-note" style="display:none;padding:0 4px 4px"></div><div class="v13-inp">' + avatar({ display_name: A.myName() }, 32) + '<input id="v13CmIn" maxlength="500" placeholder="Add a comment…" enterkeyhint="send"><button type="button" data-v13="cs-post">Post</button></div>', {});
    var inp = $('v13CmIn'); if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); postComment(); } });
    loadComments();
  }
  A.openComments = openComments;
  async function loadComments() {
    if (!CS) return; var cid = CS.p.cloudId;
    var r = await sb().from('post_comments').select('id,author_id,author_name,body,created_at,media_position,parent_id').eq('post_id', cid).order('created_at').limit(300);
    var rows = r.data || [], ids = rows.map(function (x) { return x.id; }), likes = { data: [] };
    if (ids.length) likes = await sb().from('comment_likes').select('comment_id,user_id').in('comment_id', ids);
    var lc = {}, mine = {}; (likes.data || []).forEach(function (l) { lc[l.comment_id] = (lc[l.comment_id] || 0) + 1; if (l.user_id === me()) mine[l.comment_id] = 1; });
    var pm = await A.profilesByIds(rows.map(function (x) { return x.author_id; }));
    if (!CS) return;
    var list = rows.filter(function (x) { return CS.pos == null ? true : x.media_position === CS.pos || (x.parent_id && rows.some(function (y) { return y.id === x.parent_id && y.media_position === CS.pos; })); });
    var top = list.filter(function (x) { return !x.parent_id; }), postAuthor = CS.p.authorId;
    function one(c, rep) {
      var p = pm[c.author_id] || { display_name: c.author_name }, can = c.author_id === me() || postAuthor === me();
      return '<div class="v13-cm' + (rep ? ' rep' : '') + '">' + avatar(p, rep ? 26 : 32) + '<div class="tx"><b>' + esc(p.display_name || c.author_name || 'Member') + '</b>' + (c.author_id === postAuthor ? '<span class="ptag">Author</span>' : '') + (c.media_position != null && CS.pos == null ? '<span class="ptag">📷 ' + (c.media_position + 1) + '</span>' : '') + ' ' + esc(c.body) +
        '<small>' + esc(ago(Date.parse(c.created_at))) + ' <button type="button" data-v13="cs-reply" data-id="' + c.id + '" data-name="' + esc(p.display_name || 'Member') + '" data-root="' + (c.parent_id || c.id) + '">Reply</button>' + (can ? '<button type="button" data-v13="cs-del" data-id="' + c.id + '">Delete</button>' : '') + (c.author_id !== me() ? '<button type="button" data-v13="cs-report" data-id="' + c.id + '" data-uid="' + c.author_id + '">Report</button>' : '') + '</small></div>' +
        '<button type="button" class="lk' + (mine[c.id] ? ' on' : '') + '" data-v13="cs-like" data-id="' + c.id + '" data-on="' + (mine[c.id] ? 1 : 0) + '">' + (mine[c.id] ? '♥' : '♡') + '<small>' + (lc[c.id] || '') + '</small></button></div>';
    }
    var h = top.map(function (c) { return one(c, false) + list.filter(function (x) { return x.parent_id === c.id; }).map(function (x) { return one(x, true); }).join(''); }).join('');
    var box = $('v13CmList'); if (box) box.innerHTML = h || '<p class="v13-empty">No comments yet. Start the conversation.</p>';
  }
  async function postComment() {
    if (!CS || A.needSignIn()) return; var inp = $('v13CmIn'), t = inp && inp.value.trim(); if (!t) return;
    inp.disabled = true;
    var row = { post_id: CS.p.cloudId, author_id: me(), body: t.slice(0, 500), media_position: CS.pos, parent_id: CS.reply ? CS.reply.root : null };
    var r = await sb().from('post_comments').insert(row);
    inp.disabled = false;
    if (r.error) { toast(/row-level|policy/i.test(r.error.message) ? 'This member limits who can comment.' : r.error.message); return; }
    inp.value = ''; CS.reply = null; $('v13RepTo').style.display = 'none';
    if (CS.pos != null) { var m = META[CS.p.cloudId]; if (m) m.pc[CS.pos] = (m.pc[CS.pos] || 0) + 1; }
    loadComments(); try { avCloud.pullFeed(true); } catch (e) {}
  }
  A.on('cs-post', postComment);
  A.on('cs-emo', function (t) { var i = $('v13CmIn'); if (i) { i.value += t.getAttribute('data-e'); i.focus(); } });
  A.on('cs-pos', function (t) { if (!CS) return; var v = t.getAttribute('data-i'); CS.pos = v === '' ? null : +v; D.querySelectorAll('[data-v13="cs-pos"]').forEach(function (b) { b.classList.toggle('on', b === t); }); loadComments(); });
  A.on('cs-reply', function (t) { if (!CS) return; CS.reply = { root: t.getAttribute('data-root') }; var r = $('v13RepTo'); r.style.display = ''; r.innerHTML = 'Replying to ' + esc(t.getAttribute('data-name')) + ' · <a href="#" data-v13="cs-unreply">cancel</a>'; var i = $('v13CmIn'); i.value = '@' + t.getAttribute('data-name').split(' ')[0] + ' '; i.focus(); });
  A.on('cs-unreply', function () { if (CS) CS.reply = null; $('v13RepTo').style.display = 'none'; });
  A.on('cs-del', async function (t) { if (!confirm('Delete this comment?')) return; var r = await sb().from('post_comments').delete().eq('id', t.getAttribute('data-id')); if (r.error) toast(r.error.message); loadComments(); try { avCloud.pullFeed(true); } catch (e) {} });
  A.on('cs-like', async function (t) {
    if (A.needSignIn()) return; var id = t.getAttribute('data-id'), on = t.getAttribute('data-on') === '1';
    var r = on ? await sb().from('comment_likes').delete().eq('comment_id', id).eq('user_id', me()) : await sb().from('comment_likes').insert({ comment_id: id, user_id: me() });
    if (r.error && r.error.code !== '23505') toast(r.error.message); A.haptic(); loadComments();
  });
  A.on('cs-report', async function (t) { if (A.needSignIn()) return; var r = await sb().from('content_reports').insert({ reported_user_id: t.getAttribute('data-uid'), target_type: 'comment', target_ref: t.getAttribute('data-id'), reason: 'Inappropriate content' }); toast(r.error ? r.error.message : 'Reported. Our safety team reviews every report within 24 hours.'); });

  /* ---------------- story rings: one per person, gold = unseen, green = close friends ---------------- */
  function seenSet() { try { return JSON.parse(localStorage.getItem('av13_seen') || '{}'); } catch (e) { return {}; } }
  function markSeen(id) { var s = seenSet(); s[id] = Date.now(); var k = Object.keys(s); if (k.length > 400) k.sort(function (a, b) { return s[a] - s[b]; }).slice(0, 100).forEach(function (x) { delete s[x]; }); try { localStorage.setItem('av13_seen', JSON.stringify(s)); } catch (e) {} }
  A.decorateStories = function () {
    var row = $('storiesRow'), s = S(); if (!row || !s) return;
    var seen = seenSet(), groups = {}, order = [];
    (s.stories || []).forEach(function (st) { if (!st.cloudId) return; var k = st.authorId || st.user; if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(st); });
    if (!order.length) return;
    row.querySelectorAll('.story-ring[data-action="open-story"]').forEach(function (b) {
      var st = (s.stories || []).filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
      if (st && st.cloudId) b.remove();
    });
    var add = row.querySelector('.story-ring.add'), html = '';
    order.sort(function (a, b) { if (a === me()) return -1; if (b === me()) return 1; var ua = groups[a].some(function (x) { return !seen[x.cloudId]; }), ub = groups[b].some(function (x) { return !seen[x.cloudId]; }); return ua === ub ? 0 : ua ? -1 : 1; });
    order.forEach(function (k) {
      var g = groups[k], unseen = g.some(function (x) { return !seen[x.cloudId]; }), first = g[g.length - 1], s0 = S();
      html += '<button type="button" class="story-ring ' + (unseen ? 'v13u' : 'v13s') + '" data-v13="story-open" data-author="' + esc(k) + '">' +
        (first.photo && !(s0 && s0.dataSaver) && !/\.(mp4|webm|mov)(\?|$)/i.test(first.photo) ? '<img class="story-avatar" src="' + esc(first.photo) + '" alt="">' : '<span class="story-avatar grad">' + esc((first.user || '?').charAt(0)) + '</span>') +
        '<span>' + esc(k === me() ? 'Your story' : (first.user || '').split(' ')[0]) + '</span></button>';
    });
    if (add) add.insertAdjacentHTML('afterend', html); else row.insertAdjacentHTML('afterbegin', html);
  };
  A.on('story-open', function (t) { openStories(t.getAttribute('data-author')); });

  /* ---------------- story viewer ---------------- */
  var SV = null;
  A.layerOpen = (function (prev) { return function () { return !!SV || prev(); }; })(A.layerOpen);
  A.closeLayer = (function (prev) { return function () { if (SV) closeViewer(); else prev(); }; })(A.closeLayer);
  async function openStories(author, startId) {
    if (!sb() || !me()) { toast('Sign in to see stories'); return; }
    var authors = [];
    var row = $('storiesRow'); if (row) row.querySelectorAll('[data-v13="story-open"]').forEach(function (b) { authors.push(b.getAttribute('data-author')); });
    if (authors.indexOf(author) < 0) authors = [author];
    SV = { authors: authors, ai: authors.indexOf(author), list: [], i: 0, t0: 0, paused: false, dur: 5000, startId: startId };
    await loadAuthor();
  }
  A.openStories = openStories;
  A.openStoryById = async function (id) {
    if (!sb() || !me()) return;
    var r = await sb().from('stories').select('id,author_id').eq('id', id).maybeSingle();
    if (!r.data) { toast('This story has ended or is private.'); return; }
    openStories(r.data.author_id, id);
  };
  async function loadAuthor() {
    if (!SV) return;
    var a = SV.authors[SV.ai];
    var r = await sb().from('stories').select('id,author_id,media_path,thumb_path,media_type,caption,created_at,expires_at,post_id,stickers,overlays,audience,place_name').eq('author_id', a).gt('expires_at', new Date().toISOString()).order('created_at');
    var pm = await A.profilesByIds([a]);
    if (!SV) return;
    SV.list = r.data || []; SV.prof = pm[a] || { display_name: 'Member', id: a };
    if (!SV.list.length) { return nextAuthor(1); }
    var seen = seenSet(); SV.i = 0;
    if (SV.startId) { SV.i = Math.max(0, SV.list.findIndex(function (x) { return x.id === SV.startId; })); SV.startId = null; }
    else { var f = SV.list.findIndex(function (x) { return !seen[x.id]; }); if (f > 0) SV.i = f; }
    paintStory();
  }
  function ensureViewerEl() {
    var el = $('v13Sv'); if (el) return el;
    el = D.createElement('div'); el.id = 'v13Sv'; el.className = 'v13-sv'; D.body.appendChild(el);
    var hold = null, sx = 0, sy = 0;
    el.addEventListener('pointerdown', function (e) { if (e.target.closest('button,input,.ist')) return; sx = e.clientX; sy = e.clientY; hold = setTimeout(function () { if (SV) { SV.paused = true; SV.pauseAt = Date.now(); } }, 220); });
    el.addEventListener('pointerup', function (e) {
      if (e.target.closest('button,input,.ist')) return; clearTimeout(hold);
      if (!SV) return;
      if (SV.paused && SV.pauseAt) { SV.paused = false; SV.t0 += Date.now() - SV.pauseAt; SV.pauseAt = 0; return; }
      if (e.clientY - sy > 90) return closeViewer();
      if (Math.abs(e.clientX - sx) > 60) return nextAuthor(e.clientX < sx ? 1 : -1);
      if (e.clientX < el.clientWidth * 0.33) prev(); else next();
    });
    return el;
  }
  function paintStory() {
    if (!SV) return; var st = SV.list[SV.i], el = ensureViewerEl(), mine = st.author_id === me();
    var url = pubUrl('story-images', st.media_path), vid = st.media_type === 'video';
    el.innerHTML = '<div class="bars">' + SV.list.map(function (_, k) { return '<i><b style="width:' + (k < SV.i ? 100 : 0) + '%"></b></i>'; }).join('') + '</div>' +
      '<div class="who">' + avatar(SV.prof, 34) + '<div><b>' + esc(SV.prof.display_name) + '</b> <small>' + esc(ago(Date.parse(st.created_at))) + (st.audience === 'close' ? ' · 💚 Close friends' : '') + (st.place_name ? ' · 📍 ' + esc(st.place_name) : '') + '</small></div><span class="sp"></span>' +
      '<button type="button" data-v13="sv-more" aria-label="More">⋯</button><button type="button" data-v13="sv-close" aria-label="Close">✕</button></div>' +
      '<div class="med">' + (vid ? '<video src="' + esc(url) + '" playsinline autoplay muted' + '></video>' : '<img src="' + esc(url) + '" alt="">') + overlayHtml(st) + stickerHtml(st) + (st.caption ? '<div class="cap">' + esc(st.caption) + '</div>' : '') + '</div>' +
      (mine ? '<div class="foot"><button type="button" data-v13="sv-viewers" style="font-size:.95rem;width:auto">👁 Seen by …</button><span style="flex:1"></span><button type="button" data-v13="sv-hl" aria-label="Add to highlight">⭐</button><button type="button" data-v13="sv-share" aria-label="Share">✈️</button><button type="button" data-v13="sv-del" aria-label="Delete">🗑</button></div>'
        : '<div class="qr">' + ['😂', '😮', '😍', '😢', '👏', '🔥', '🎉', '💯'].map(function (e) { return '<button type="button" data-v13="sv-react" data-e="' + e + '">' + e + '</button>'; }).join('') + '</div>' +
          '<div class="foot"><input id="v13SvIn" maxlength="300" placeholder="Send message…" enterkeyhint="send"><button type="button" data-v13="sv-like" aria-label="Like">♡</button><button type="button" data-v13="sv-share" aria-label="Share">✈️</button></div>');
    markSeen(st.id);
    sb().from('story_views').upsert({ story_id: st.id, viewer_id: me() }, { onConflict: 'story_id,viewer_id', ignoreDuplicates: true }).then(function () {});
    if (mine) sb().from('story_views').select('viewer_id', { count: 'exact', head: true }).eq('story_id', st.id).then(function (r) { var b = el.querySelector('[data-v13="sv-viewers"]'); if (b) b.textContent = '👁 Seen by ' + (r.count || 0); });
    var inp = $('v13SvIn');
    if (inp) { inp.addEventListener('focus', function () { SV.paused = true; SV.pauseAt = Date.now(); }); inp.addEventListener('blur', function () { if (SV && SV.paused) { SV.paused = false; SV.t0 += Date.now() - (SV.pauseAt || Date.now()); } }); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); replyStory(); } }); }
    if (st.stickers) loadPoll(st);
    SV.dur = 5000; SV.t0 = Date.now(); SV.paused = false;
    if (vid) { var v = el.querySelector('video'); v.addEventListener('loadedmetadata', function () { if (v.duration && isFinite(v.duration)) SV.dur = Math.min(15000, v.duration * 1000); SV.t0 = Date.now(); }); v.muted = false; v.play().catch(function () { v.muted = true; v.play().catch(function () {}); }); }
    tick();
  }
  function overlayHtml(st) {
    return (st.overlays || []).map(function (o) { return '<div class="ovl" style="left:' + (o.x * 100) + '%;top:' + (o.y * 100) + '%;transform:translate(-50%,-50%) rotate(' + (o.r || 0) + 'rad) scale(' + (o.s || 1) + ');color:' + esc(o.color || '#fff') + ';background:' + esc(o.bg || 'transparent') + ';font-family:' + esc(o.font || 'inherit') + ';font-size:' + ((o.fs || 30) * 0.9) + 'px">' + esc(o.text) + '</div>'; }).join('');
  }
  function stickerHtml(st) {
    var mine = st.author_id === me();
    return (st.stickers || []).map(function (s, k) {
      var pos = 'left:' + (s.x * 100) + '%;top:' + (s.y * 100) + '%;';
      if (s.kind === 'poll') return '<div class="ist" style="' + pos + '" data-k="' + k + '">' + esc(s.text) + '<div class="o"><button type="button" data-v13="sv-vote" data-a="' + esc(s.a) + '"><i style="width:0"></i><span>' + esc(s.a) + '</span></button><button type="button" data-v13="sv-vote" data-a="' + esc(s.b) + '"><i style="width:0"></i><span>' + esc(s.b) + '</span></button></div></div>';
      if (s.kind === 'q') return '<div class="ist" style="' + pos + '">' + esc(s.text) + (mine ? '<button type="button" class="go secondary" data-v13="sv-answers">See answers</button>' : '<input id="v13QIn" maxlength="200" placeholder="Type your answer"><button type="button" class="go" data-v13="sv-answer">Send</button>') + '</div>';
      if (s.kind === 'ay') return '<div class="ist" style="' + pos + '">✨ Add Yours<br>' + esc(s.text) + '<button type="button" class="go" data-v13="sv-addyours" data-t="' + esc(s.text) + '">Add yours</button>' + (mine ? '<button type="button" class="go secondary" data-v13="sv-answers">See who joined</button>' : '') + '</div>';
      return '';
    }).join('');
  }
  async function loadPoll(st) {
    if (!(st.stickers || []).some(function (s) { return s.kind === 'poll'; })) return;
    var r = await sb().rpc('story_poll_counts', { sid: st.id }), mineR = await sb().from('story_responses').select('answer').eq('story_id', st.id).eq('user_id', me()).eq('kind', 'poll').maybeSingle();
    var counts = {}, tot = 0; (r.data || []).forEach(function (x) { counts[x.answer] = x.n; tot += x.n; });
    if (!mineR.data && st.author_id !== me()) return;
    D.querySelectorAll('#v13Sv [data-v13="sv-vote"]').forEach(function (b) { var a = b.getAttribute('data-a'), pc = tot ? Math.round((counts[a] || 0) * 100 / tot) : 0; b.querySelector('i').style.width = pc + '%'; b.querySelector('span').textContent = a + ' · ' + pc + '%'; });
  }
  function tick() {
    if (!SV) return; cancelAnimationFrame(SV.raf);
    var bar = D.querySelectorAll('#v13Sv .bars i b')[SV.i];
    (function f() {
      if (!SV) return;
      if (!SV.paused) { var p = (Date.now() - SV.t0) / SV.dur; if (bar) bar.style.width = Math.min(100, p * 100) + '%'; if (p >= 1) return next(); }
      SV.raf = requestAnimationFrame(f);
    })();
  }
  function next() { if (!SV) return; if (SV.i < SV.list.length - 1) { SV.i++; paintStory(); } else nextAuthor(1); }
  function prev() { if (!SV) return; if (SV.i > 0) { SV.i--; paintStory(); } else nextAuthor(-1); }
  function nextAuthor(d) { if (!SV) return; SV.ai += d; if (SV.ai < 0 || SV.ai >= SV.authors.length) return closeViewer(); loadAuthor(); }
  function closeViewer() { if (SV) cancelAnimationFrame(SV.raf); SV = null; var el = $('v13Sv'); if (el) el.remove(); try { renderStories(); } catch (e) {} }
  function cur() { return SV && SV.list[SV.i]; }
  async function replyStory(text) {
    var st = cur(); if (!st) return; var inp = $('v13SvIn'); text = text || (inp && inp.value.trim()); if (!text) return;
    try {
      var peer = W.avCloud.ensurePeer ? avCloud.ensurePeer({ id: st.author_id, display_name: SV.prof.display_name, handle: SV.prof.handle || '' }) : null;
      await avCloud.sendText(st.author_id, '↩️ Replied to your story: ' + text);
      if (inp) { inp.value = ''; inp.blur(); }
      toast('Sent');
    } catch (e) { toast('Could not send: ' + ((e && e.message) || e)); }
  }
  A.on('sv-close', closeViewer);
  A.on('sv-react', async function (t) { var st = cur(); if (!st) return; var e = t.getAttribute('data-e'); A.haptic(); await sb().from('story_views').upsert({ story_id: st.id, viewer_id: me(), reaction: e }, { onConflict: 'story_id,viewer_id' }); toast('Reacted ' + e); });
  A.on('sv-like', async function (t) { var st = cur(); if (!st) return; t.textContent = '♥'; t.style.color = '#ff4d6d'; await sb().from('story_views').upsert({ story_id: st.id, viewer_id: me(), reaction: '❤️' }, { onConflict: 'story_id,viewer_id' }); });
  A.on('sv-share', function () { var st = cur(); if (!st) return; SV.paused = true; SV.pauseAt = Date.now(); A.share({ kind: 'story', id: st.id, text: SV.prof.display_name + '’s story on Afro Vibe' }).then(function () { if (SV) { SV.paused = false; SV.t0 += Date.now() - SV.pauseAt; } }); });
  A.on('sv-vote', async function (t) { var st = cur(); if (!st || st.author_id === me()) return; var r = await sb().from('story_responses').insert({ story_id: st.id, user_id: me(), kind: 'poll', answer: t.getAttribute('data-a') }); if (r.error && r.error.code !== '23505') toast(r.error.message); A.haptic(); loadPoll(st); });
  A.on('sv-answer', async function () { var st = cur(), i = $('v13QIn'), v = i && i.value.trim(); if (!st || !v) return; var r = await sb().from('story_responses').insert({ story_id: st.id, user_id: me(), kind: 'question', answer: v.slice(0, 200) }); toast(r.error ? (r.error.code === '23505' ? 'You already answered' : r.error.message) : 'Answer sent'); if (i) i.value = ''; });
  A.on('sv-addyours', async function (t) { var st = cur(), txt = t.getAttribute('data-t'); if (st && st.author_id !== me()) await sb().from('story_responses').insert({ story_id: st.id, user_id: me(), kind: 'addyours', answer: 'joined' }); closeViewer(); A.openCamera({ mode: 'story', addYours: txt }); });
  A.on('sv-answers', async function () {
    var st = cur(); if (!st) return; SV.paused = true; SV.pauseAt = Date.now();
    var r = await sb().from('story_responses').select('user_id,kind,answer,created_at').eq('story_id', st.id).order('created_at', { ascending: false }).limit(200), pm = await A.profilesByIds((r.data || []).map(function (x) { return x.user_id; }));
    A.openBottom('Responses', (r.data || []).map(function (x) { var p = pm[x.user_id] || {}; return '<div class="v13-li">' + avatar(p, 34) + '<span class="v13-main"><b>' + esc(p.display_name || 'Member') + '</b><small>' + esc(x.kind === 'poll' ? 'Voted ' + x.answer : x.kind === 'addyours' ? 'Joined your Add Yours' : x.answer) + '</small></span></div>'; }).join('') || '<p class="v13-empty">No responses yet.</p>', '', { onClose: function () { if (SV) { SV.paused = false; SV.t0 += Date.now() - SV.pauseAt; } } });
  });
  A.on('sv-viewers', async function () {
    var st = cur(); if (!st) return; SV.paused = true; SV.pauseAt = Date.now();
    var r = await sb().from('story_views').select('viewer_id,reaction,viewed_at').eq('story_id', st.id).order('viewed_at', { ascending: false }).limit(300), pm = await A.profilesByIds((r.data || []).map(function (x) { return x.viewer_id; }));
    A.openBottom('Seen by ' + (r.data || []).length, (r.data || []).map(function (x) { var p = pm[x.viewer_id] || {}; return '<div class="v13-li">' + avatar(p, 36) + '<span class="v13-main"><b>' + esc(p.display_name || 'Member') + '</b><small>' + esc(ago(Date.parse(x.viewed_at))) + '</small></span><span style="font-size:1.3rem">' + esc(x.reaction || '') + '</span></div>'; }).join('') || '<p class="v13-empty">No views yet.</p>', '', { onClose: function () { if (SV) { SV.paused = false; SV.t0 += Date.now() - SV.pauseAt; } } });
  });
  A.on('sv-del', async function () { var st = cur(); if (!st || !confirm('Delete this story?')) return; await sb().from('stories').delete().eq('id', st.id); try { await sb().storage.from('story-images').remove([st.media_path].concat(st.thumb_path ? [st.thumb_path] : [])); } catch (e) {} toast('Story deleted'); closeViewer(); try { avV12.pullStories(); } catch (e) {} });
  A.on('sv-more', function () {
    var st = cur(); if (!st) return; SV.paused = true; SV.pauseAt = Date.now(); var mine = st.author_id === me();
    A.openBottom('', (mine ? '<button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="sv-hl">⭐ Add to highlight</button>' : '<button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="sv-report">⚑ Report story</button><button type="button" class="secondary" style="width:100%;margin:5px 0;color:#f87171" data-v13="sv-block">⛔ Block ' + esc(SV.prof.display_name) + '</button>') +
      (st.post_id ? '<button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="sv-post">View post</button>' : ''), '', { auto: true, onClose: function () { if (SV) { SV.paused = false; SV.t0 += Date.now() - SV.pauseAt; } } });
  });
  A.on('sv-post', function () { var st = cur(); A.closeBottom(); if (st && st.post_id) { closeViewer(); avV12.openPost(st.post_id); } });
  A.on('sv-report', async function () { var st = cur(); A.closeBottom(); if (!st) return; var r = await sb().from('content_reports').insert({ reported_user_id: st.author_id, target_type: 'story', target_ref: st.id, reason: 'Inappropriate content' }); toast(r.error ? r.error.message : 'Reported. Our safety team reviews every report within 24 hours.'); });
  A.on('sv-block', async function () { var st = cur(); A.closeBottom(); if (!st || !confirm('Block ' + SV.prof.display_name + '?')) return; var r = await sb().from('user_blocks').insert({ blocker_id: me(), blocked_id: st.author_id }); toast(r.error && r.error.code !== '23505' ? r.error.message : 'Blocked'); closeViewer(); try { avCloud.pullFeed(true); avV12.pullStories(); } catch (e) {} });

  /* ---------------- highlights ---------------- */
  A.on('sv-hl', async function () {
    var st = cur(); if (!st) return; A.closeBottom(); SV.paused = true; SV.pauseAt = Date.now();
    var r = await sb().from('story_highlights').select('id,title').eq('owner_id', me()).order('position');
    A.openBottom('Add to highlight', '<div class="v13-inp"><input id="v13HlNew" maxlength="30" placeholder="New highlight name"><button type="button" data-v13="hl-new">Create</button></div>' + (r.data || []).map(function (h) { return '<button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="hl-add" data-id="' + h.id + '">⭐ ' + esc(h.title) + '</button>'; }).join(''), '', { onClose: function () { if (SV) { SV.paused = false; SV.t0 += Date.now() - SV.pauseAt; } } });
  });
  async function addToHighlight(hid) {
    var st = cur(); if (!st) return;
    var ext = (st.media_path.match(/\.[a-z0-9]+$/i) || ['.jpg'])[0], dest = me() + '/hl/' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + ext;
    var cp = await sb().storage.from('story-images').copy(st.media_path, dest);
    if (cp.error) { toast('Could not save to highlight: ' + cp.error.message); return; }
    var r = await sb().from('story_highlight_items').insert({ highlight_id: hid, owner_id: me(), media_path: dest, media_type: st.media_type || 'image', caption: st.caption || null });
    if (r.error) { toast(r.error.message); return; }
    var h = await sb().from('story_highlights').select('cover_path').eq('id', hid).maybeSingle();
    if (h.data && !h.data.cover_path) await sb().from('story_highlights').update({ cover_path: st.media_type === 'video' ? (st.thumb_path || null) : dest }).eq('id', hid);
    A.closeBottom(); toast('Added to highlight ⭐');
  }
  A.on('hl-add', function (t) { addToHighlight(t.getAttribute('data-id')); });
  A.on('hl-new', async function () {
    var n = ($('v13HlNew').value || '').trim(); if (!n) return toast('Give it a name');
    var r = await sb().from('story_highlights').insert({ owner_id: me(), title: n.slice(0, 30) }).select('id').single();
    if (r.error) return toast(r.error.message); addToHighlight(r.data.id);
  });
  async function highlightsRow(uid, mine) {
    var r = await sb().from('story_highlights').select('id,title,cover_path').eq('owner_id', uid).order('position').order('created_at');
    var list = r.data || []; if (!list.length && !mine) return '';
    return '<div class="v13-hl">' + (mine ? '<button type="button" data-v13="hl-help"><div class="c">＋</div>New</button>' : '') + list.map(function (h) { return '<button type="button" data-v13="hl-open" data-id="' + h.id + '" data-t="' + esc(h.title) + '"><div class="c">' + (h.cover_path ? '<img src="' + esc(pubUrl('story-images', h.cover_path)) + '" alt="">' : '⭐') + '</div>' + esc(h.title) + '</button>'; }).join('') + '</div>';
  }
  A.highlightsRow = highlightsRow;
  A.on('hl-help', function () { toast('Open one of your stories and tap ⭐ to add it to a highlight.'); });
  A.on('hl-open', async function (t) {
    var id = t.getAttribute('data-id'), r = await sb().from('story_highlight_items').select('id,media_path,media_type,caption,created_at,owner_id').eq('highlight_id', id).order('created_at');
    var items = r.data || []; if (!items.length) return toast('This highlight is empty');
    var pm = await A.profilesByIds([items[0].owner_id]);
    SV = { authors: [items[0].owner_id], ai: 0, list: items.map(function (x) { return { id: 'hl-' + x.id, hlItem: x.id, author_id: x.owner_id, media_path: x.media_path, media_type: x.media_type, caption: x.caption, created_at: x.created_at, stickers: null, overlays: null }; }), i: 0, prof: pm[items[0].owner_id] || { display_name: t.getAttribute('data-t') } };
    paintHighlight();
  });
  function paintHighlight() {
    // highlights reuse the viewer without views, replies or stickers
    var origUpsert = null; paintStoryLite();
  }
  function paintStoryLite() {
    if (!SV) return; var st = SV.list[SV.i], el = ensureViewerEl(), url = pubUrl('story-images', st.media_path);
    el.innerHTML = '<div class="bars">' + SV.list.map(function (_, k) { return '<i><b style="width:' + (k < SV.i ? 100 : 0) + '%"></b></i>'; }).join('') + '</div><div class="who">' + avatar(SV.prof, 34) + '<div><b>' + esc(SV.prof.display_name) + '</b></div><span class="sp"></span>' + (st.author_id === me() ? '<button type="button" data-v13="hl-rm" aria-label="Remove">🗑</button>' : '') + '<button type="button" data-v13="sv-close">✕</button></div>' +
      '<div class="med">' + (st.media_type === 'video' ? '<video src="' + esc(url) + '" playsinline autoplay></video>' : '<img src="' + esc(url) + '" alt="">') + (st.caption ? '<div class="cap">' + esc(st.caption) + '</div>' : '') + '</div>';
    SV.dur = 5000; SV.t0 = Date.now(); SV.paused = false; SV.lite = true; tick();
  }
  var _paint = paintStory;
  paintStory = function () { if (SV && SV.lite) return paintStoryLite(); return _paint(); };
  A.on('hl-rm', async function () { var st = cur(); if (!st || !confirm('Remove from this highlight?')) return; await sb().from('story_highlight_items').delete().eq('id', st.hlItem); try { await sb().storage.from('story-images').remove([st.media_path]); } catch (e) {} toast('Removed'); closeViewer(); });

  /* ---------------- close friends ---------------- */
  A.openCloseFriends = function () {
    if (A.needSignIn()) return;
    A.openSheet('Close friends', async function (body) {
      var cf = await sb().from('close_friends').select('friend_id').eq('owner_id', me()), on = {};
      (cf.data || []).forEach(function (x) { on[x.friend_id] = 1; });
      var f = await sb().from('follows').select('follower_id').eq('followee_id', me()).eq('status', 'accepted').limit(300);
      var ids = Array.from(new Set((f.data || []).map(function (x) { return x.follower_id; }).concat(Object.keys(on)))), pm = await A.profilesByIds(ids);
      body.innerHTML = '<p class="v13-note">Only people on this list see stories you share to 💚 Close friends. They are not told when you add or remove them.</p>' +
        (ids.length ? ids.map(function (id) { var p = pm[id] || { display_name: 'Member' }; return '<div class="v13-li">' + avatar(p, 40) + '<span class="v13-main"><b>' + esc(p.display_name) + '</b><small>' + (p.handle ? '@' + esc(p.handle) : '') + '</small></span><button type="button" class="v13-btn ' + (on[id] ? '' : 'secondary') + '" data-v13="cf-toggle" data-id="' + id + '" data-on="' + (on[id] ? 1 : 0) + '">' + (on[id] ? '💚 Added' : 'Add') + '</button></div>'; }).join('') : '<p class="v13-empty">Your followers appear here.</p>');
    });
  };
  A.on('cf-toggle', async function (t) {
    var id = t.getAttribute('data-id'), on = t.getAttribute('data-on') === '1';
    var r = on ? await sb().from('close_friends').delete().eq('owner_id', me()).eq('friend_id', id) : await sb().from('close_friends').insert({ owner_id: me(), friend_id: id });
    if (r.error) return toast(r.error.message);
    t.setAttribute('data-on', on ? 0 : 1); t.textContent = on ? 'Add' : '💚 Added'; t.classList.toggle('secondary', on);
  });

  /* ---------------- Profile tab ---------------- */
  var PT = 'grid';
  A.renderMe = async function (pane) {
    if (!me() || !sb()) {
      pane.innerHTML = '<div class="v13-pro"><div class="top">' + avatar({ display_name: A.myName() }, 78) + '<div><h2 style="margin:0">' + esc(A.myName()) + '</h2><p class="v13-note">Sign in to share photos, stories and highlights.</p></div></div>' +
        '<div class="v13-row"><button type="button" data-v13="go" data-go="settings">Sign in / settings ⚙</button></div><div class="v13-row"><button type="button" class="secondary" data-v13="invite-app">📲 Share Afro Vibe</button></div></div>';
      return;
    }
    pane.innerHTML = '<p class="v13-empty">Loading…</p>';
    var uid = me();
    var q = await Promise.all([
      sb().from('profiles').select('id,display_name,handle,bio,city,avatar_path,is_private,is_founding').eq('id', uid).maybeSingle(),
      sb().rpc('follow_counts', { uid: uid }),
      sb().from('posts').select('id,image_path,body,created_at').eq('author_id', uid).order('created_at', { ascending: false }).limit(60),
      sb().rpc('crew_badge', { uid: uid })
    ]);
    var p = q[0].data || { display_name: A.myName() }, c = (q[1].data && q[1].data[0]) || { followers: 0, following: 0 }, posts = q[2].data || [], crew = q[3].data || 0;
    var ids = posts.map(function (x) { return x.id; }), media = {};
    if (ids.length) { var m = await sb().from('post_media').select('post_id,path,thumb_path,position').in('post_id', ids).order('position'); (m.data || []).forEach(function (x) { (media[x.post_id] = media[x.post_id] || []).push(x); }); }
    var hl = await highlightsRow(uid, true);
    var h = '<div class="v13-pro"><div class="top">' + avatar(p, 82) + '<div class="st"><div><b>' + posts.length + '</b><small>Posts</small></div><div><b>' + c.followers + '</b><small>Followers</small></div><div><b>' + c.following + '</b><small>Following</small></div></div></div>' +
      '<h3 style="margin:10px 0 0">' + esc(p.display_name) + (p.is_private ? ' 🔒' : '') + '</h3>' + (p.handle ? '<div class="v13-note">@' + esc(p.handle) + (p.city ? ' · ' + esc(p.city) : '') + '</div>' : '') +
      (p.is_founding ? '<span class="v13-badge" style="background:rgba(255,182,18,.18);color:#ffd36b">Founding member</span>' : '') + (crew ? '<span class="v13-badge">👥 Trusted crew · ' + crew + '</span>' : '') +
      (p.bio ? '<p style="margin:6px 0">' + esc(p.bio) + '</p>' : '') +
      '<div class="v13-row"><button type="button" class="secondary" data-v13="go" data-go="settings">Edit profile</button><button type="button" class="secondary" data-v13="share-me">Share profile</button><button type="button" class="secondary" style="flex:0 0 48px" data-v13="me-gear" aria-label="Settings">⚙</button></div>' +
      '<div class="v13-row"><button type="button" data-v13="invite-app">📲 Share Afro Vibe</button><button type="button" class="secondary" data-v13="cf-open">💚 Close friends</button></div></div>' + hl +
      '<div class="v13-tabs"><button type="button" data-v13="me-tab" data-t="grid" class="' + (PT === 'grid' ? 'on' : '') + '">▦ Grid</button><button type="button" data-v13="me-tab" data-t="albums" class="' + (PT === 'albums' ? 'on' : '') + '">📁 Albums</button><button type="button" data-v13="me-tab" data-t="collabs" class="' + (PT === 'collabs' ? 'on' : '') + '">🤝 Collabs</button></div><div id="v13MeBody"></div>';
    pane.innerHTML = h;
    var b = $('v13MeBody');
    if (PT === 'grid') {
      var withImg = posts.filter(function (x) { return media[x.id] || x.image_path; });
      b.innerHTML = withImg.length ? '<div class="v13-tiles" style="padding:0">' + withImg.map(function (x) { var mm = media[x.id] || [], cover = mm[0] ? (mm[0].thumb_path || mm[0].path) : x.image_path; return '<button type="button" class="v13-tile" data-v13="post" data-id="' + x.id + '"><img src="' + esc(pubUrl('post-images', cover)) + '" alt="" loading="lazy">' + (mm.length > 1 ? '<span class="v13-multi">⧉ ' + mm.length + '</span>' : '') + '</button>'; }).join('') + '</div>'
        : '<div class="v13-empty">No photos yet.<br><br><button type="button" style="width:auto" data-v13="create-post">📷 Post your first photo</button></div>';
    } else if (PT === 'albums') {
      var cr = await sb().from('collections').select('id,name,is_public,collection_items(count)').eq('owner_id', uid).order('created_at', { ascending: false });
      b.innerHTML = '<div class="v13-row" style="padding:0 14px"><button type="button" class="secondary" data-v13="album-new">＋ New album</button></div>' + ((cr.data || []).map(function (x) { var n = x.collection_items && x.collection_items[0] ? x.collection_items[0].count : 0; return '<div class="v13-li" style="padding:10px 14px"><button type="button" class="v13-main" data-v13="album" data-id="' + x.id + '"><b>📁 ' + esc(x.name) + '</b><small>' + n + ' post' + (n === 1 ? '' : 's') + (x.is_public ? ' · on your profile' : ' · private') + '</small></button></div>'; }).join('') || '<p class="v13-empty">Group photos into albums like “Dezemba 2026” or “Food spots”. Use 🔖 on any post.</p>');
    } else {
      var co = await sb().from('post_collabs').select('post_id,status').eq('user_id', uid);
      var rows = co.data || [], pend = rows.filter(function (x) { return x.status === 'pending'; });
      b.innerHTML = (pend.length ? '<div class="v13-card"><b>Collab invites</b>' + pend.map(function (x) { return '<div class="v13-li"><button type="button" class="v13-main" data-v13="post" data-id="' + x.post_id + '"><b>View post</b><small>Invited you to collab</small></button><button type="button" class="v13-btn" data-v13="collab-ok" data-id="' + x.post_id + '">Accept</button><button type="button" class="v13-btn secondary" data-v13="collab-no" data-id="' + x.post_id + '">Decline</button></div>'; }).join('') + '</div>' : '') +
        (rows.filter(function (x) { return x.status === 'accepted'; }).map(function (x) { return '<div class="v13-li" style="padding:10px 14px"><button type="button" class="v13-main" data-v13="post" data-id="' + x.post_id + '"><b>🤝 Collab post</b><small>Shown on your profile</small></button></div>'; }).join('') || (pend.length ? '' : '<p class="v13-empty">Posts you make together with friends appear here.</p>'));
    }
  };
  A.on('me-tab', function (t) { PT = t.getAttribute('data-t'); A.renderMe($('me13')); });
  A.on('me-gear', function () { A.openBottom('Settings', '<button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="go" data-go="settings">👤 Account & profile</button><button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="cf-open">💚 Close friends</button><button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="go" data-go="crew">👥 Trusted crew & SOS contacts</button><button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="privacy12">🔒 Privacy</button><button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="go" data-go="safety">🛡️ Safety Center</button>', '', { auto: true }); });
  A.on('privacy12', function () { A.closeBottom(); if (W.avV12) avV12.openPrivacy(); });
  A.on('cf-open', function () { A.closeBottom(); A.openCloseFriends(); });
  A.on('share-me', async function () { var r = await sb().from('profiles').select('handle,display_name').eq('id', me()).maybeSingle(); A.share({ url: A.SITE + '/app/#profile=' + me(), text: 'Follow ' + ((r.data && r.data.display_name) || 'me') + ' on Afro Vibe' + (r.data && r.data.handle ? ' (@' + r.data.handle + ')' : '') }); });
  A.on('album', function (t) { if (W.avV12) avV12.openCollection(t.getAttribute('data-id')); });
  A.on('album-new', async function () { var n = prompt('Album name'); if (!n) return; var r = await sb().from('collections').insert({ owner_id: me(), name: n.trim().slice(0, 40) }); if (r.error) toast(/duplicate|unique/i.test(r.error.message) ? 'You already have that album' : r.error.message); A.renderMe($('me13')); });
  A.on('collab-ok', async function (t) { var r = await sb().from('post_collabs').update({ status: 'accepted' }).eq('post_id', t.getAttribute('data-id')).eq('user_id', me()); toast(r.error ? r.error.message : 'Collab accepted 🤝'); A.renderMe($('me13')); });
  A.on('collab-no', async function (t) { var r = await sb().from('post_collabs').delete().eq('post_id', t.getAttribute('data-id')).eq('user_id', me()); toast(r.error ? r.error.message : 'Declined'); A.renderMe($('me13')); });

  /* decorate 1.2 profile sheets with highlights, crew badge and a share button */
  function watchV12Profiles() {
    var obs = new MutationObserver(function () {
      var body = $('v12Body'); if (!body) return; var hero = body.querySelector('.v12-hero');
      if (!hero || hero.getAttribute('data-v13')) return; hero.setAttribute('data-v13', '1');
      var uid = W.avV12 && avV12.V && avV12.V.curProfile; if (!uid || !sb()) return;
      Promise.all([highlightsRow(uid, uid === me()), sb().rpc('crew_badge', { uid: uid })]).then(function (r) {
        if (!D.contains(hero)) return;
        var h = (r[1].data ? '<div style="text-align:center"><span class="v13-badge">👥 Trusted crew · ' + r[1].data + '</span></div>' : '') + r[0] +
          '<div class="v13-row" style="padding:0 2px"><button type="button" class="secondary" data-v13="share-profile" data-id="' + uid + '">✈️ Share profile</button>' + (uid !== me() ? '<button type="button" class="secondary" data-v13="crew-invite" data-id="' + uid + '">👥 Add to crew</button>' : '') + '</div>';
        hero.insertAdjacentHTML('afterend', h);
      });
    });
    var start = function () { var sh = $('v12Sheet'); if (sh) obs.observe(sh, { childList: true, subtree: true }); else setTimeout(start, 1500); };
    start();
  }
  A.on('share-profile', function (t) { A.share({ url: A.SITE + '/app/#profile=' + t.getAttribute('data-id'), text: 'Check out this profile on Afro Vibe' }); });

  A.boots.push(function () { patchRender(); watchV12Profiles(); try { render(); } catch (e) {} });
  A.afterSignIn = (function (prev) { return function () { if (prev) prev(); try { render(); renderStories(); } catch (e) {} }; })(A.afterSignIn);
})();
