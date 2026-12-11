/* Afro Vibe 1.3 hub: Tonight (heat map, venues, rooms, vibe clips, check-ins, power badges, rides, lobbies),
   Vibe Radio, artist uploads, crowd setlists, safety (Check on me, Made it home, crew), Vibe Match,
   events & business pages, Memories, Breaking News, Careers, Saved, Calling It. */
(function () {
  'use strict';
  var W = window, D = document, A = W.AV13;
  var $ = A.$, esc = A.esc, sb = A.sb, me = A.me, toast = A.toast, S = A.S, ago = A.ago, pubUrl = A.pubUrl, avatar = A.avatar;

  A.addCss('v13HubCss', '' +
    '.v13-hrow .v13-pill{white-space:nowrap;flex-shrink:0;}' +
    '.v13-tn{padding:6px 0 0;}.v13-tn h2{margin:4px 14px 2px;font-size:1.35rem;}.v13-tn .sub{margin:0 14px 6px;color:var(--muted);font-size:.85rem;}' +
    '.v13-qa{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:6px 14px;}' +
    '.v13-qa button{min-height:74px;border-radius:14px;padding:6px 2px;font-size:.76rem;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;background:var(--card);border:1px solid var(--border);box-shadow:none;color:var(--text);}' +
    '.v13-qa button span{font-size:1.45rem;}' +
    '.v13-ven{display:flex;align-items:center;gap:10px;padding:10px 12px;margin:6px 14px;border:1px solid var(--border);border-radius:14px;background:var(--card);width:calc(100% - 28px);text-align:left;color:var(--text);box-shadow:none;min-height:0;}' +
    '.v13-ven .heat{width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.2rem;flex-shrink:0;}' +
    '.v13-ven .mid{flex:1;min-width:0;}.v13-ven b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.v13-ven small{color:var(--muted);font-size:.78rem;}' +
    '.v13-chipb{display:inline-block;font-size:.7rem;font-weight:800;border-radius:99px;padding:2px 7px;margin:3px 4px 0 0;}' +
    '.v13-chipb.pw{background:rgba(255,182,18,.2);color:#ffd36b;}.v13-chipb.live{background:rgba(34,197,94,.2);color:#86efac;}.v13-chipb.g{background:rgba(124,58,237,.22);color:#c4b5fd;}' +
    '.v13-clips{display:flex;gap:8px;overflow-x:auto;padding:4px 14px 8px;scrollbar-width:none;}.v13-clips::-webkit-scrollbar{display:none;}' +
    '.v13-clips button{flex:0 0 96px;height:150px;border-radius:12px;overflow:hidden;position:relative;padding:0;border:0;background:#18181d;box-shadow:none;}' +
    '.v13-clips img{width:100%;height:100%;object-fit:cover;display:block;}.v13-clips small{position:absolute;left:5px;right:5px;bottom:5px;color:#fff;font-size:.68rem;font-weight:800;text-shadow:0 1px 3px #000;text-align:left;line-height:1.2;}' +
    '.v13-ci{display:flex;align-items:center;gap:10px;margin:8px 14px;padding:12px;border-radius:16px;background:linear-gradient(135deg,rgba(124,58,237,.25),rgba(222,56,49,.22));border:1px solid rgba(124,58,237,.4);}' +
    '.v13-ci b{flex:1;}.v13-ci button{width:auto;padding:8px 14px;}' +
    '.v13-room{display:flex;flex-direction:column;gap:6px;max-height:44vh;overflow-y:auto;padding:4px 0;}' +
    '.v13-msg{font-size:.9rem;line-height:1.35;}.v13-msg b{margin-right:4px;}.v13-msg small{color:var(--muted);font-size:.7rem;margin-left:4px;}.v13-msg button{background:none;border:0;box-shadow:none;color:var(--muted);padding:0 4px;min-height:0;width:auto;font-size:.7rem;}' +
    '.v13-rad{margin:8px 14px;padding:16px;border-radius:20px;background:linear-gradient(160deg,#2a1446,#5a1414);text-align:center;}' +
    '.v13-rad .art{width:150px;height:150px;border-radius:18px;margin:6px auto 12px;background:linear-gradient(135deg,#ffb612,#de3831,#7c3aed);display:flex;align-items:center;justify-content:center;font-size:3.4rem;box-shadow:0 10px 30px rgba(0,0,0,.4);}' +
    '.v13-rad.playing .art{animation:v13spin 9s linear infinite;border-radius:50%;}@keyframes v13spin{to{transform:rotate(360deg)}}' +
    '.v13-rad b{display:block;font-size:1.1rem;}.v13-rad small{color:#ddd;}.v13-rad .ctl{display:flex;justify-content:center;gap:16px;margin-top:12px;}' +
    '.v13-rad .ctl button{width:58px;height:58px;min-height:58px;border-radius:50%;padding:0;font-size:1.4rem;}' +
    '.v13-prog{height:4px;border-radius:2px;background:rgba(255,255,255,.2);margin-top:12px;overflow:hidden;}.v13-prog i{display:block;height:100%;width:0;background:#ffb612;}' +
    '.v13-news{display:flex;gap:10px;padding:10px 0;border-bottom:1px solid var(--border);text-align:left;width:100%;background:none;border-left:0;border-right:0;border-top:0;box-shadow:none;color:var(--text);border-radius:0;min-height:0;}' +
    '.v13-news img{width:92px;height:70px;object-fit:cover;border-radius:10px;flex-shrink:0;background:#18181d;}.v13-news b{display:block;font-size:.92rem;line-height:1.3;}.v13-news small{color:var(--muted);font-size:.74rem;display:block;margin-top:3px;}' +
    '.v13-guide{border:1px solid var(--border);border-radius:14px;margin:8px 0;padding:0 12px;}.v13-guide summary{padding:12px 0;font-weight:700;cursor:pointer;}.v13-guide ul{margin:0 0 12px;padding-left:18px;line-height:1.5;font-size:.9rem;}' +
    '.v13-match{display:inline-block;font-size:.72rem;font-weight:800;color:#f0abfc;background:rgba(217,70,239,.16);border-radius:99px;padding:2px 8px;}' +
    '.v13-game{position:fixed;inset:0;z-index:9350;background:#000;max-width:480px;margin:0 auto;display:flex;flex-direction:column;}' +
    '.v13-game .bar{display:flex;align-items:center;gap:8px;padding:calc(6px + var(--safe-t,0px)) 10px 6px;background:#111;color:#fff;}.v13-game .bar b{flex:1;}' +
    '.v13-game .bar button{width:auto;min-height:38px;padding:4px 12px;}.v13-game iframe{flex:1;border:0;width:100%;background:#000;}' +
    '');

  var GENRES = ['Amapiano', 'Private School Piano', 'Sgija', 'Bacardi', '3-Step', 'Gqom', 'Afro Tech', 'Afro House'];
  var genreOn = '';
  function nowSA() { return new Date(Date.now() + 2 * 3600000); }
  function fmtTime(iso) { try { return new Date(iso).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; } }
  function heatColor(n) { return n >= 10 ? 'background:linear-gradient(135deg,#de3831,#ff7a00)' : n >= 4 ? 'background:linear-gradient(135deg,#ff7a00,#ffb612)' : 'background:linear-gradient(135deg,#7c3aed,#4f46e5)'; }
  function heatEmoji(n) { return n >= 10 ? '🔥' : n >= 4 ? '🎶' : '✨'; }
  function roomKeyVenue(key) { return 'v:' + key + ':' + A.nightKey(); }

  /* ---------------- Tonight ---------------- */
  A.renderTonight = async function (pane) {
    var h = nowSA().getUTCHours(), night = h >= 18 || h < 6;
    pane.innerHTML = '<div class="v13-tn"><h2>Tonight ' + (night ? '<span class="v13-chipb live">● LIVE</span>' : '') + '</h2><p class="sub">' + (night ? 'Where the vibe is right now.' : 'Plan the night. Venue rooms open 4 hours before events, and from 6pm.') + '</p>' +
      '<div class="v13-hrow">' + ['', ].concat(GENRES).map(function (g) { return '<button type="button" class="v13-pill' + (genreOn === g ? ' on' : '') + '" data-v13="tn-genre" data-g="' + esc(g) + '">' + (g || '🔥 All') + '</button>'; }).join('') + '</div>' +
      '<div class="v13-qa"><button type="button" data-v13="checkin"><span>📍</span>Check in</button><button type="button" data-v13="vibecheck"><span>🎬</span>Vibe check</button><button type="button" data-v13="go" data-go="lobbies"><span>🤝</span>Link-ups</button><button type="button" data-v13="go" data-go="setlists"><span>🎧</span>Track IDs</button></div>' +
      '<div class="v13-ci"><span style="font-size:1.5rem">🍻</span><b>Pre-drinks? Play Calling It</b><button type="button" data-v13="go" data-go="games">Play</button></div>' +
      '<div class="v13-sec"><h4>Vibe checks</h4><span class="v13-note">5s clips · gone in 12h</span></div><div class="v13-clips" id="v13TnClips"><p class="v13-note" style="padding:0 2px">Loading…</p></div>' +
      '<div class="v13-sec"><h4>Busy right now</h4></div><div id="v13TnVen"><p class="v13-empty">Loading…</p></div>' +
      '<div class="v13-sec"><h4>Events</h4><button type="button" data-v13="go" data-go="pages">Pages & events →</button></div><div id="v13TnEv"><p class="v13-empty">Loading…</p></div>' +
      '<div class="v13-card"><b>🛡️ Get home safe</b><p class="v13-note">Set a Check on me timer before you go out, and tap Made it home when you are back. Your crew gets told.</p><div class="v13-row"><button type="button" class="secondary" data-v13="shield-check">⏱ Check on me</button><button type="button" class="secondary" data-v13="shield-home">🏠 Made it home</button></div></div></div>';
    if (!sb() || !me()) { ['v13TnClips', 'v13TnVen', 'v13TnEv'].forEach(function (id) { $(id).innerHTML = '<p class="v13-empty">Sign in to see what is happening tonight.</p>'; }); return; }
    paintClips($('v13TnClips'));
    var ven = await A.loadCheckinsTonight(), keys = ven.map(function (v) { return v.key; }), pw = {};
    if (keys.length) { var r = await sb().rpc('venue_power', { keys: keys }); (r.data || []).forEach(function (x) { pw[x.venue_key] = x; }); }
    var vb = $('v13TnVen'); if (!vb) return;
    vb.innerHTML = ven.length ? ven.map(function (v) { var p = pw[v.key], backup = p && p.yes > p.no; return '<button type="button" class="v13-ven" data-v13="venue" data-k="' + esc(v.key) + '" data-n="' + esc(v.name) + '"><span class="heat" style="' + heatColor(v.n) + '">' + heatEmoji(v.n) + '</span><span class="mid"><b>' + esc(v.name) + '</b><small>' + v.n + ' checked in' + (v.city ? ' · ' + esc(v.city) : '') + '</small><br>' + (backup ? '<span class="v13-chipb pw">⚡ Generator/Solar</span>' : '') + (night ? '<span class="v13-chipb live">💬 Room open</span>' : '') + '</span><span>›</span></button>'; }).join('')
      : '<p class="v13-empty">No check-ins yet tonight. Be the first: tap 📍 Check in.</p>';
    var from = new Date(Date.now() - 6 * 3600000).toISOString(), to = new Date(Date.now() + 7 * 86400000).toISOString();
    var q = sb().from('events').select('id,title,venue_name,venue_city,starts_at,genres,backup_power,page_id').gte('starts_at', from).lte('starts_at', to).order('starts_at').limit(40);
    if (genreOn) q = q.contains('genres', [genreOn]);
    var ev = await q, eb = $('v13TnEv'); if (!eb) return;
    eb.innerHTML = (ev.data || []).length ? ev.data.map(function (e) { return '<button type="button" class="v13-ven" data-v13="event13" data-id="' + e.id + '"><span class="heat" style="background:linear-gradient(135deg,#0ea5e9,#7c3aed)">🎟</span><span class="mid"><b>' + esc(e.title) + '</b><small>' + esc(fmtTime(e.starts_at)) + (e.venue_name ? ' · ' + esc(e.venue_name) : '') + '</small><br>' + (e.genres || []).slice(0, 3).map(function (g) { return '<span class="v13-chipb g">' + esc(g) + '</span>'; }).join('') + (e.backup_power ? '<span class="v13-chipb pw">⚡ Backup power</span>' : '') + '</span><span>›</span></button>'; }).join('')
      : '<p class="v13-empty">' + (genreOn ? 'No ' + esc(genreOn) + ' events listed yet.' : 'No events listed yet.') + ' Venues and promoters can list events free from Pages.</p>';
  };
  A.on('tn-genre', function (t) { genreOn = t.getAttribute('data-g'); A.renderTonight($('tonight')); });
  A.on('event13', function (t) { A.openEventPage(t.getAttribute('data-id')); });

  /* vibe clips */
  async function paintClips(box, venueKey) {
    if (!box) return;
    var q = sb().from('vibe_clips').select('id,author_id,venue_key,venue_name,media_path,poster_path,created_at').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(30);
    if (venueKey) q = q.eq('venue_key', venueKey);
    var r = await q, rows = r.data || [];
    box.innerHTML = '<button type="button" data-v13="vibecheck" style="background:linear-gradient(135deg,#7c3aed,#de3831);display:flex;align-items:center;justify-content:center;flex-direction:column;color:#fff;font-weight:800;font-size:.8rem;gap:4px"><span style="font-size:1.6rem">＋</span>Add a vibe check</button>' +
      rows.map(function (c) { return '<button type="button" data-v13="clip" data-id="' + c.id + '" data-src="' + esc(pubUrl('vibe-clips', c.media_path)) + '" data-n="' + esc(c.venue_name) + '" data-k="' + esc(c.venue_key) + '" data-a="' + c.author_id + '">' + (c.poster_path ? '<img src="' + esc(pubUrl('vibe-clips', c.poster_path)) + '" alt="" loading="lazy">' : '') + '<small>📍 ' + esc(c.venue_name) + '<br>' + esc(ago(Date.parse(c.created_at))) + '</small></button>'; }).join('');
  }
  A.on('clip', function (t) {
    var mine = t.getAttribute('data-a') === me();
    A.openBottom('🎬 ' + t.getAttribute('data-n'), '<video src="' + esc(t.getAttribute('data-src')) + '" playsinline autoplay loop controls style="width:100%;max-height:60vh;border-radius:12px;background:#000"></video>' +
      '<div class="v13-row"><button type="button" class="secondary" data-v13="venue" data-k="' + esc(t.getAttribute('data-k')) + '" data-n="' + esc(t.getAttribute('data-n')) + '">📍 Open venue</button>' + (mine ? '<button type="button" class="secondary" data-v13="clip-del" data-id="' + t.getAttribute('data-id') + '">🗑 Delete</button>' : '<button type="button" class="secondary" data-v13="clip-report" data-id="' + t.getAttribute('data-id') + '" data-a="' + t.getAttribute('data-a') + '">⚑ Report</button>') + '</div>', '', { auto: true });
  });
  A.on('clip-del', async function (t) { var id = t.getAttribute('data-id'), r = await sb().from('vibe_clips').select('media_path,poster_path').eq('id', id).maybeSingle(); await sb().from('vibe_clips').delete().eq('id', id); if (r.data) try { await sb().storage.from('vibe-clips').remove([r.data.media_path, r.data.poster_path].filter(Boolean)); } catch (e) {} A.closeBottom(); toast('Deleted'); refreshTonight(); });
  A.on('clip-report', async function (t) { A.closeBottom(); var r = await sb().from('content_reports').insert({ reported_user_id: t.getAttribute('data-a'), target_type: 'vibe_clip', target_ref: t.getAttribute('data-id'), reason: 'Inappropriate content' }); toast(r.error ? r.error.message : 'Reported. Our safety team reviews every report within 24 hours.'); });
  function refreshTonight() { if (A.curTab && A.curTab() === 'tonight') A.renderTonight($('tonight')); var p = $('tonight'); if (p && !p.classList.contains('hidden')) A.renderTonight(p); }
  A.uploadVibeClip = async function (blob, poster, venue) {
    if (A.needSignIn()) return;
    if (!venue) { toast('Pick a venue first'); return; }
    if (blob.size > 1.5 * 1024 * 1024) { toast('That clip is too big. Keep it to 5 seconds.'); return; }
    toast('Posting your vibe check…');
    var base = me() + '/' + Date.now().toString(36), ext = /mp4/.test(blob.type) ? '.mp4' : /webm/.test(blob.type) ? '.webm' : '.mov';
    var up = await sb().storage.from('vibe-clips').upload(base + ext, blob, { contentType: blob.type || 'video/mp4', upsert: false });
    if (up.error) { toast('Upload failed: ' + up.error.message); return; }
    var pp = null; if (poster) { var u2 = await sb().storage.from('vibe-clips').upload(base + '.jpg', poster, { contentType: 'image/jpeg' }); if (!u2.error) pp = base + '.jpg'; }
    var r = await sb().from('vibe_clips').insert({ venue_key: venue.key || A.slug(venue.name), venue_name: venue.name, city: venue.city || A.myCity() || null, media_path: base + ext, poster_path: pp });
    if (r.error) { try { await sb().storage.from('vibe-clips').remove([base + ext].concat(pp ? [pp] : [])); } catch (e) {} toast(/limit|cap/i.test(r.error.message) ? 'Daily vibe check limit reached.' : r.error.message); return; }
    toast('Vibe check is live for 12 hours 🎬'); A.haptic(); refreshTonight();
  };

  /* venue picker + check-in */
  A.pickVenue = function (cb, title) {
    var opts = ''; try { opts = A.placeOptions(); } catch (e) {}
    A._pickCb = cb;
    A.openBottom(title || 'Which venue?', '<div class="v13-inp"><input id="v13PvIn" list="v13PvList" maxlength="80" placeholder="Club, bar, shisanyama, event…" autocomplete="off"><button type="button" data-v13="pv-go">Next</button></div><datalist id="v13PvList">' + opts + '</datalist><div id="v13PvNear" style="margin-top:8px"></div>', '', {});
    var inp = $('v13PvIn'); setTimeout(function () { try { inp.focus(); } catch (e) {} }, 200);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); pvGo(); } });
    A.loadCheckinsTonight().then(function (rows) { var b = $('v13PvNear'); if (b && rows.length) b.innerHTML = '<p class="v13-note">Busy tonight</p>' + rows.map(function (v) { return '<button type="button" class="v13-pill" data-v13="pv-pick" data-n="' + esc(v.name) + '">📍 ' + esc(v.name) + '</button>'; }).join(''); });
  };
  function pvGo(name) { var v = (name || ($('v13PvIn') || {}).value || '').trim(); if (!v) return toast('Type a venue name'); var cb = A._pickCb; A._pickCb = null; A.closeBottom(); if (cb) cb(A.findPlace(v)); }
  A.on('pv-go', function () { pvGo(); });
  A.on('pv-pick', function (t) { pvGo(t.getAttribute('data-n')); });
  async function checkInAt(v) {
    if (A.needSignIn()) return;
    var row = { user_id: me(), place_name: v.name, venue_key: v.key || A.slug(v.name), city: v.city || A.myCity() || null, lat: v.lat || null, lon: v.lon || null };
    var r = await sb().from('check_ins').insert(row);
    if (r.error) return toast(r.error.message);
    A.haptic(); toast('Checked in at ' + v.name + ' 📍');
    try { A.invalidateFresh && A.invalidateFresh(); } catch (e) {}
    A.openBottom('You’re at ' + v.name, '<p class="v13-note">Tell people how it is.</p><div class="v13-row"><button type="button" data-v13="vibecheck-at" data-n="' + esc(v.name) + '">🎬 Vibe check</button><button type="button" class="secondary" data-v13="create-post">📷 Post photos</button></div><div class="v13-row"><button type="button" class="secondary" data-v13="venue" data-k="' + esc(row.venue_key) + '" data-n="' + esc(v.name) + '">💬 Venue room</button><button type="button" class="secondary" data-v13="shield-check">⏱ Check on me</button></div>', '', { auto: true });
  }
  A.checkInAt = checkInAt;
  A.on('checkin', function () { A.closeBottom(); if (A.needSignIn()) return; A.pickVenue(checkInAt, 'Check in where?'); });
  A.on('vibecheck-at', function (t) { A.closeBottom(); A.openCamera({ mode: 'vibe', venue: A.findPlace(t.getAttribute('data-n')) }); });

  /* ---------------- venue page: room, power badge, rides, plan, dumps, setlist ---------------- */
  var roomPoll = null;
  A.onSheetClose = (function (prev) { return function () { clearInterval(roomPoll); roomPoll = null; if (prev) prev(); }; })(A.onSheetClose);
  A.on('venue', function (t) { A.closeBottom(); A.openVenue(t.getAttribute('data-k'), t.getAttribute('data-n')); });
  A.openVenue = function (key, name) {
    var place = name ? A.findPlace(name) : { name: key.replace(/-/g, ' '), key: key };
    place.key = key;
    A.openSheet(place.name || 'Venue', async function (body, live) {
      if (!sb() || !me()) { body.innerHTML = '<p class="v13-empty">Sign in to see this venue.</p>'; return; }
      var rk = roomKeyVenue(key);
      var q = await Promise.all([
        sb().rpc('room_is_open', { rk: rk }),
        sb().rpc('venue_power', { keys: [key] }),
        sb().from('check_ins').select('user_id,created_at').eq('venue_key', key).gte('created_at', new Date(Date.now() - 12 * 3600000).toISOString()).limit(200)
      ]);
      if (!live()) return;
      var open = !!q[0].data, pw = (q[1].data || [])[0] || { yes: 0, no: 0 }, here = new Set((q[2].data || []).map(function (x) { return x.user_id; })).size;
      var dest = encodeURIComponent((place.name || '') + (place.city ? ', ' + place.city : ''));
      body.innerHTML = '<div class="v13-row" style="flex-wrap:wrap;gap:4px;margin-top:0">' + '<span class="v13-chipb live">👥 ' + here + ' here tonight</span>' + (pw.yes > pw.no ? '<span class="v13-chipb pw">⚡ Generator/Solar backup (' + pw.yes + ' say yes)</span>' : '') + (open ? '<span class="v13-chipb live">💬 Room open</span>' : '<span class="v13-chipb g">Room opens at 6pm</span>') + '</div>' +
        '<div class="v13-row"><button type="button" data-v13="ci-here">📍 Check in</button><button type="button" class="secondary" data-v13="plan-night">👯 Plan with friends</button></div>' +
        '<div class="v13-row"><button type="button" class="secondary" data-v13="ride" data-p="bolt" data-d="' + dest + '">🟢 Bolt</button><button type="button" class="secondary" data-v13="ride" data-p="uber" data-d="' + dest + '"' + (place.lat ? ' data-lat="' + place.lat + '" data-lon="' + place.lon + '"' : '') + '>⚫ Uber</button><button type="button" class="secondary" data-v13="share-venue">✈️ Share</button></div>' +
        '<div class="v13-card" style="margin:8px 0"><b>⚡ Load shedding backup?</b><p class="v13-note">Does this venue have a generator or solar? Help others plan.</p><div class="v13-row"><button type="button" class="secondary" data-v13="pw-vote" data-v="1">Yes, it has backup</button><button type="button" class="secondary" data-v13="pw-vote" data-v="0">No backup</button></div></div>' +
        '<div class="v13-sec" style="padding:10px 0 4px"><h4>💬 Venue room</h4><span class="v13-note">18+ · resets daily</span></div>' +
        (open ? '<div class="v13-room" id="v13Room"><p class="v13-note">Loading…</p></div><div class="v13-inp" style="margin-top:6px"><input id="v13RoomIn" maxlength="300" placeholder="Say something to the room…" enterkeyhint="send"><button type="button" data-v13="room-send">Send</button></div>'
          : '<p class="v13-note">Rooms open from 6pm (or 4 hours before a listed event) and close at 6am.</p>') +
        '<div class="v13-sec" style="padding:12px 0 4px"><h4>🎬 Vibe checks</h4></div><div class="v13-clips" id="v13VenClips" style="padding:4px 0 8px"></div>' +
        '<div class="v13-sec" style="padding:12px 0 4px"><h4>🎧 Track IDs tonight</h4><button type="button" data-v13="st-add" data-k="' + esc(key) + '" data-n="' + esc(place.name) + '">＋ Add</button></div><div id="v13VenSet"></div>';
      A._venue = { key: key, name: place.name, place: place, rk: rk };
      paintClips($('v13VenClips'), key);
      paintSetlist($('v13VenSet'), { venue_key: key });
      if (open) { loadRoom(rk); clearInterval(roomPoll); roomPoll = setInterval(function () { if (!$('v13Room')) { clearInterval(roomPoll); return; } loadRoom(rk); }, 8000); var ri = $('v13RoomIn'); ri.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendRoom(); } }); }
    });
  };
  async function loadRoom(rk) {
    var r = await sb().from('venue_room_messages').select('id,author_id,author_name,body,created_at').eq('room_key', rk).order('created_at', { ascending: false }).limit(80);
    var box = $('v13Room'); if (!box) return; var atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    var rows = (r.data || []).reverse();
    box.innerHTML = rows.length ? rows.map(function (m) { return '<div class="v13-msg"><b>' + esc(m.author_name || 'Member') + '</b>' + esc(m.body) + '<small>' + esc(ago(Date.parse(m.created_at))) + '</small>' + (m.author_id !== me() ? '<button type="button" data-v13="room-report" data-id="' + m.id + '" data-a="' + m.author_id + '">Report</button><button type="button" data-v13="room-block" data-a="' + m.author_id + '" data-n="' + esc(m.author_name || 'this member') + '">Block</button>' : '') + '</div>'; }).join('') : '<p class="v13-note">Quiet so far. Say hi 👋</p>';
    if (atBottom || !box._v) { box.scrollTop = box.scrollHeight; box._v = 1; }
  }
  async function sendRoom() {
    var i = $('v13RoomIn'), v = i && i.value.trim(); if (!v || !A._venue) return;
    if (!(await A.adultOk())) return;
    var r = await sb().from('venue_room_messages').insert({ room_key: A._venue.rk, body: v.slice(0, 300) });
    if (r.error) return toast(/row-level|policy/i.test(r.error.message) ? 'The room is closed right now.' : r.error.message);
    i.value = ''; loadRoom(A._venue.rk);
  }
  A.on('room-send', sendRoom);
  A.on('room-report', async function (t) { var r = await sb().from('content_reports').insert({ reported_user_id: t.getAttribute('data-a'), target_type: 'venue_room_message', target_ref: t.getAttribute('data-id'), reason: 'Inappropriate content' }); toast(r.error ? r.error.message : 'Reported. Our safety team reviews every report within 24 hours.'); });
  A.on('room-block', async function (t) { if (!confirm('Block ' + t.getAttribute('data-n') + '? You will not see each other.')) return; var r = await sb().from('user_blocks').insert({ blocker_id: me(), blocked_id: t.getAttribute('data-a') }); toast(r.error && r.error.code !== '23505' ? r.error.message : 'Blocked'); if (A._venue) loadRoom(A._venue.rk); });
  A.on('ci-here', function () { if (A._venue) checkInAt(A._venue.place); });
  A.on('pw-vote', async function (t) { if (!A._venue || A.needSignIn()) return; var r = await sb().from('venue_power_reports').upsert({ venue_key: A._venue.key, user_id: me(), has_backup: t.getAttribute('data-v') === '1' }, { onConflict: 'venue_key,user_id' }); toast(r.error ? r.error.message : 'Thanks, noted ⚡'); });
  A.on('share-venue', function () { if (!A._venue) return; A.share({ kind: 'venue', id: A._venue.key, text: A._venue.name + ' on Afro Vibe tonight' }); });
  function rideUrls(p, dest, lat, lon) {
    if (p === 'uber') return { app: 'uber://?action=setPickup&pickup=my_location' + (lat ? '&dropoff[latitude]=' + lat + '&dropoff[longitude]=' + lon : '') + '&dropoff[formatted_address]=' + dest, web: 'https://m.uber.com/ul/?action=setPickup&pickup=my_location' + (lat ? '&dropoff[latitude]=' + lat + '&dropoff[longitude]=' + lon : '') + '&dropoff[formatted_address]=' + dest };
    return { app: 'bolt://ride?destination=' + dest, web: 'https://bolt.eu/en/rides/' };
  }
  function openRide(p, dest, lat, lon) {
    var u = rideUrls(p, dest, lat, lon);
    if (A.isNative()) { try { W.location.href = u.app; } catch (e) {} setTimeout(function () { if (D.visibilityState === 'visible') A.openUrl(u.web); }, 1200); }
    else A.openUrl(u.web);
  }
  A.on('ride', function (t) { openRide(t.getAttribute('data-p'), t.getAttribute('data-d'), t.getAttribute('data-lat'), t.getAttribute('data-lon')); });
  A.on('plan-night', function () {
    if (!A._venue) return; var v = A._venue, dest = encodeURIComponent(v.name + (v.place.city ? ', ' + v.place.city : ''));
    var txt = '👯 Plan: ' + v.name + ' tonight. Who’s in?\nUber: ' + rideUrls('uber', dest).web + '\nBolt: open the Bolt app and search “' + v.name + '”\n' + A.linkFor('venue', v.key);
    A.openBottom('Plan with friends', '<p class="v13-note">Send this to a group chat or your crew. Everyone gets the venue, the room and ride links.</p><textarea id="v13PlanTx" rows="5" style="width:100%">' + esc(txt) + '</textarea><div class="v13-row"><button type="button" data-v13="plan-send">📤 Share</button><button type="button" class="secondary" data-v13="plan-crew">👥 Send to my crew</button></div>', '', { auto: true });
  });
  A.on('plan-send', function () { var t = $('v13PlanTx').value; A.closeBottom(); A.share({ url: A.linkFor('venue', A._venue.key), text: t.replace(/https:\/\/afrovibe\.co\/app\/#venue=\S+/, '').trim() }); });
  A.on('plan-crew', async function () { var t = $('v13PlanTx').value, crew = await myCrew(true); if (!crew.length) return toast('Add people to your trusted crew first (sidebar → Saved & Close Friends → Crew).'); A.closeBottom(); var n = 0; for (var i = 0; i < crew.length; i++) { try { await avCloud.sendText(crew[i], t); n++; } catch (e) {} } toast(n ? 'Sent to ' + n + ' crew member' + (n === 1 ? '' : 's') : 'Could not send'); });
  A.on('ev-here', async function () {
    var v = A._venue; if (!v || !v.eventId || A.needSignIn()) return;
    var r = await sb().from('check_ins').insert({ user_id: me(), event_id: v.eventId, place_name: v.name, venue_key: v.key, city: v.place.city || null, lat: v.place.lat || null, lon: v.place.lon || null });
    if (r.error) return toast(r.error.message); A.haptic(); toast('Checked in 📍 You can add to the aftermath dump.');
  });
  A.on('dump-add', function () {
    var v = A._venue; if (!v || !v.eventId || A.needSignIn()) return;
    toast('Dumps unlock for everyone at noon the next day. Only people who checked in can add.');
    A.pickFiles(true, function (files) { A.startPost(files, { place: v.place, kind: 'dump', eventId: v.eventId, caption: 'Aftermath 📸' }); });
  });

  /* ---------------- crowd setlists / track IDs ---------------- */
  async function paintSetlist(box, f) {
    if (!box) return;
    var q = sb().from('setlist_tracks').select('id,author_id,venue_name,dj_name,title,artist,heard_at').order('heard_at', { ascending: false }).limit(60);
    if (f.venue_key) q = q.eq('venue_key', f.venue_key).gte('heard_at', new Date(Date.now() - 14 * 3600000).toISOString());
    if (f.event_id) q = q.eq('event_id', f.event_id);
    var r = await q, rows = r.data || [], ids = rows.map(function (x) { return x.id; }), cc = {}, mine = {};
    if (ids.length) { var c = await sb().from('setlist_confirms').select('track_id,user_id').in('track_id', ids); (c.data || []).forEach(function (x) { cc[x.track_id] = (cc[x.track_id] || 0) + 1; if (x.user_id === me()) mine[x.track_id] = 1; }); }
    box.innerHTML = rows.length ? rows.map(function (x) { return '<div class="v13-li"><span style="font-size:1.3rem">🎵</span><span class="v13-main"><b>' + esc(x.title) + (x.artist ? ' — ' + esc(x.artist) : '') + '</b><small>' + (x.dj_name ? 'DJ ' + esc(x.dj_name) + ' · ' : '') + (f.venue_key ? '' : esc(x.venue_name || '') + ' · ') + esc(ago(Date.parse(x.heard_at))) + '</small></span><button type="button" class="v13-btn ' + (mine[x.id] ? '' : 'secondary') + '" data-v13="st-ok" data-id="' + x.id + '" data-on="' + (mine[x.id] ? 1 : 0) + '">' + (mine[x.id] ? '✓' : '👂') + ' ' + (cc[x.id] || 0) + '</button><button type="button" class="v13-btn secondary" data-v13="st-find" data-q="' + esc(x.title + ' ' + (x.artist || '')) + '" aria-label="Find">🔎</button></div>'; }).join('')
      : '<p class="v13-note">No track IDs yet. Heard a banger? Add it so others can find it.</p>';
  }
  A.openSetlists = function () {
    A.openSheet('Crowd setlists', async function (body) {
      body.innerHTML = '<p class="v13-note">Track IDs from the dancefloor. Tap 👂 if you heard it too. Use 🔎 to find it on Spotify.</p><div class="v13-row"><button type="button" data-v13="st-add">＋ Add a track ID</button></div><div id="v13SetAll"></div>';
      if (!sb() || !me()) { $('v13SetAll').innerHTML = '<p class="v13-empty">Sign in to see track IDs.</p>'; return; }
      paintSetlist($('v13SetAll'), {});
    });
  };
  A.on('st-add', function (t) {
    if (A.needSignIn()) return; var k = t.getAttribute('data-k') || '', n = t.getAttribute('data-n') || '';
    A.openBottom('Add a track ID', '<div class="v13-field"><label>Track title</label><input id="v13StT" maxlength="120" placeholder="e.g. Room 130"></div><div class="v13-field"><label>Artist (if you know)</label><input id="v13StA" maxlength="80"></div><div class="v13-field"><label>DJ playing</label><input id="v13StD" maxlength="60"></div>' +
      '<div class="v13-field"><label>Venue</label><input id="v13StV" maxlength="80" value="' + esc(n) + '" list="v13PvList2"><datalist id="v13PvList2">' + (A.placeOptions ? A.placeOptions() : '') + '</datalist></div><input type="hidden" id="v13StK" value="' + esc(k) + '">', '<button type="button" style="width:100%" data-v13="st-save">Add track</button>', {});
  });
  A.on('st-save', async function () {
    var title = $('v13StT').value.trim(); if (!title) return toast('Add the track title');
    var vn = $('v13StV').value.trim(), vk = $('v13StK').value || (vn ? A.slug(vn) : null);
    var r = await sb().from('setlist_tracks').insert({ title: title.slice(0, 120), artist: $('v13StA').value.trim() || null, dj_name: $('v13StD').value.trim() || null, venue_name: vn || null, venue_key: vk });
    if (r.error) return toast(/limit|cap/i.test(r.error.message) ? 'Daily limit reached.' : r.error.message);
    A.closeBottom(); toast('Track added 🎵'); var b = $('v13VenSet'); if (b && A._venue) paintSetlist(b, { venue_key: A._venue.key }); var b2 = $('v13SetAll'); if (b2) paintSetlist(b2, {});
  });
  A.on('st-ok', async function (t) { var id = t.getAttribute('data-id'), on = t.getAttribute('data-on') === '1'; var r = on ? await sb().from('setlist_confirms').delete().eq('track_id', id).eq('user_id', me()) : await sb().from('setlist_confirms').insert({ track_id: id }); if (r.error && r.error.code !== '23505') return toast(r.error.message); var n = parseInt(t.textContent.replace(/\D/g, '') || '0', 10) + (on ? -1 : 1); t.setAttribute('data-on', on ? 0 : 1); t.textContent = (on ? '👂 ' : '✓ ') + Math.max(0, n); t.classList.toggle('secondary', on); });
  A.on('st-find', function (t) { A.openUrl('https://open.spotify.com/search/' + encodeURIComponent(t.getAttribute('data-q'))); });

  /* ---------------- link-up lobbies (18+, free, host decides) ---------------- */
  A.openLobbies = async function () {
    if (!(await A.adultOk())) return;
    A.openSheet('Link-up lobbies', async function (body, live) {
      var r = await sb().from('lobbies').select('id,host_id,title,venue_name,city,starts_at,max_size,note,status').gte('starts_at', new Date(Date.now() - 6 * 3600000).toISOString()).order('starts_at').limit(50);
      var rows = r.data || [], ids = rows.map(function (x) { return x.id; }), mem = {}, mine = {};
      if (ids.length) { var m = await sb().from('lobby_members').select('lobby_id,user_id,status').in('lobby_id', ids); (m.data || []).forEach(function (x) { if (x.status === 'accepted') mem[x.lobby_id] = (mem[x.lobby_id] || 0) + 1; if (x.user_id === me()) mine[x.lobby_id] = x.status; }); }
      var pm = await A.profilesByIds(rows.map(function (x) { return x.host_id; }));
      if (!live()) return;
      body.innerHTML = '<p class="v13-note">Free group link-ups for a night out. Adults only. The host accepts or declines every request. Meet in public, tell your crew where you are, and report anyone who makes you uncomfortable.</p><div class="v13-row"><button type="button" data-v13="lb-new">＋ Start a lobby</button></div>' +
        (rows.length ? rows.map(function (l) { var host = pm[l.host_id] || { display_name: 'Member' }, n = (mem[l.id] || 0) + 1, st = mine[l.id];
          return '<div class="v13-card" style="margin:8px 0"><div class="v13-li" style="border:0;padding:0">' + avatar(host, 38) + '<span class="v13-main"><b>' + esc(l.title) + '</b><small>' + esc(fmtTime(l.starts_at)) + (l.venue_name ? ' · 📍 ' + esc(l.venue_name) : '') + ' · ' + n + '/' + l.max_size + '</small></span></div>' + (l.note ? '<p style="margin:6px 0;font-size:.9rem">' + esc(l.note) + '</p>' : '') +
            '<div class="v13-row">' + (l.host_id === me() ? '<button type="button" data-v13="lb-manage" data-id="' + l.id + '">Manage requests</button>' : st === 'accepted' ? '<button type="button" class="secondary" disabled>✓ You’re in</button><button type="button" class="secondary" data-v13="lb-leave" data-id="' + l.id + '">Leave</button>' : st === 'pending' ? '<button type="button" class="secondary" data-v13="lb-leave" data-id="' + l.id + '">Requested · cancel</button>' : l.status !== 'open' || n >= l.max_size ? '<button type="button" class="secondary" disabled>Full</button>' : '<button type="button" data-v13="lb-join" data-id="' + l.id + '">Ask to join</button>') +
            (l.host_id !== me() ? '<button type="button" class="secondary" style="flex:0 0 48px" data-v13="lb-report" data-id="' + l.id + '" data-a="' + l.host_id + '" aria-label="Report">⚑</button>' : '') + '</div></div>'; }).join('') : '<p class="v13-empty">No lobbies yet. Start one for tonight.</p>');
    });
  };
  A.on('lb-new', function () {
    var d = new Date(Date.now() + 3 * 3600000); d.setMinutes(0, 0, 0); var local = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    A.openBottom('Start a lobby', '<div class="v13-field"><label>Title</label><input id="v13LbT" maxlength="80" placeholder="Amapiano Friday at Konka"></div><div class="v13-field"><label>Venue</label><input id="v13LbV" maxlength="80" list="v13PvList3"><datalist id="v13PvList3">' + (A.placeOptions ? A.placeOptions() : '') + '</datalist></div>' +
      '<div class="v13-field"><label>When</label><input id="v13LbW" type="datetime-local" value="' + local + '"></div><div class="v13-field"><label>Group size (incl. you)</label><select id="v13LbN">' + [3, 4, 5, 6, 8, 10, 12].map(function (n) { return '<option' + (n === 6 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div><div class="v13-field"><label>Note</label><textarea id="v13LbNote" rows="2" maxlength="300" placeholder="Meeting at the entrance at 9pm. Splitting an Uber."></textarea></div>',
      '<button type="button" style="width:100%" data-v13="lb-save">Create lobby</button>', { });
  });
  A.on('lb-save', async function () {
    var t = $('v13LbT').value.trim(); if (!t) return toast('Add a title'); var w = $('v13LbW').value; if (!w) return toast('Pick a time');
    var v = $('v13LbV').value.trim();
    var r = await sb().from('lobbies').insert({ title: t, venue_name: v || null, city: A.myCity() || null, starts_at: new Date(w).toISOString(), max_size: +$('v13LbN').value, note: $('v13LbNote').value.trim() || null });
    if (r.error) return toast(/limit|cap/i.test(r.error.message) ? 'You have reached today’s lobby limit.' : /row-level|policy/i.test(r.error.message) ? 'Lobbies are 18+. Add your date of birth in settings.' : r.error.message);
    A.closeBottom(); toast('Lobby created 🤝'); A.sheetRefresh();
  });
  A.on('lb-join', async function (t) { var r = await sb().from('lobby_members').insert({ lobby_id: t.getAttribute('data-id') }); toast(r.error ? (/row-level|policy/i.test(r.error.message) ? 'You can’t join this lobby.' : r.error.message) : 'Request sent. The host will accept or decline.'); A.sheetRefresh(); });
  A.on('lb-leave', async function (t) { await sb().from('lobby_members').delete().eq('lobby_id', t.getAttribute('data-id')).eq('user_id', me()); A.sheetRefresh(); });
  A.on('lb-report', async function (t) {
    A.openBottom('Report or block', '<button type="button" class="secondary" style="width:100%;margin:5px 0" data-v13="lb-rep2" data-id="' + t.getAttribute('data-id') + '" data-a="' + t.getAttribute('data-a') + '">⚑ Report this lobby</button><button type="button" class="secondary" style="width:100%;margin:5px 0;color:#f87171" data-v13="lb-block" data-a="' + t.getAttribute('data-a') + '">⛔ Block the host</button>', '', { auto: true });
  });
  A.on('lb-rep2', async function (t) { A.closeBottom(); var r = await sb().from('content_reports').insert({ reported_user_id: t.getAttribute('data-a'), target_type: 'lobby', target_ref: t.getAttribute('data-id'), reason: 'Unsafe or inappropriate lobby' }); toast(r.error ? r.error.message : 'Reported. Our safety team reviews every report within 24 hours.'); });
  A.on('lb-block', async function (t) { A.closeBottom(); var r = await sb().from('user_blocks').insert({ blocker_id: me(), blocked_id: t.getAttribute('data-a') }); toast(r.error && r.error.code !== '23505' ? r.error.message : 'Blocked'); A.sheetRefresh(); });
  A.on('lb-manage', function (t) {
    var id = t.getAttribute('data-id');
    A.openSheet('Lobby requests', async function (body) {
      var m = await sb().from('lobby_members').select('user_id,status,created_at').eq('lobby_id', id).order('created_at'), rows = m.data || [];
      var pm = await A.profilesByIds(rows.map(function (x) { return x.user_id; })), my = await myInterests();
      body.innerHTML = (rows.length ? rows.map(function (x) { var p = pm[x.user_id] || { display_name: 'Member' }, vm = vibeMatch(my, p.interests);
        return '<div class="v13-li">' + avatar(p, 40) + '<span class="v13-main"><b>' + esc(p.display_name) + '</b><small>' + (p.city ? esc(p.city) + ' · ' : '') + (vm != null ? '<span class="v13-match">Vibe Match ' + vm + '%</span>' : '') + '</small></span>' +
          (x.status === 'pending' ? '<button type="button" class="v13-btn" data-v13="lb-dec" data-l="' + id + '" data-u="' + x.user_id + '" data-s="accepted">Accept</button><button type="button" class="v13-btn secondary" data-v13="lb-dec" data-l="' + id + '" data-u="' + x.user_id + '" data-s="declined">Decline</button>' : '<span class="v13-note">' + esc(x.status) + '</span>') + '</div>'; }).join('') : '<p class="v13-empty">No requests yet.</p>') +
        '<p class="v13-note">Vibe Match compares interests and is only shown to you.</p><div class="v13-row"><button type="button" class="secondary" data-v13="lb-chat" data-id="' + id + '">💬 Group chat with accepted</button><button type="button" class="secondary" data-v13="lb-close" data-id="' + id + '">Close lobby</button></div>';
    });
  });
  A.on('lb-dec', async function (t) { var r = await sb().from('lobby_members').update({ status: t.getAttribute('data-s') }).eq('lobby_id', t.getAttribute('data-l')).eq('user_id', t.getAttribute('data-u')); if (r.error) toast(r.error.message); A.sheetRefresh(); });
  A.on('lb-close', async function (t) { await sb().from('lobbies').update({ status: 'closed' }).eq('id', t.getAttribute('data-id')); toast('Lobby closed'); A.sheetBack(); });
  A.on('lb-chat', async function (t) {
    var id = t.getAttribute('data-id'), l = await sb().from('lobbies').select('title').eq('id', id).maybeSingle(), m = await sb().from('lobby_members').select('user_id').eq('lobby_id', id).eq('status', 'accepted');
    var ids = (m.data || []).map(function (x) { return x.user_id; }); if (!ids.length) return toast('Accept someone first');
    var r = await sb().rpc('create_group_chat', { group_title: ((l.data && l.data.title) || 'Link-up').slice(0, 60), member_ids: ids });
    if (r.error) return toast(r.error.message);
    toast('Group chat created. Find it in Messages.'); A.sheetClose(); try { showTab('messages'); } catch (e) {}
  });

  /* ---------------- Vibe Match (private) ---------------- */
  var myInt = null;
  async function myInterests() { if (myInt) return myInt; try { var r = await sb().from('profiles').select('interests').eq('id', me()).maybeSingle(); myInt = (r.data && r.data.interests) || []; } catch (e) { myInt = []; } return myInt; }
  function vibeMatch(a, b) {
    a = (a || []).map(function (x) { return String(x).toLowerCase(); }); b = (b || []).map(function (x) { return String(x).toLowerCase(); });
    if (!a.length || !b.length) return null;
    var sa = new Set(a), shared = b.filter(function (x) { return sa.has(x); }).length, uni = new Set(a.concat(b)).size;
    return Math.round(40 + 60 * Math.sqrt(shared / Math.max(uni, 1)));
  }
  A.vibeMatch = vibeMatch; A.myInterests = myInterests;

  /* ---------------- trusted crew ---------------- */
  async function myCrew(acceptedOnly) {
    if (!sb() || !me()) return [];
    var r = await sb().from('crew_links').select('owner_id,member_id,status').or('owner_id.eq.' + me() + ',member_id.eq.' + me());
    var out = new Set(); (r.data || []).forEach(function (x) { if (acceptedOnly && x.status !== 'accepted') return; out.add(x.owner_id === me() ? x.member_id : x.owner_id); });
    return Array.from(out);
  }
  A.myCrew = myCrew;
  A.openCrew = function () {
    if (A.needSignIn()) return;
    A.openSheet('Trusted crew', async function (body, live) {
      var r = await sb().from('crew_links').select('owner_id,member_id,status,created_at').or('owner_id.eq.' + me() + ',member_id.eq.' + me());
      var rows = r.data || [], other = function (x) { return x.owner_id === me() ? x.member_id : x.owner_id; };
      var f = await sb().from('follows').select('followee_id').eq('follower_id', me()).eq('status', 'accepted').limit(200);
      var fids = (f.data || []).map(function (x) { return x.followee_id; }), pm = await A.profilesByIds(rows.map(other).concat(fids)), my = await myInterests();
      if (!live()) return;
      var inCrew = new Set(rows.map(other));
      function line(id, right) { var p = pm[id] || { display_name: 'Member' }, vm = vibeMatch(my, p.interests); return '<div class="v13-li">' + avatar(p, 40) + '<span class="v13-main"><b>' + esc(p.display_name) + '</b><small>' + (p.handle ? '@' + esc(p.handle) + ' ' : '') + (vm != null ? '<span class="v13-match">Vibe Match ' + vm + '%</span>' : '') + '</small></span>' + right + '</div>'; }
      var incoming = rows.filter(function (x) { return x.member_id === me() && x.status === 'pending'; }), acc = rows.filter(function (x) { return x.status === 'accepted'; }), out = rows.filter(function (x) { return x.owner_id === me() && x.status === 'pending'; });
      body.innerHTML = '<p class="v13-note">Your trusted crew (up to 12) get your Made it home pings and Check on me alerts. Both people must agree. Crew members earn a Trusted crew badge. Vibe Match is only visible to you.</p>' +
        (incoming.length ? '<h4>Invites</h4>' + incoming.map(function (x) { return line(x.owner_id, '<button type="button" class="v13-btn" data-v13="crew-acc" data-o="' + x.owner_id + '">Accept</button><button type="button" class="v13-btn secondary" data-v13="crew-rm" data-o="' + x.owner_id + '" data-m="' + me() + '">✕</button>'); }).join('') : '') +
        '<h4>My crew (' + acc.length + ')</h4>' + (acc.length ? acc.map(function (x) { return line(other(x), '<button type="button" class="v13-btn secondary" data-v13="crew-rm" data-o="' + x.owner_id + '" data-m="' + x.member_id + '">Remove</button>'); }).join('') : '<p class="v13-note">Nobody yet.</p>') +
        (out.length ? '<h4>Waiting</h4>' + out.map(function (x) { return line(x.member_id, '<button type="button" class="v13-btn secondary" data-v13="crew-rm" data-o="' + me() + '" data-m="' + x.member_id + '">Cancel</button>'); }).join('') : '') +
        '<h4>Add from people you follow</h4>' + (fids.filter(function (id) { return !inCrew.has(id); }).map(function (id) { return line(id, '<button type="button" class="v13-btn" data-v13="crew-invite" data-id="' + id + '">Invite</button>'); }).join('') || '<p class="v13-note">Follow friends first, then invite them here.</p>');
    });
  };
  A.on('crew-invite', async function (t) { if (A.needSignIn()) return; var r = await sb().from('crew_links').insert({ member_id: t.getAttribute('data-id') }); toast(r.error ? (r.error.code === '23505' ? 'Already invited' : /limit|cap/i.test(r.error.message) ? 'Your crew is full (12).' : r.error.message) : 'Crew invite sent 👥'); if (A.sheetOpen()) A.sheetRefresh(); });
  A.on('crew-acc', async function (t) { var r = await sb().from('crew_links').update({ status: 'accepted' }).eq('owner_id', t.getAttribute('data-o')).eq('member_id', me()); toast(r.error ? r.error.message : 'You’re in each other’s crew 👥'); A.sheetRefresh(); });
  A.on('crew-rm', async function (t) { await sb().from('crew_links').delete().eq('owner_id', t.getAttribute('data-o')).eq('member_id', t.getAttribute('data-m')); A.sheetRefresh(); });

  /* ---------------- safety: Check on me, Made it home, Safety Center ---------------- */
  A.openCheckOnMe = async function () {
    if (A.needSignIn()) return;
    var crew = await myCrew(true), act = await sb().from('safety_checks').select('id,due_at,note').eq('user_id', me()).eq('status', 'active').order('due_at').limit(1);
    if (act.data && act.data[0]) {
      var c = act.data[0];
      return A.openBottom('Check on me is on', '<p>Your crew will be alerted if you don’t check in by <b>' + esc(new Date(c.due_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) + '</b>.</p>' + (c.note ? '<p class="v13-note">' + esc(c.note) + '</p>' : ''), '<div class="v13-row"><button type="button" data-v13="com-safe" data-id="' + c.id + '">✅ I’m safe</button><button type="button" class="secondary" data-v13="com-extend" data-id="' + c.id + '">+1 hour</button></div>', { auto: true });
    }
    if (!crew.length) return A.openBottom('Check on me', '<p>Add at least one person to your trusted crew first. They get told if you don’t check in on time.</p>', '<button type="button" style="width:100%" data-v13="go" data-go="crew">👥 Set up my crew</button>', { auto: true });
    var pm = await A.profilesByIds(crew);
    A.openBottom('Check on me', '<p class="v13-note">If you don’t tap “I’m safe” in time, your crew gets an alert to check on you.</p><div class="v13-field"><label>Remind my crew in</label><div>' + [[60, '1 hour'], [120, '2 hours'], [180, '3 hours'], [300, '5 hours']].map(function (o, i) { return '<button type="button" class="v13-pill' + (i === 1 ? ' on' : '') + '" data-v13="com-dur" data-m="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="v13-field"><label>Who</label>' + crew.map(function (id) { return '<label style="display:flex;gap:8px;align-items:center;padding:4px 0;color:var(--text)"><input type="checkbox" class="v13ComB" value="' + id + '" checked style="width:auto;margin:0"> ' + esc((pm[id] || {}).display_name || 'Member') + '</label>'; }).join('') + '</div>' +
      '<div class="v13-field"><label>Where are you going? (optional)</label><input id="v13ComNote" maxlength="200" placeholder="Taboo, Sandton with Thandi"></div>', '<button type="button" style="width:100%" data-v13="com-start">Start Check on me</button>', {});
    A._comMin = 120;
  };
  A.on('com-dur', function (t) { A._comMin = +t.getAttribute('data-m'); D.querySelectorAll('[data-v13="com-dur"]').forEach(function (b) { b.classList.toggle('on', b === t); }); });
  A.on('com-start', async function () {
    var ids = Array.from(D.querySelectorAll('.v13ComB:checked')).map(function (x) { return x.value; }); if (!ids.length) return toast('Pick at least one person');
    var r = await sb().from('safety_checks').insert({ buddy_ids: ids, due_at: new Date(Date.now() + (A._comMin || 120) * 60000).toISOString(), note: ($('v13ComNote').value || '').trim() || null });
    if (r.error) return toast(r.error.message);
    A.closeBottom(); toast('Check on me is on ⏱ Tap 🛡️ → I’m safe when you’re good.');
    try { var n = A.plugin('LocalNotifications'); if (n) n.schedule({ notifications: [{ id: 1301, title: 'Afro Vibe', body: 'Are you safe? Tap to check in before your crew is alerted.', schedule: { at: new Date(Date.now() + ((A._comMin || 120) - 10) * 60000) } }] }); } catch (e) {}
  });
  A.on('com-safe', async function (t) { await sb().from('safety_checks').update({ status: 'safe' }).eq('id', t.getAttribute('data-id')); A.closeBottom(); toast('Glad you’re safe ✅'); try { var n = A.plugin('LocalNotifications'); if (n) n.cancel({ notifications: [{ id: 1301 }] }); } catch (e) {} });
  A.on('com-extend', async function (t) { var r = await sb().from('safety_checks').select('due_at').eq('id', t.getAttribute('data-id')).maybeSingle(); if (!r.data) return; await sb().from('safety_checks').update({ due_at: new Date(Date.parse(r.data.due_at) + 3600000).toISOString() }).eq('id', t.getAttribute('data-id')); A.closeBottom(); toast('Extended by 1 hour'); });
  A.madeItHome = async function () {
    if (A.needSignIn()) return;
    var crew = await myCrew(true);
    try { await sb().from('safety_checks').update({ status: 'safe' }).eq('user_id', me()).eq('status', 'active'); } catch (e) {}
    if (!crew.length) return A.openBottom('Made it home 🏠', '<p>Nice one. Add your trusted crew so they get this ping automatically next time.</p>', '<button type="button" style="width:100%" data-v13="go" data-go="crew">👥 Set up my crew</button>', { auto: true });
    var n = 0; for (var i = 0; i < crew.length; i++) { try { await avCloud.sendText(crew[i], '🏠 Made it home safe. Thanks for looking out!'); n++; } catch (e) {} }
    A.haptic(); toast(n ? 'Your crew knows you’re home safe 🏠' : 'Could not send. Check your connection.');
  };
  A.openSafety = function () {
    A.openSheet('Safety Center', async function (body) {
      body.innerHTML = '<div class="v13-row"><button type="button" style="background:linear-gradient(135deg,#de3831,#b91c1c)" data-v13="shield-sos">🆘 SOS</button></div><div class="v13-row"><button type="button" class="secondary" data-v13="shield-check">⏱ Check on me</button><button type="button" class="secondary" data-v13="shield-home">🏠 Made it home</button></div><div class="v13-row"><button type="button" class="secondary" data-v13="go" data-go="crew">👥 Trusted crew</button><button type="button" class="secondary" data-v13="privacy12">🔒 Privacy & blocks</button></div>' +
        '<h4>Emergency numbers</h4><div class="v13-card" style="margin:6px 0"><b>South Africa</b><p class="v13-note">Police 10111 · Ambulance 10177 · From a cellphone 112 · GBV Command Centre 0800 428 428</p><b>United Kingdom</b><p class="v13-note">Emergency 999 or 112 · Non-emergency police 101</p><b>Nigeria</b><p class="v13-note">112</p><b>Ghana</b><p class="v13-note">112 · Police 191</p><b>Kenya</b><p class="v13-note">999 or 112</p></div>' +
        '<h4>Night-out tips</h4><details class="v13-guide"><summary>Before you go</summary><ul><li>Set Check on me and tell your crew where you are going.</li><li>Charge your phone and keep a little cash for a ride.</li><li>Check the venue’s ⚡ backup badge during load shedding.</li></ul></details><details class="v13-guide"><summary>Meeting people from the app</summary><ul><li>Meet in busy public places and arrange your own ride.</li><li>Never share your home address or bank details.</li><li>Report and block anyone who makes you uncomfortable. We review every report within 24 hours.</li></ul></details><details class="v13-guide"><summary>Getting home</summary><ul><li>Use Bolt or Uber from the venue page and check the plate before you get in.</li><li>Tap Made it home so your crew can relax.</li></ul></details>';
    });
  };
  A.boots.push(function () { setTimeout(function () { if (sb() && me()) sb().rpc('safety_sweep').then(function () {}, function () {}); }, 6000); });

  /* ---------------- Vibe Radio ---------------- */
  var R = { audio: null, list: [], i: 0, slot: null, raf: 0 };
  var SLOTS = [
    { from: 6, to: 12, name: 'Morning soul', genres: ['gospel', 'jazz'], label: 'Gospel · Jazz · Soul' },
    { from: 12, to: 18, name: 'Afternoon groove', genres: ['afrobeats', 'rnb'], label: 'Afrobeats · R&B' },
    { from: 18, to: 23, name: 'Amapiano prime time', genres: ['amapiano'], label: 'Amapiano · Private School · Sgija' },
    { from: 23, to: 30, name: 'Late-night afro house', genres: ['afrohouse', 'gqom', 'amapiano'], label: 'Afro house · Gqom · Afro tech' }
  ];
  var RGENRES = [['amapiano', 'Amapiano (incl. Private School, Sgija, Bacardi)'], ['afrohouse', 'Afro house / Afro tech / 3-Step'], ['gqom', 'Gqom'], ['afrobeats', 'Afrobeats / Afro pop'], ['rnb', 'R&B / Soul'], ['gospel', 'Gospel'], ['jazz', 'Jazz'], ['other', 'Other']];
  function gLabel(g) { var r = RGENRES.filter(function (x) { return x[0] === g; })[0]; return r ? r[1].split(' (')[0].split(' /')[0] : g; }
  function curSlot() { var h = nowSA().getUTCHours(); if (h < 6) h += 24; return SLOTS.filter(function (s) { return h >= s.from && h < s.to; })[0] || SLOTS[2]; }
  async function loadRadio() {
    if (!sb()) return [];
    var r = await sb().from('radio_tracks').select('id,title,artist,genre,path,duration_s,listen_url,is_house,status').eq('status', 'approved').limit(300);
    var rows = r.data || [], slot = curSlot();
    var inSlot = rows.filter(function (x) { return slot.genres.indexOf(String(x.genre).toLowerCase()) >= 0; });
    var list = (inSlot.length >= 3 ? inSlot : rows).slice();
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; }
    R.slot = slot; return list;
  }
  function trackUrl(t) { return /^https?:/.test(t.path) ? t.path : pubUrl('radio', t.path); }
  function ensureAudio() {
    if (R.audio) return R.audio;
    var a = R.audio = new Audio(); a.preload = 'none'; a.setAttribute('playsinline', '');
    a.addEventListener('ended', function () { radioNext(); });
    a.addEventListener('play', syncUi); a.addEventListener('pause', syncUi);
    a.addEventListener('error', function () { if (R.list.length > 1) setTimeout(radioNext, 800); });
    return a;
  }
  function cur() { return R.list[R.i]; }
  function syncUi() {
    var t = cur(), a = R.audio, playing = a && !a.paused;
    if (t) A.mini(true, t.title, t.artist + ' · Vibe Radio', playing);
    var c = $('v13RadCard'); if (c) { c.classList.toggle('playing', !!playing); var b = $('v13RadPlay'); if (b) b.textContent = playing ? '⏸' : '▶'; var tt = $('v13RadT'); if (tt && t) { tt.textContent = t.title; $('v13RadA').textContent = t.artist; } }
    try { if ('mediaSession' in navigator && t) { navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: 'Afro Vibe Radio' }); navigator.mediaSession.setActionHandler('nexttrack', radioNext); navigator.mediaSession.setActionHandler('play', function () { a.play(); }); navigator.mediaSession.setActionHandler('pause', function () { a.pause(); }); } } catch (e) {}
    cancelAnimationFrame(R.raf); (function f() { var p = $('v13RadProg'); if (p && a && a.duration) p.style.width = (a.currentTime / a.duration * 100) + '%'; if (playing) R.raf = requestAnimationFrame(f); })();
  }
  async function radioPlay() {
    if (!R.list.length) R.list = await loadRadio();
    if (!R.list.length) { toast('Radio is warming up. Try again soon.'); return; }
    var a = ensureAudio(), t = cur();
    if (a.src !== trackUrl(t)) a.src = trackUrl(t);
    try { await a.play(); } catch (e) { toast('Tap play again to start the radio'); }
    syncUi();
  }
  function radioNext() { if (!R.list.length) return; R.i = (R.i + 1) % R.list.length; var a = ensureAudio(); a.src = trackUrl(cur()); a.play().catch(function () {}); syncUi(); }
  function radioToggle() { var a = R.audio; if (!a || !a.src) return radioPlay(); if (a.paused) a.play().catch(function () {}); else a.pause(); syncUi(); }
  A.on('radio-toggle', radioToggle); A.on('radio-skip', radioNext); A.on('rad-play', radioToggle); A.on('rad-next', radioNext);
  A.on('rad-stop', function () { if (R.audio) { R.audio.pause(); R.audio.removeAttribute('src'); } A.mini(false); syncUi(); });
  A.renderRadio = async function (pane) {
    var slot = curSlot();
    pane.innerHTML = '<div class="v13-tn"><h2>📻 Vibe Radio</h2><p class="sub">' + esc(slot.name) + ' · free, 24/7</p>' +
      '<div class="v13-rad" id="v13RadCard"><div class="art">🎧</div><b id="v13RadT">Press play</b><small id="v13RadA">Sinz of Man and independent artists</small><div class="v13-prog"><i id="v13RadProg"></i></div>' +
      '<div class="ctl"><button type="button" class="secondary" data-v13="rad-stop" aria-label="Stop">⏹</button><button type="button" id="v13RadPlay" data-v13="rad-play" aria-label="Play">▶</button><button type="button" class="secondary" data-v13="rad-next" aria-label="Next">⏭</button></div></div>' +
      '<div class="v13-row" style="padding:0 14px"><button type="button" class="secondary" data-v13="rad-listen">🎵 Listen on Spotify</button><button type="button" class="secondary" data-v13="go" data-go="upload">⬆️ Artists: get played</button></div>' +
      '<div class="v13-sec"><h4>Today’s schedule (SA time)</h4></div><div style="padding:0 14px">' + SLOTS.map(function (s) { return '<div class="v13-li"><span style="width:84px;color:var(--muted);font-size:.82rem">' + String(s.from).padStart(2, '0') + ':00–' + String(s.to % 24).padStart(2, '0') + ':00</span><span class="v13-main"><b>' + esc(s.name) + (s === slot ? ' <span class="v13-chipb live">ON AIR</span>' : '') + '</b><small>' + esc(s.label) + '</small></span></div>'; }).join('') + '</div>' +
      '<div class="v13-sec"><h4>Up next</h4><button type="button" data-v13="go" data-go="setlists">Track IDs →</button></div><div id="v13RadQ" style="padding:0 14px"><p class="v13-note">Loading…</p></div>' +
      '<p class="v13-note" style="padding:10px 14px">Vibe Radio only plays Sinz of Man and artists who uploaded their own music and opted in. Spotify, Apple Music and Audiomack open as links.</p></div>';
    if (!R.list.length) R.list = await loadRadio();
    var q = $('v13RadQ'); if (!q) return;
    q.innerHTML = R.list.length ? R.list.slice(R.i, R.i + 8).concat(R.list.slice(0, Math.max(0, R.i + 8 - R.list.length))).map(function (t, k) { return '<div class="v13-li"><span style="font-size:1.1rem">' + (k === 0 ? '▶' : '🎵') + '</span><span class="v13-main"><b>' + esc(t.title) + '</b><small>' + esc(t.artist) + ' · ' + esc(gLabel(t.genre)) + '</small></span>' + (t.listen_url ? '<button type="button" class="v13-btn secondary" data-v13="rad-link" data-u="' + esc(t.listen_url) + '">Listen</button>' : '') + '</div>'; }).join('') : '<p class="v13-empty">Tracks are being added.</p>';
    syncUi();
  };
  A.on('rad-listen', function () { var t = cur(); A.openUrl((t && t.listen_url) || 'https://open.spotify.com/artist/2jpIkYXH6F9HmzXPgke9On'); });
  A.on('rad-link', function (t) { A.openUrl(t.getAttribute('data-u')); });

  /* ---------------- Artist upload portal ---------------- */
  A.openUpload = function () {
    if (A.needSignIn()) return;
    A.openSheet('Artist Upload Portal', async function (body) {
      var mine = await sb().from('radio_tracks').select('id,title,genre,status,created_at').eq('uploader_id', me()).order('created_at', { ascending: false }).limit(20);
      body.innerHTML = '<p class="v13-note">Get your music played on Vibe Radio for free. Upload only music you own or control. We review every track before it airs. Up to 5 uploads a week.</p>' +
        '<div class="v13-field"><label>Track title</label><input id="v13UpT" maxlength="100"></div><div class="v13-field"><label>Artist name</label><input id="v13UpA" maxlength="80"></div>' +
        '<div class="v13-field"><label>Genre</label><select id="v13UpG">' + RGENRES.map(function (g) { return '<option value="' + g[0] + '">' + esc(g[1]) + '</option>'; }).join('') + '</select></div>' +
        '<div class="v13-field"><label>MP3 file (max 8 MB, 128 kbps is perfect)</label><input id="v13UpF" type="file" accept="audio/mpeg,.mp3"></div>' +
        '<div class="v13-field"><label>Spotify / Apple Music / Audiomack link (optional)</label><input id="v13UpL" type="url" maxlength="300" placeholder="https://"></div>' +
        '<label style="display:flex;gap:8px;align-items:flex-start;margin:10px 0;color:var(--text)"><input type="checkbox" id="v13UpR" style="width:auto;margin:3px 0 0"> <span>I own or control all rights to this recording and its samples, and it contains no uncleared material.</span></label>' +
        '<label style="display:flex;gap:8px;align-items:flex-start;margin:10px 0;color:var(--text)"><input type="checkbox" id="v13UpO" style="width:auto;margin:3px 0 0"> <span>I agree to let Afro Vibe stream this track free on Vibe Radio. I can remove it at any time.</span></label>' +
        '<button type="button" style="width:100%" data-v13="up-send">Submit for review</button>' +
        '<h4 style="margin-top:18px">My submissions</h4>' + ((mine.data || []).map(function (x) { return '<div class="v13-li"><span class="v13-main"><b>' + esc(x.title) + '</b><small>' + esc(gLabel(x.genre)) + ' · ' + esc(x.status === 'approved' ? '✅ On air' : x.status === 'rejected' ? 'Not accepted' : '⏳ In review') + '</small></span><button type="button" class="v13-btn secondary" data-v13="up-del" data-id="' + x.id + '">Remove</button></div>'; }).join('') || '<p class="v13-note">None yet.</p>');
    });
  };
  A.on('up-send', async function (t) {
    var title = $('v13UpT').value.trim(), artist = $('v13UpA').value.trim(), f = $('v13UpF').files[0];
    if (!title || !artist) return toast('Add the title and artist'); if (!f) return toast('Choose an MP3');
    if (f.size > 8 * 1024 * 1024) return toast('That file is over 8 MB. Export at 128 kbps.');
    if (!/mpeg|mp3/.test(f.type) && !/\.mp3$/i.test(f.name)) return toast('MP3 files only');
    if (!$('v13UpR').checked || !$('v13UpO').checked) return toast('Please confirm both boxes');
    var link = $('v13UpL').value.trim(); if (link && !/^https:\/\/(open\.spotify\.com|music\.apple\.com|audiomack\.com)\//.test(link)) return toast('Use a Spotify, Apple Music or Audiomack link');
    t.disabled = true; t.textContent = 'Uploading…';
    var path = me() + '/' + Date.now().toString(36) + '.mp3', up = await sb().storage.from('radio').upload(path, f, { contentType: 'audio/mpeg' });
    if (up.error) { t.disabled = false; t.textContent = 'Submit for review'; return toast('Upload failed: ' + up.error.message); }
    var r = await sb().from('radio_tracks').insert({ title: title, artist: artist, genre: $('v13UpG').value, path: path, rights_confirmed: true, opt_in: true, listen_url: link || null });
    if (r.error) { try { await sb().storage.from('radio').remove([path]); } catch (e) {} t.disabled = false; t.textContent = 'Submit for review'; return toast(/limit|cap/i.test(r.error.message) ? 'Weekly upload limit reached (5).' : r.error.message); }
    toast('Submitted 🎶 We will review it soon.'); A.sheetRefresh();
  });
  A.on('up-del', async function (t) { if (!confirm('Remove this track from Vibe Radio?')) return; var id = t.getAttribute('data-id'), r = await sb().from('radio_tracks').select('path').eq('id', id).maybeSingle(); await sb().from('radio_tracks').delete().eq('id', id); if (r.data && !/^https?:/.test(r.data.path)) try { await sb().storage.from('radio').remove([r.data.path]); } catch (e) {} A.sheetRefresh(); });

  /* ---------------- Breaking News (headline, summary, image, link) ---------------- */
  var NEWS_SRC = ['All', 'News24', 'SABC', 'BBC Africa', 'Al Jazeera', 'Premium Times'], newsOn = 'All';
  async function fetchNews(force) {
    try { var c = JSON.parse(localStorage.getItem('av13_news') || 'null'); if (!force && c && Date.now() - c.at < 15 * 60000) return c.items; } catch (e) {}
    var r = await sb().functions.invoke('news-feed', { method: 'GET' });
    if (r.error) throw new Error('News is unavailable right now');
    var items = (r.data && r.data.items) || [];
    try { localStorage.setItem('av13_news', JSON.stringify({ at: Date.now(), items: items })); } catch (e) {}
    return items;
  }
  A.openNews = function () {
    A.openSheet('Breaking News', async function (body, live) {
      body.innerHTML = '<div class="v13-hrow" style="padding:0 0 8px">' + NEWS_SRC.map(function (s) { return '<button type="button" class="v13-pill' + (newsOn === s ? ' on' : '') + '" data-v13="news-src" data-s="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div><div id="v13News"><p class="v13-empty">Loading headlines…</p></div>';
      var items = await fetchNews(); if (!live()) return;
      var list = items.filter(function (x) { return newsOn === 'All' || x.source === newsOn; }).slice(0, 60);
      $('v13News').innerHTML = list.length ? list.map(function (x) { return '<button type="button" class="v13-news" data-v13="news-open" data-u="' + esc(x.link) + '">' + (x.image ? '<img src="' + esc(x.image) + '" alt="" loading="lazy">' : '') + '<span><b>' + esc(x.title) + '</b>' + (x.summary ? '<small style="color:var(--text);opacity:.8">' + esc(x.summary) + '</small>' : '') + '<small>' + esc(x.source) + (x.published ? ' · ' + esc(ago(Date.parse(x.published))) : '') + '</small></span></button>'; }).join('') + '<p class="v13-note" style="margin-top:12px">Headlines and short summaries link to the original publishers. Afro Vibe does not copy full articles.</p>'
        : '<p class="v13-empty">No headlines right now.</p>';
    });
  };
  A.on('news-src', function (t) { newsOn = t.getAttribute('data-s'); A.sheetRefresh(); });
  A.on('news-open', function (t) { A.openUrl(t.getAttribute('data-u')); });

  /* ---------------- Careers hub (sidebar only, never in Home feed) ---------------- */
  A.openCareers = function () {
    A.openSheet('Careers', function (body) {
      function g(t, items) { return '<details class="v13-guide"><summary>' + t + '</summary><ul>' + items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul></details>'; }
      function l(name, url) { return '<button type="button" class="v13-pill" data-v13="news-open" data-u="' + esc(url) + '">' + esc(name) + ' ↗</button>'; }
      body.innerHTML = '<p class="v13-note">Practical guides for finding work at home and abroad. Free, no sign-up.</p>' +
        g('📄 Write a CV that gets calls', ['Two pages max. Put your strongest experience first.', 'Start each bullet with an action word and add a number: “Served 120 guests a night”.', 'Match the words in the job advert. Many companies screen CVs with software.', 'SA: include your ID-type (citizen/permit) and driver’s licence if relevant. UK: no photo, age or ID number.', 'Save as PDF named Firstname-Surname-CV.pdf.']) +
        g('🎤 Nail the interview', ['Research the company and have two questions ready.', 'Use STAR answers: Situation, Task, Action, Result.', 'Online interviews: test your data and camera, sit facing a window.', 'Follow up with a short thank-you message the same day.']) +
        g('🇿🇦 Jobs, learnerships and internships in SA', ['SAYouth.mobi and the Presidential Youth Employment Initiative are free to use on most networks.', 'Learnerships pay a stipend while you study. Check SETA websites for your field.', 'Government posts: DPSA vacancy circulars every week.', 'Never pay for a job, a “placement fee” or a uniform before you start. That is a scam.']) +
        g('🇬🇧 Working in the UK', ['Check your right to work on GOV.UK before applying.', 'Health and care, hospitality and logistics hire all year round.', 'Use Find a job (GOV.UK), Indeed and LinkedIn. Agencies are free for job seekers.', 'National Minimum Wage applies to everyone. Keep your payslips.']) +
        g('🎧 Creative and gig work', ['DJs and artists: keep a one-page press kit with your mix links and photos.', 'Content creators: pitch local brands with your audience numbers and a simple rate card.', 'Track every payment and expense for tax.']) +
        g('🛡️ Spot a job scam', ['Offers that seem too good, from WhatsApp numbers or Gmail addresses.', 'Requests for money, bank PINs or ID copies before an interview.', 'Overseas jobs with “visa fees”. Check with the embassy first.']) +
        '<h4>Job sites</h4><div>' + l('SAYouth', 'https://sayouth.mobi') + l('PNet', 'https://www.pnet.co.za') + l('Careers24', 'https://www.careers24.com') + l('LinkedIn Jobs', 'https://www.linkedin.com/jobs/') + l('Find a job (UK)', 'https://www.gov.uk/find-a-job') + l('Indeed UK', 'https://uk.indeed.com') + l('Jobberman (NG/GH)', 'https://www.jobberman.com') + l('BrighterMonday (KE)', 'https://www.brightermonday.co.ke') + '</div>' +
        '<div class="v13-row"><button type="button" class="secondary" data-v13="careers-jobs">💼 Community job board</button></div>' +
        '<p class="v13-note" style="margin-top:12px">Guides are general information, not legal, immigration or financial advice. Afro Vibe is not an employment agency and does not vet employers. Always verify an employer before sharing personal details.</p>';
    });
  };
  A.on('careers-jobs', function () { A.sheetClose(); try { showHub('jobs'); } catch (e) {} });

  /* ---------------- Memories (On this day) ---------------- */
  async function myPostsWithMedia(filter) {
    var r = await sb().from('posts').select('id,body,created_at,image_path').eq('author_id', me()).order('created_at', { ascending: false }).limit(400);
    var rows = (r.data || []).filter(filter); if (!rows.length) return [];
    var m = await sb().from('post_media').select('post_id,path,thumb_path').in('post_id', rows.map(function (x) { return x.id; }).slice(0, 100)).eq('position', 0), mp = {};
    (m.data || []).forEach(function (x) { mp[x.post_id] = x.thumb_path || x.path; });
    return rows.map(function (x) { return { post_id: x.id, body: x.body, created_at: x.created_at, thumb: mp[x.id] || x.image_path }; });
  }
  A.memoriesToday = async function () {
    if (!sb() || !me()) return [];
    try {
      var now = new Date(), md = now.toISOString().slice(5, 10), y = now.getFullYear();
      return await myPostsWithMedia(function (x) { var d = x.created_at.slice(0, 10); return d.slice(5) === md && +d.slice(0, 4) < y; });
    } catch (e) { return []; }
  };
  A.openMemories = function () {
    if (A.needSignIn()) return;
    A.openSheet('Memories', async function (body, live) {
      var now = Date.now(), all = await myPostsWithMedia(function () { return true; }); if (!live()) return;
      var md = new Date().toISOString().slice(5, 10), y = new Date().getFullYear();
      var today = all.filter(function (x) { return x.created_at.slice(5, 10) === md && +x.created_at.slice(0, 4) < y; });
      var weekAgo = all.filter(function (x) { var d = (now - Date.parse(x.created_at)) / 86400000; return d >= 6.5 && d < 7.5; });
      var monthAgo = all.filter(function (x) { var d = (now - Date.parse(x.created_at)) / 86400000; return d >= 29 && d < 32; });
      function grid(rows) { return '<div class="v13-tiles" style="padding:0">' + rows.map(function (x) { return '<button type="button" class="v13-tile" data-v13="post" data-id="' + x.post_id + '">' + (x.thumb ? '<img src="' + esc(pubUrl('post-images', x.thumb)) + '" alt="" loading="lazy">' : '<span style="padding:8px;font-size:.75rem;color:var(--text);display:block;text-align:left">' + esc((x.body || '').slice(0, 80)) + '</span>') + '<span class="v13-tl">' + esc(new Date(x.created_at).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })) + '</span></button>'; }).join('') + '</div>'; }
      body.innerHTML = '<h4>📅 On this day</h4>' + (today.length ? grid(today) + '<div class="v13-row"><button type="button" class="secondary" data-v13="mem-share" data-id="' + today[0].post_id + '">Share this memory</button></div>' : '<p class="v13-note">Your posts from this day in past years will show up here.</p>') +
        (weekAgo.length ? '<h4>One week ago</h4>' + grid(weekAgo) : '') + (monthAgo.length ? '<h4>One month ago</h4>' + grid(monthAgo) : '') +
        '<h4>All my photos (' + all.filter(function (x) { return x.thumb; }).length + ')</h4>' + grid(all.filter(function (x) { return x.thumb; }).slice(0, 60));
    });
  };
  A.on('mem-share', function (t) { A.share({ kind: 'post', id: t.getAttribute('data-id'), text: 'On this day on Afro Vibe 📅' }); });

  /* ---------------- Saved & Close Friends ---------------- */
  A.openSaved = function () {
    if (A.needSignIn()) return;
    A.openSheet('Saved & Close Friends', async function (body, live) {
      var c = await sb().from('collections').select('id,name,is_public,collection_items(count)').eq('owner_id', me()).order('created_at', { ascending: false });
      if (!live()) return; var s = S(), spots = (s && s.savedSpots) || [];
      body.innerHTML = '<div class="v13-row"><button type="button" class="secondary" data-v13="cf-open">💚 Close friends</button><button type="button" class="secondary" data-v13="go" data-go="crew">👥 Trusted crew</button></div>' +
        '<h4>🔖 Saved posts & albums</h4>' + ((c.data || []).map(function (x) { var n = x.collection_items && x.collection_items[0] ? x.collection_items[0].count : 0; return '<div class="v13-li"><button type="button" class="v13-main" data-v13="album" data-id="' + x.id + '"><b>📁 ' + esc(x.name) + '</b><small>' + n + ' saved</small></button></div>'; }).join('') || '<p class="v13-note">Tap 🔖 on any post to save it.</p>') +
        '<h4>📍 Saved places (' + spots.length + ')</h4>' + (spots.length ? '<div class="v13-row"><button type="button" class="secondary" data-v13="tab" data-tab="places">Open saved places</button></div>' : '<p class="v13-note">Save venues from Places.</p>');
    });
  };

  /* ---------------- Events & business pages (free; paid ticketing/promotion held back) ---------------- */
  var KINDS = [['club', 'Club'], ['bar', 'Bar / lounge'], ['restaurant', 'Restaurant / shisanyama'], ['venue', 'Venue'], ['promoter', 'Promoter'], ['dj', 'DJ'], ['artist', 'Artist'], ['business', 'Business']];
  function kindLabel(k) { var r = KINDS.filter(function (x) { return x[0] === k; })[0]; return r ? r[1] : k; }
  A.openPagesHub = function () {
    A.openSheet('Places, events & pages', async function (body, live) {
      if (!sb() || !me()) { body.innerHTML = '<p class="v13-empty">Sign in to see pages.</p><div class="v13-row"><button type="button" class="secondary" data-v13="tab" data-tab="places">📍 Browse places</button></div>'; return; }
      var r = await sb().from('business_pages').select('id,owner_id,name,kind,city,genres,backup_power,avatar_path').order('created_at', { ascending: false }).limit(80);
      var f = await sb().from('page_follows').select('page_id').eq('user_id', me()), fol = new Set((f.data || []).map(function (x) { return x.page_id; }));
      if (!live()) return;
      var rows = r.data || [], mine = rows.filter(function (x) { return x.owner_id === me(); });
      function pl(p) { return '<div class="v13-li">' + avatar({ display_name: p.name, avatar_path: null }, 42) + '<button type="button" class="v13-main" data-v13="page" data-id="' + p.id + '"><b>' + esc(p.name) + '</b><small>' + esc(kindLabel(p.kind)) + (p.city ? ' · ' + esc(p.city) : '') + (p.backup_power ? ' · ⚡' : '') + (fol.has(p.id) ? ' · ✓ Following' : '') + '</small></button></div>'; }
      body.innerHTML = '<div class="v13-row"><button type="button" class="secondary" data-v13="tab" data-tab="places">📍 Places map</button><button type="button" class="secondary" data-v13="tab" data-tab="events">📅 Events</button></div>' +
        '<div class="v13-card" style="margin:8px 0"><b>Run a venue, or are you a DJ or promoter?</b><p class="v13-note">Create a free page, list events and grow a fan club. Paid ticketing and promotion are coming later.</p><button type="button" data-v13="page-new">＋ Create a free page</button></div>' +
        (mine.length ? '<h4>My pages</h4>' + mine.map(pl).join('') : '') + '<h4>Discover</h4>' + (rows.filter(function (x) { return x.owner_id !== me(); }).map(pl).join('') || '<p class="v13-note">No pages yet. Be the first.</p>');
    });
  };
  A.on('page', function (t) { A.openPage(t.getAttribute('data-id')); });
  function pageForm(p) {
    p = p || {};
    return '<div class="v13-field"><label>Name</label><input id="v13PgN" maxlength="80" value="' + esc(p.name || '') + '"></div><div class="v13-field"><label>Type</label><select id="v13PgK">' + KINDS.map(function (k) { return '<option value="' + k[0] + '"' + (p.kind === k[0] ? ' selected' : '') + '>' + k[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="v13-field"><label>City</label><input id="v13PgC" maxlength="60" value="' + esc(p.city || A.myCity() || '') + '"></div><div class="v13-field"><label>About</label><textarea id="v13PgB" rows="3" maxlength="600">' + esc(p.bio || '') + '</textarea></div>' +
      '<div class="v13-field"><label>Address</label><input id="v13PgA" maxlength="160" value="' + esc(p.address || '') + '"></div><div class="v13-field"><label>Hours</label><input id="v13PgH" maxlength="120" value="' + esc(p.hours || '') + '" placeholder="Fri–Sun 18:00–04:00"></div>' +
      '<div class="v13-field"><label>Phone</label><input id="v13PgP" maxlength="30" value="' + esc(p.phone || '') + '"></div><div class="v13-field"><label>Website or Instagram link</label><input id="v13PgW" type="url" maxlength="200" value="' + esc(p.website || '') + '"></div>' +
      '<div class="v13-field"><label>Sound</label><div>' + GENRES.map(function (g) { return '<label class="v13-pill"><input type="checkbox" class="v13PgG" value="' + esc(g) + '" style="width:auto;margin:0"' + ((p.genres || []).indexOf(g) >= 0 ? ' checked' : '') + '> ' + esc(g) + '</label>'; }).join('') + '</div></div>' +
      '<label style="display:flex;gap:8px;align-items:center;color:var(--text)"><input type="checkbox" id="v13PgBk" style="width:auto;margin:0"' + (p.backup_power ? ' checked' : '') + '> ⚡ We have generator or solar backup</label>';
  }
  function readPage() {
    var w = $('v13PgW').value.trim(); if (w && !/^https?:\/\//.test(w)) w = 'https://' + w;
    return { name: $('v13PgN').value.trim(), kind: $('v13PgK').value, city: $('v13PgC').value.trim() || null, bio: $('v13PgB').value.trim() || null, address: $('v13PgA').value.trim() || null, hours: $('v13PgH').value.trim() || null, phone: $('v13PgP').value.trim() || null, website: w || null, genres: Array.from(D.querySelectorAll('.v13PgG:checked')).map(function (x) { return x.value; }), backup_power: $('v13PgBk').checked };
  }
  A.on('page-new', function () { if (A.needSignIn()) return; A.openSheet('New page', function (body) { body.innerHTML = pageForm() + '<button type="button" style="width:100%;margin-top:14px" data-v13="page-save">Create page</button>'; }); });
  A.on('page-save', async function (t) {
    var row = readPage(); if (!row.name) return toast('Add a name');
    var id = t.getAttribute('data-id');
    var r = id ? await sb().from('business_pages').update(row).eq('id', id) : await sb().from('business_pages').insert(row).select('id').single();
    if (r.error) return toast(/limit|cap/i.test(r.error.message) ? 'You can have up to 5 pages.' : r.error.message);
    toast(id ? 'Saved' : 'Page created 🎉'); A.sheetBack(); if (!id && r.data) A.openPage(r.data.id); else A.sheetRefresh();
  });
  A.openPage = function (id) {
    A.openSheet('Page', async function (body, live) {
      var r = await sb().from('business_pages').select('*').eq('id', id).maybeSingle(); if (!r.data) { body.innerHTML = '<p class="v13-empty">This page is gone.</p>'; return; }
      var p = r.data, own = p.owner_id === me();
      var q = await Promise.all([sb().rpc('page_fans', { pid: id }), sb().from('page_follows').select('page_id').eq('page_id', id).eq('user_id', me()).maybeSingle(), sb().from('events').select('id,title,starts_at,venue_name,genres').eq('page_id', id).gte('starts_at', new Date(Date.now() - 12 * 3600000).toISOString()).order('starts_at').limit(30)]);
      if (!live()) return;
      var fans = q[0].data || 0, fol = !!q[1].data, evs = q[2].data || [], fanClub = ['dj', 'promoter', 'artist'].indexOf(p.kind) >= 0;
      $('v13Title').textContent = p.name;
      body.innerHTML = '<div style="text-align:center">' + avatar({ display_name: p.name }, 76) + '<h3 style="margin:8px 0 2px">' + esc(p.name) + '</h3><div class="v13-note">' + esc(kindLabel(p.kind)) + (p.city ? ' · ' + esc(p.city) : '') + ' · ' + fans + (fanClub ? ' in the fan club' : ' followers') + '</div>' + (p.genres || []).map(function (g) { return '<span class="v13-chipb g">' + esc(g) + '</span>'; }).join('') + (p.backup_power ? '<span class="v13-chipb pw">⚡ Generator/Solar</span>' : '') + '</div>' +
        (p.bio ? '<p>' + esc(p.bio) + '</p>' : '') + (p.address ? '<p class="v13-note">📍 ' + esc(p.address) + '</p>' : '') + (p.hours ? '<p class="v13-note">🕒 ' + esc(p.hours) + '</p>' : '') +
        '<div class="v13-row">' + (own ? '<button type="button" data-v13="page-edit" data-id="' + id + '">Edit page</button><button type="button" class="secondary" data-v13="ev-new" data-id="' + id + '" data-n="' + esc(p.name) + '">＋ List an event</button>' : '<button type="button" class="' + (fol ? 'secondary' : '') + '" data-v13="page-follow" data-id="' + id + '" data-on="' + (fol ? 1 : 0) + '">' + (fol ? '✓ ' + (fanClub ? 'In the fan club' : 'Following') : (fanClub ? '⭐ Join fan club' : 'Follow')) + '</button>') + '<button type="button" class="secondary" style="flex:0 0 48px" data-v13="page-share" data-id="' + id + '" data-n="' + esc(p.name) + '">✈️</button></div>' +
        '<div class="v13-row">' + (p.address || p.city ? '<button type="button" class="secondary" data-v13="ride" data-p="uber" data-d="' + encodeURIComponent((p.address || p.name) + (p.city ? ', ' + p.city : '')) + '">⚫ Uber</button><button type="button" class="secondary" data-v13="ride" data-p="bolt" data-d="' + encodeURIComponent(p.name) + '">🟢 Bolt</button>' : '') + (p.phone ? '<button type="button" class="secondary" data-v13="news-open" data-u="tel:' + esc(p.phone.replace(/[^\d+]/g, '')) + '">📞 Call</button>' : '') + (p.website ? '<button type="button" class="secondary" data-v13="news-open" data-u="' + esc(p.website) + '">🌐 Link</button>' : '') + '</div>' +
        (['club', 'bar', 'restaurant', 'venue'].indexOf(p.kind) >= 0 ? '<div class="v13-row"><button type="button" class="secondary" data-v13="venue" data-k="' + esc(A.slug(p.name)) + '" data-n="' + esc(p.name) + '">💬 Venue room & vibe checks</button></div>' : '') +
        '<h4>Upcoming events</h4>' + (evs.length ? evs.map(function (e) { return '<button type="button" class="v13-ven" style="margin:6px 0;width:100%" data-v13="event13" data-id="' + e.id + '"><span class="heat" style="background:linear-gradient(135deg,#0ea5e9,#7c3aed)">🎟</span><span class="mid"><b>' + esc(e.title) + '</b><small>' + esc(fmtTime(e.starts_at)) + '</small></span><span>›</span></button>'; }).join('') : '<p class="v13-note">No upcoming events.</p>') +
        (!own ? '<div class="v13-row"><button type="button" class="ghost" data-v13="page-report" data-id="' + id + '" data-a="' + p.owner_id + '">⚑ Report page</button></div>' : '');
    });
  };
  A.on('page-edit', function (t) { var id = t.getAttribute('data-id'); A.openSheet('Edit page', async function (body) { var r = await sb().from('business_pages').select('*').eq('id', id).maybeSingle(); body.innerHTML = pageForm(r.data) + '<button type="button" style="width:100%;margin-top:14px" data-v13="page-save" data-id="' + id + '">Save</button><button type="button" class="ghost" style="width:100%;margin-top:8px;color:#f87171" data-v13="page-del" data-id="' + id + '">Delete page</button>'; }); });
  A.on('page-del', async function (t) { if (!confirm('Delete this page? Its events stay listed without the page.')) return; var r = await sb().from('business_pages').delete().eq('id', t.getAttribute('data-id')); if (r.error) return toast(r.error.message); toast('Page deleted'); A.sheetClose(); A.openPagesHub(); });
  A.on('page-follow', async function (t) { var id = t.getAttribute('data-id'), on = t.getAttribute('data-on') === '1'; var r = on ? await sb().from('page_follows').delete().eq('page_id', id).eq('user_id', me()) : await sb().from('page_follows').insert({ page_id: id }); if (r.error && r.error.code !== '23505') return toast(r.error.message); A.haptic(); A.sheetRefresh(); });
  A.on('page-share', function (t) { A.share({ kind: 'page', id: t.getAttribute('data-id'), text: t.getAttribute('data-n') + ' on Afro Vibe' }); });
  A.on('page-report', async function (t) { var r = await sb().from('content_reports').insert({ reported_user_id: t.getAttribute('data-a'), target_type: 'business_page', target_ref: t.getAttribute('data-id'), reason: 'Misleading or inappropriate page' }); toast(r.error ? r.error.message : 'Reported. Our safety team reviews every report within 24 hours.'); });
  A.on('ev-new', function (t) {
    var pid = t.getAttribute('data-id'), pn = t.getAttribute('data-n'); var d = new Date(Date.now() + 2 * 86400000); d.setHours(20, 0, 0, 0); var local = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    A.openSheet('List an event', function (body) {
      body.innerHTML = '<div class="v13-field"><label>Event name</label><input id="v13EvT" maxlength="100"></div><div class="v13-field"><label>Starts</label><input id="v13EvW" type="datetime-local" value="' + local + '"></div><div class="v13-field"><label>Venue</label><input id="v13EvV" maxlength="80" value="' + esc(pn) + '"></div><div class="v13-field"><label>City</label><input id="v13EvC" maxlength="60" value="' + esc(A.myCity()) + '"></div>' +
        '<div class="v13-field"><label>Details</label><textarea id="v13EvD" rows="3" maxlength="800" placeholder="Line-up, dress code, entry"></textarea></div><div class="v13-field"><label>Sound</label><div>' + GENRES.map(function (g) { return '<label class="v13-pill"><input type="checkbox" class="v13EvG" value="' + esc(g) + '" style="width:auto;margin:0"> ' + esc(g) + '</label>'; }).join('') + '</div></div>' +
        '<label style="display:flex;gap:8px;align-items:center;color:var(--text)"><input type="checkbox" id="v13EvBk" style="width:auto;margin:0"> ⚡ Generator or solar backup</label><p class="v13-note">Listing is free. Paid ticketing is coming later; mention door prices in the details for now.</p><button type="button" style="width:100%;margin-top:10px" data-v13="ev-save" data-id="' + pid + '">List event</button>';
    });
  });
  A.on('ev-save', async function (t) {
    var title = $('v13EvT').value.trim(), w = $('v13EvW').value; if (!title || !w) return toast('Add a name and time');
    var r = await sb().from('events').insert({ host_id: me(), page_id: t.getAttribute('data-id'), title: title, starts_at: new Date(w).toISOString(), venue_name: $('v13EvV').value.trim() || null, venue_city: $('v13EvC').value.trim() || null, country: (typeof countryId === 'function' ? countryId() : null), description: $('v13EvD').value.trim() || null, genres: Array.from(D.querySelectorAll('.v13EvG:checked')).map(function (x) { return x.value; }), backup_power: $('v13EvBk').checked, client_key: 'v13-' + Date.now().toString(36) }).select('id').single();
    if (r.error) return toast(r.error.message);
    toast('Event listed 🎟'); A.sheetBack(); A.sheetRefresh();
  });
  A.openEventPage = function (id) {
    A.openSheet('Event', async function (body, live) {
      var r = await sb().from('events').select('*').eq('id', id).maybeSingle(); if (!r.data) { body.innerHTML = '<p class="v13-empty">This event is gone.</p>'; return; }
      var e = r.data, rk = 'ev:' + id, open = (await sb().rpc('room_is_open', { rk: rk })).data, pg = e.page_id ? (await sb().from('business_pages').select('id,name').eq('id', e.page_id).maybeSingle()).data : null;
      if (!live()) return; $('v13Title').textContent = e.title;
      var dest = encodeURIComponent((e.venue_name || '') + (e.venue_city ? ', ' + e.venue_city : ''));
      body.innerHTML = '<h3 style="margin:0 0 4px">' + esc(e.title) + '</h3><div class="v13-note">🕒 ' + esc(fmtTime(e.starts_at)) + (e.venue_name ? ' · 📍 ' + esc(e.venue_name) : '') + (e.venue_city ? ', ' + esc(e.venue_city) : '') + '</div>' + (e.genres || []).map(function (g) { return '<span class="v13-chipb g">' + esc(g) + '</span>'; }).join('') + (e.backup_power ? '<span class="v13-chipb pw">⚡ Backup power</span>' : '') +
        (e.description ? '<p>' + esc(e.description) + '</p>' : '') + (pg ? '<div class="v13-row"><button type="button" class="secondary" data-v13="page" data-id="' + pg.id + '">By ' + esc(pg.name) + ' ›</button></div>' : '') +
        '<div class="v13-row"><button type="button" data-v13="ev-share" data-id="' + id + '" data-n="' + esc(e.title) + '">✈️ Invite friends</button>' + (e.venue_name ? '<button type="button" class="secondary" data-v13="ride" data-p="uber" data-d="' + dest + '"' + (e.lat ? ' data-lat="' + e.lat + '" data-lon="' + e.lon + '"' : '') + '>⚫ Uber</button><button type="button" class="secondary" data-v13="ride" data-p="bolt" data-d="' + dest + '">🟢 Bolt</button>' : '') + '</div>' +
        '<p class="v13-note">🎟 Tickets: pay at the door or via the organiser. In-app ticketing is coming later.</p>' +
        '<div class="v13-sec" style="padding:10px 0 4px"><h4>💬 Event room</h4><span class="v13-note">opens 4h before · 18+</span></div>' + (open ? '<div class="v13-room" id="v13Room"></div><div class="v13-inp"><input id="v13RoomIn" maxlength="300" placeholder="Say something…" enterkeyhint="send"><button type="button" data-v13="room-send">Send</button></div>' : '<p class="v13-note">The room opens 4 hours before the event and closes at 6am.</p>') +
        '<div class="v13-sec" style="padding:12px 0 4px"><h4>🎧 Setlist</h4></div><div id="v13EvSet"></div>' +
        '<div class="v13-sec" style="padding:12px 0 4px"><h4>📸 Aftermath dump</h4><button type="button" data-v13="dump-add">＋ Add photos</button></div><div class="v13-row"><button type="button" class="secondary" data-v13="ev-here">📍 I’m here (check in)</button></div><div id="v13Dump"><p class="v13-note">Photo dumps from people who checked in unlock at noon the day after.</p></div>';
      A._venue = { key: A.slug(e.venue_name || e.title), name: e.venue_name || e.title, place: { name: e.venue_name || e.title, city: e.venue_city, lat: e.lat, lon: e.lon, key: A.slug(e.venue_name || e.title) }, rk: rk, eventId: id };
      paintSetlist($('v13EvSet'), { event_id: id });
      var dm = await sb().from('posts').select('id').eq('kind', 'dump').eq('event_id', id).limit(30), ids = (dm.data || []).map(function (x) { return x.id; });
      if (ids.length) { var m = await sb().from('post_media').select('post_id,path,thumb_path').in('post_id', ids).eq('position', 0); var b = $('v13Dump'); if (b) b.innerHTML = '<div class="v13-tiles" style="padding:0">' + (m.data || []).map(function (x) { return '<button type="button" class="v13-tile" data-v13="post" data-id="' + x.post_id + '"><img src="' + esc(pubUrl('post-images', x.thumb_path || x.path)) + '" alt=""></button>'; }).join('') + '</div>'; }
      if (open) { loadRoom(rk); clearInterval(roomPoll); roomPoll = setInterval(function () { if (!$('v13Room')) { clearInterval(roomPoll); return; } loadRoom(rk); }, 8000); $('v13RoomIn').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); sendRoom(); } }); }
    });
  };
  A.on('ev-share', function (t) { A.share({ kind: 'event13', id: t.getAttribute('data-id'), text: t.getAttribute('data-n') + ' — see you there? On Afro Vibe' }); });

  /* ---------------- Calling It (party game) ---------------- */
  A.openGames = function () {
    A.openSheet('Games', function (body) {
      body.innerHTML = '<div class="v13-card" style="margin:0 0 10px;background:linear-gradient(135deg,rgba(255,182,18,.16),rgba(222,56,49,.18))"><h3 style="margin:0">🍻 Calling It</h3><p class="v13-note">The pass-the-phone truth game. Tell your story, the table votes: Buying it or Calling it. Free: Warm-up, Mild and a country deck.</p><button type="button" style="width:100%" data-v13="game-open">Play now</button></div>' +
        '<h4>Extra decks</h4>' + [['Spicy 18+', 'R59', '£2.99', true], ['No Filter 18+', 'R59', '£2.99', true], ['Night Out', 'R59', '£2.99', false], ['Night Out + Spicy bundle', 'R79', '£4.00', true]].map(function (d, i) { return '<div class="v13-li"><span class="v13-main"><b>' + esc(d[0]) + '</b><small id="v13Gp' + i + '">' + (d[3] ? 'Adults only · ' : '') + 'Tap the lock to see the price</small></span><button type="button" class="v13-btn secondary" data-v13="game-lock" data-i="' + i + '" data-p="' + d[1] + ' (' + d[2] + ')">🔐</button></div>'; }).join('') +
        '<p class="v13-note" style="margin-top:10px">Extra decks will be bought with Apple In-App Purchase and are switching on soon. Spicy and No Filter are strictly 18+. Please drink responsibly, or play with soft drinks.</p>';
    });
  };
  A.on('game-lock', function (t) { var s = $('v13Gp' + t.getAttribute('data-i')); if (s) s.textContent = t.getAttribute('data-p') + ' · coming soon via In-App Purchase'; t.textContent = t.getAttribute('data-p').split(' ')[0]; });
  A.on('game-open', function () {
    var g = D.createElement('div'); g.className = 'v13-game'; g.id = 'v13Game';
    g.innerHTML = '<div class="bar"><b>🍻 Calling It</b><button type="button" class="secondary" data-v13="game-close">Done</button></div><iframe src="games/calling-it/index.html" title="Calling It" allow="clipboard-write"></iframe>';
    D.body.appendChild(g);
  });
  A.on('game-close', function () { var g = $('v13Game'); if (g) g.remove(); });
  A.layerOpen = (function (prev) { return function () { return !!$('v13Game') || prev(); }; })(A.layerOpen);
  A.closeLayer = (function (prev) { return function () { var g = $('v13Game'); if (g) g.remove(); else prev(); }; })(A.closeLayer);
})();
