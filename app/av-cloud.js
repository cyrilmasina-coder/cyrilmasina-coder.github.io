/* Afro Vibe cloud layer. Uses the project URL + publishable/anon key only.
   Guest / skip mode keeps using localStorage. Vibe Match dating is not wired. */
(function () {
  // index.html declares `let state`, which is NOT a window property, so read it lexically.
  function avState() { try { return (typeof state !== 'undefined' && state) || null; } catch (e) { return null; } }
  'use strict';
  var CFG = {
    url: 'https://mhxcmqoodivxlzycmkbm.supabase.co',
    anonKey: 'sb_publishable_5FhLHuQsRdnuC5vGu1XQdw_NL8YGiWb',
    legacyAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1oeGNtcW9vZGl2eGx6eWNta2JtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3ODk5NjUsImV4cCI6MjExMTM2NTk2NX0.bX4HtKNJ057ekSvOhPzSZhpJ576UkJ1ZYyHWLooI4_I',
    vapidPublicKey: 'BJmNFBwwjiUotxgWeD2gWj0l9SDOtKR0hEDcW7DEUZz1oicnNcpPF8ieN6asiWh7NN_LqzBIQQh6x2oDEaCVFeo'
  };
  var sb = null;
  var user = null;
  var channels = [];
  var dirCache = [];
  var dmByPeer = {};
  var convByLocalGroup = {};
  var pendingOtpEmail = '';
  var peerNameByConv = {};   // DM conversation id -> local chat name
  var groupByConv = {};      // group conversation id -> local group id
  var nameById = {};         // member id -> name shown in this app
  var seenMsg = {};          // cloud message ids already shown
  var syncTimer = null;

  function online() {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }
  function toast(msg) {
    if (typeof showToast === 'function') showToast(msg);
  }
  function statusEl() { return document.getElementById('cloudAccountStatus'); }
  function setStatus(text, isErr) {
    var el = statusEl();
    var box = document.getElementById('meCloudBox');
    var signed = document.getElementById('meCloudSigned');
    var guest = document.getElementById('meCloudGuest');
    if (el) { el.textContent = text || ''; el.style.color = isErr ? 'var(--danger)' : 'var(--muted)'; }
    if (signed && guest) {
      signed.classList.toggle('hidden', !user);
      guest.classList.toggle('hidden', !!user);
    }
    var emailLabel = document.getElementById('meCloudEmail');
    if (emailLabel) emailLabel.textContent = user && user.email ? user.email : '';
    var hdr = document.getElementById('hdrMeBtn');
    if (hdr) hdr.setAttribute('aria-label', user ? ('Me · ' + (user.email || 'signed in')) : 'Me');
  }

  function makeClient(key) {
    if (!window.supabase || !window.supabase.createClient) return null;
    return window.supabase.createClient(CFG.url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'afro_vibe_auth'
      },
      realtime: { params: { eventsPerSecond: 5 } }
    });
  }

  async function initClient() {
    sb = makeClient(CFG.anonKey);
    if (!sb) return null;
    try {
      var probe = await sb.auth.getSession();
      if (probe.error && /api key|invalid.*key|jwt/i.test(String(probe.error.message || probe.error))) {
        sb = makeClient(CFG.legacyAnonKey);
      }
    } catch (e) {
      sb = makeClient(CFG.legacyAnonKey);
    }
    return sb;
  }

  function interestsFromState() {
    var list = (avState() && state.profile && state.profile.interests) || (avState() && state.signupInterests) || [];
    if (!Array.isArray(list)) list = [];
    return list.map(function (x) { return String(x).slice(0, 40); }).slice(0, 20);
  }

  function localProfilePayload() {
    var p = (avState() && state.profile) || {};
    var name = (typeof myDisplayName === 'function' ? myDisplayName() : p.name) || 'You';
    var country = 'za';
    if (typeof currentCountry === 'function') {
      var c = currentCountry();
      country = (c && (c.id || c.code || c.country)) || country;
    } else if (p.country) country = p.country;
    return {
      display_name: String(name).slice(0, 40) || 'You',
      handle: p.handle ? String(p.handle).slice(0, 24) : null,
      bio: p.bio ? String(p.bio).slice(0, 280) : null,
      city: p.city ? String(p.city).slice(0, 80) : null,
      country: String(country || 'za').slice(0, 8).toLowerCase(),
      interests: interestsFromState(),
      is_listed: true
    };
  }

  async function upsertFromState() {
    if (!sb || !user || !online()) return;
    var row = localProfilePayload();
    row.id = user.id;
    var res = await sb.from('profiles').upsert(row, { onConflict: 'id' });
    if (res.error) { setStatus('Could not save profile to the cloud: ' + res.error.message, true); return; }
    var dob = avState() && state.profile && state.profile.dob;
    if (dob) {
      var priv = await sb.from('profile_private').upsert({ user_id: user.id, dob: dob }, { onConflict: 'user_id' });
      if (priv.error && !/18|check/i.test(priv.error.message || '')) {
        /* keep going; DOB check is enforced server-side */
      }
    }
    setStatus('Signed in as ' + (user.email || 'you') + '. This profile syncs across phones.');
  }

  async function pullProfile() {
    if (!sb || !user) return;
    var res = await sb.from('profiles').select('display_name, handle, bio, city, country, interests, avatar_path').eq('id', user.id).maybeSingle();
    if (res.error || !res.data) return;
    var d = res.data;
    state.profile = state.profile || {};
    if (d.display_name && d.display_name !== 'You') state.profile.name = d.display_name;
    if (d.handle) state.profile.handle = d.handle;
    if (d.bio) state.profile.bio = d.bio;
    if (d.city) state.profile.city = d.city;
    if (d.country) state.profile.country = d.country;
    if (Array.isArray(d.interests) && d.interests.length) state.profile.interests = d.interests;
    if (typeof save === 'function') save();
    if (typeof fillProfileForm === 'function') fillProfileForm();
    if (typeof renderProfilePhoto === 'function') renderProfilePhoto();
  }

  function sanitizeSearchTerm(term) {
    return String(term || '').replace(/[,()]/g, ' ').replace(/[%_\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  }

  function avatarPublicUrl(path) {
    if (!path || !sb) return '';
    var s = String(path);
    if (/^https?:\/\//i.test(s)) return s;
    try { return (sb.storage.from('avatars').getPublicUrl(s).data || {}).publicUrl || ''; } catch (e) { return ''; }
  }

  function mapDirectoryRow(r) {
    return {
      id: 'cloud:' + r.id,
      cloudId: r.id,
      name: nameById[r.id] || (nameById[r.id] = uniqueLocalName(r.id, r.display_name || 'Member')),
      handle: r.handle || '',
      bio: r.bio || '',
      city: r.city || '',
      country: r.country || '',
      interests: r.interests || [],
      photo: avatarPublicUrl(r.avatar_path),
      fromCloud: true
    };
  }

  async function searchDirectory(q, opts) {
    opts = opts || {};
    searchDirectory.lastError = null;
    if (!sb || !online()) return [];
    if (!user && !opts.allowGuest) return [];
    var limit = Math.max(1, Math.min(Number(opts.limit) || 40, 40));
    var fields = opts.fields || ['display_name', 'handle', 'city'];
    var query = sb.from('people_directory').select('id, display_name, handle, bio, city, country, interests, avatar_path').limit(limit);
    var term = sanitizeSearchTerm(q);
    if (term) {
      var parts = [];
      if (fields.indexOf('display_name') !== -1) parts.push('display_name.ilike.%' + term + '%');
      if (fields.indexOf('handle') !== -1) parts.push('handle.ilike.%' + term + '%');
      if (fields.indexOf('city') !== -1) parts.push('city.ilike.%' + term + '%');
      if (parts.length) query = query.or(parts.join(','));
    }
    var res = await query;
    if (res.error) {
      searchDirectory.lastError = res.error;
      return [];
    }
    var rows = (res.data || []).filter(function (r) { return !user || r.id !== user.id; }).map(mapDirectoryRow);
    if (!opts.skipCache) dirCache = rows;
    return rows;
  }

  async function ensureDm(peerId) {
    if (!sb || !user) return null;
    if (dmByPeer[peerId]) return dmByPeer[peerId];
    var res = await sb.rpc('create_or_get_dm', { other_id: peerId });
    if (res.error) { toast(res.error.message || 'Could not open chat'); return null; }
    var id = typeof res.data === 'string' ? res.data : (res.data && (res.data.id || res.data));
    if (id) {
      dmByPeer[peerId] = id;
      var nm = nameById[peerId] || (dirCache.filter(function (p) { return p.cloudId === peerId; })[0] || {}).name;
      if (nm) peerNameByConv[id] = nm;
    }
    return id || null;
  }

  async function sendToConversation(conversationId, text) {
    if (!sb || !user || !conversationId || !text) return;
    var res = await sb.from('messages').insert({ conversation_id: conversationId, sender_id: user.id, body: String(text).slice(0, 4000) }).select('id').maybeSingle();
    if (res.error) { toast(/row-level security/i.test(res.error.message || '') ? 'This member cannot receive your messages.' : (res.error.message || 'Message not sent')); return; }
    if (res.data && res.data.id) {
      seenMsg[res.data.id] = true;
      tagLocalSent(conversationId, text, res.data.id);
    }
  }

  async function rsvpCloud(localEvent, kind) {
    if (!sb || !user || !localEvent || !online()) return;
    var starts = localEvent.time || localEvent.startsAt || localEvent.date;
    var startsAt = starts ? new Date(starts).toISOString() : new Date(Date.now() + 86400000).toISOString();
    if (isNaN(Date.parse(startsAt))) startsAt = new Date(Date.now() + 86400000).toISOString();
    var row = {
      client_key: String(localEvent.id || localEvent.clientKey || '').slice(0, 80),
      host_id: user.id,
      title: String(localEvent.title || localEvent.name || 'Event').slice(0, 80),
      description: localEvent.blurb || localEvent.description || null,
      venue_name: localEvent.venue || localEvent.place || localEvent.location || null,
      venue_city: localEvent.city || null,
      country: localEvent.country || null,
      starts_at: startsAt,
      lat: localEvent.lat || null,
      lon: localEvent.lon || null
    };
    if (!row.client_key) return;
    var ev = await sb.from('events').upsert(row, { onConflict: 'client_key' }).select('id').maybeSingle();
    if (ev.error || !ev.data) {
      // upsert on partial unique index may need a find-then-insert
      var found = await sb.from('events').select('id').eq('client_key', row.client_key).maybeSingle();
      if (!found.data) return;
      ev = found;
    }
    var status = kind === 'interested' ? 'interested' : 'going';
    var r = await sb.from('event_rsvps').upsert({ event_id: ev.data.id, user_id: user.id, status: status }, { onConflict: 'event_id,user_id' });
    if (r.error) toast(r.error.message || 'RSVP not synced');
  }

  async function checkInCloud(item) {
    if (!sb || !user || !item || !online()) return;
    var row = {
      user_id: user.id,
      place_name: String(item.placeName || 'Check-in').slice(0, 120),
      lat: item.lat == null ? null : Number(item.lat),
      lon: item.lon == null ? null : Number(item.lon)
    };
    var res = await sb.from('check_ins').insert(row);
    if (res.error) return;
    if (item.vibe || item.note) {
      await sb.from('vibe_checks').insert({
        user_id: user.id,
        mood: (item.vibe || '').toString().slice(0, 40),
        note: (item.note || '').toString().slice(0, 160)
      });
    }
  }

  function urlBase64ToUint8Array(base64String) {
    var padding = '='.repeat((4 - base64String.length % 4) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(base64);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function subscribePush() {
    if (!sb || !user) return;
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !CFG.vapidPublicKey) return;
    try {
      var reg = await navigator.serviceWorker.ready;
      var existing = await reg.pushManager.getSubscription();
      var sub = existing || await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(CFG.vapidPublicKey)
      });
      var json = sub.toJSON();
      if (!json || !json.endpoint || !json.keys) return;
      await sb.from('push_subscriptions').upsert({
        user_id: user.id,
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        user_agent: (navigator.userAgent || '').slice(0, 180)
      }, { onConflict: 'user_id,endpoint' });
    } catch (e) { /* permission denied or iOS limitations */ }
  }

  function dropChannels() {
    channels.forEach(function (ch) { try { sb && sb.removeChannel(ch); } catch (e) {} });
    channels = [];
  }

  function listenRealtime() {
    if (!sb || !user) return;
    dropChannels();
    var nch = sb.channel('notif-' + user.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + user.id }, function (payload) {
        var row = payload.new || {};
        toast(row.title || 'New notification');
        if (typeof notifyUser === 'function' && row.title) {
          try { notifyUser(row.title, { body: row.body || '', data: row.payload || {} }); } catch (e) {}
        }
      })
      .subscribe();
    channels.push(nch);
    var mch = sb.channel('msgs')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, function (payload) {
        var row = payload.new || {};
        if (!row.body || row.sender_id === user.id) return;
        ingestCloudMessage(row);
      })
      .subscribe();
    channels.push(mch);
  }

  function localThreadForConv(cid) {
    if (peerNameByConv[cid]) return { kind: 'dm', name: peerNameByConv[cid], list: (state.dms = state.dms || {}, state.dms[peerNameByConv[cid]] = state.dms[peerNameByConv[cid]] || []) };
    var gid = groupByConv[cid];
    if (!gid) Object.keys(convByLocalGroup).forEach(function (k) { if (convByLocalGroup[k] === cid) gid = k; });
    if (gid && typeof groupMessages === 'function') return { kind: 'grp', id: gid, list: groupMessages(gid) };
    return null;
  }

  function tagLocalSent(cid, text, msgId) {
    var th = localThreadForConv(cid);
    if (!th) return;
    for (var i = th.list.length - 1; i >= 0 && i >= th.list.length - 15; i--) {
      var m = th.list[i];
      if (m && m.from === 'me' && !m.cloudId && m.text === text) { m.cloudId = msgId; break; }
    }
    if (typeof save === 'function') save();
  }

  function pushCloudMessage(th, row) {
    if (!th || !row || !row.body) return false;
    if (th.list.some(function (m) { return m && m.cloudId === row.id; })) return false;
    var mine = row.sender_id === (user && user.id);
    var t = Date.parse(row.created_at) || Date.now();
    if (mine) {
      // a copy we sent from this phone before it had a cloud id
      for (var i = th.list.length - 1; i >= 0; i--) {
        var m = th.list[i];
        if (m && m.from === 'me' && !m.cloudId && m.text === row.body && Math.abs((m.time || 0) - t) < 10 * 60000) { m.cloudId = row.id; return false; }
      }
    }
    var who = mine ? (typeof myDisplayName === 'function' ? myDisplayName() : 'You') : (nameById[row.sender_id] || (th.kind === 'dm' ? th.name : 'Member'));
    var msg = { from: mine ? 'me' : 'them', sender: who, text: row.body, time: t, cloudId: row.id };
    if (th.kind === 'grp') msg.kind = 'text';
    th.list.push(msg);
    th.list.sort(function (a, b) { return (a.time || 0) - (b.time || 0); });
    return true;
  }

  function ingestCloudMessage(row) {
    if (!row || !row.body || seenMsg[row.id]) return;
    var th = localThreadForConv(row.conversation_id);
    if (!th || (row.sender_id && !nameById[row.sender_id])) { scheduleSync(); return; }
    seenMsg[row.id] = true;
    if (!pushCloudMessage(th, row)) return;
    if (typeof save === 'function') save();
    var open = th.kind === 'dm' ? state.currentChat === th.name : state.currentGroupId === th.id;
    if (open && typeof renderChat === 'function') { renderChat(); return; }
    var key = th.kind === 'dm' ? th.name : th.id;
    state.unread = state.unread || {};
    state.unread[key] = (state.unread[key] || 0) + 1;
    if (typeof updateUnreadBadge === 'function') updateUnreadBadge();
    if (typeof renderDMs === 'function') renderDMs();
    var title = th.kind === 'dm' ? th.name : ((typeof findGroup === 'function' && findGroup(th.id) || {}).name || 'Group');
    if (typeof notifyUser === 'function') {
      try { notifyUser(title, (th.kind === 'grp' ? (nameById[row.sender_id] || 'Member') + ': ' : '') + row.body, th.kind === 'dm' ? { screen: 'messages', chat: th.name, tag: 'dm-' + th.name } : { screen: 'messages', groupId: th.id, tag: 'g-' + th.id }); } catch (e) {}
    }
  }

  function scheduleSync() {
    if (syncTimer) return;
    syncTimer = setTimeout(function () { syncTimer = null; syncConversations(); }, 600);
  }

  function uniqueLocalName(id, displayName) {
    var base = String(displayName || 'Member').slice(0, 40);
    var clash = false;
    if (typeof SAMPLE_NAMES !== 'undefined' && SAMPLE_NAMES.indexOf(base) !== -1) clash = true;
    Object.keys(nameById).forEach(function (k) { if (k !== id && nameById[k] === base) clash = true; });
    return clash ? base + ' ·' + String(id).slice(0, 4) : base;
  }

  async function syncConversations() {
    if (!sb || !user || !online() || !avState()) return;
    var mine = await sb.from('conversation_members').select('conversation_id').eq('user_id', user.id);
    if (mine.error || !mine.data || !mine.data.length) return;
    var ids = mine.data.map(function (r) { return r.conversation_id; });
    var convs = await sb.from('conversations').select('id, kind, title, created_at').in('id', ids);
    var mem = await sb.from('conversation_members').select('conversation_id, user_id').in('conversation_id', ids);
    if (convs.error || mem.error) return;
    var others = {};
    (mem.data || []).forEach(function (m) { if (m.user_id !== user.id) others[m.user_id] = true; });
    var otherIds = Object.keys(others);
    if (otherIds.length) {
      var profs = await sb.from('profiles').select('id, display_name, handle, bio, city, country, interests').in('id', otherIds);
      var people = [];
      (profs.data || []).forEach(function (r) {
        if (!nameById[r.id]) nameById[r.id] = uniqueLocalName(r.id, r.display_name);
        people.push({ id: 'cloud:' + r.id, cloudId: r.id, name: nameById[r.id], handle: r.handle || '', bio: r.bio || '', city: r.city || '', country: r.country || '', interests: r.interests || [], fromCloud: true });
      });
      otherIds.forEach(function (id) { if (!nameById[id]) nameById[id] = uniqueLocalName(id, 'Member'); });
      mergeCloudPeople(people);
    }
    state.dms = state.dms || {};
    state.groups = state.groups || [];
    (convs.data || []).forEach(function (c) {
      var members = (mem.data || []).filter(function (m) { return m.conversation_id === c.id && m.user_id !== user.id; }).map(function (m) { return m.user_id; });
      if (c.kind === 'dm') {
        var other = members[0];
        if (!other) return;
        var nm = nameById[other];
        dmByPeer[other] = c.id;
        peerNameByConv[c.id] = nm;
        if (!state.dms[nm]) state.dms[nm] = [];
      } else {
        var gid = groupByConv[c.id];
        if (!gid) Object.keys(convByLocalGroup).forEach(function (k) { if (convByLocalGroup[k] === c.id) gid = k; });
        if (!gid) {
          var g = state.groups.filter(function (x) { return x && x.cloudId === c.id; })[0];
          if (!g) {
            g = { id: 'g_c' + c.id.replace(/-/g, '').slice(0, 12), name: (c.title || 'Group').slice(0, 40), emoji: '👥', photo: '', members: members.map(function (id) { return nameById[id]; }), muted: false, created: Date.parse(c.created_at) || Date.now(), cloudId: c.id };
            state.groups.unshift(g);
          }
          gid = g.id;
        }
        groupByConv[c.id] = gid;
        convByLocalGroup[gid] = c.id;
        var lg = typeof findGroup === 'function' ? findGroup(gid) : null;
        if (lg) lg.cloudId = c.id;
      }
    });
    var msgs = await sb.from('messages').select('id, conversation_id, sender_id, body, created_at').in('conversation_id', ids).order('created_at', { ascending: false }).limit(400);
    var added = 0;
    (msgs.data || []).slice().reverse().forEach(function (row) {
      seenMsg[row.id] = true;
      if (pushCloudMessage(localThreadForConv(row.conversation_id), row)) added++;
    });
    if (typeof save === 'function') save();
    if (typeof renderDMs === 'function') renderDMs();
    if (typeof updateUnreadBadge === 'function') updateUnreadBadge();
    if (added && typeof renderChat === 'function' && (state.currentChat || state.currentGroupId)) renderChat();
  }


  /* ---- Cloud feed: posts, likes and comments shared between accounts ---- */
  var POST_BUCKET = 'post-images';
  var feedTimer = null, feedBusy = false, lastFeedPull = 0;
  function postPublicUrl(path) {
    if (!path) return '';
    try { return sb.storage.from(POST_BUCKET).getPublicUrl(path).data.publicUrl; } catch (e) { return ''; }
  }
  function findPost(id) {
    return ((avState() && state.posts) || []).filter(function (x) { return String(x.id) === String(id); })[0] || null;
  }
  function dataUrlToBlob(dataUrl) {
    var parts = String(dataUrl).split(',');
    var mime = (parts[0].match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
    var bin = atob(parts[1] || '');
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  function localNameFor(id, displayName) {
    if (user && id === user.id) return (typeof myDisplayName === 'function' ? myDisplayName() : 'You');
    if (!nameById[id]) nameById[id] = uniqueLocalName(id, displayName);
    return nameById[id];
  }
  async function uploadPost(post) {
    if (!sb || !user || !post || post.cloudId || post._uploading) return;
    post._uploading = true;
    try {
      var imagePath = null;
      var pend = (window.__avPending && window.__avPending[String(post.id)]) || null;   // carousel photos kept in memory only
      var coverData = (pend && pend[0] && pend[0].dataUrl) || post.photo;
      if (coverData && /^data:image\//.test(coverData)) {
        imagePath = user.id + '/' + String(post.id).replace(/[^\w-]/g, '') + '.jpg';
        var up = await sb.storage.from(POST_BUCKET).upload(imagePath, dataUrlToBlob(coverData), { contentType: 'image/jpeg', upsert: true });
        if (up.error) throw up.error;
      }
      var row = {
        author_id: user.id,
        body: String(post.caption || '').slice(0, 2000),
        image_path: imagePath,
        location: post.location ? String(post.location).slice(0, 80) : null,
        city: post.location ? String(post.location).slice(0, 80) : null,
        country: (typeof countryId === 'function' ? countryId() : null),
        tags: (post.tags || []).slice(0, 12).map(function (t) { return String(t).slice(0, 40); }),
        client_id: String(post.id)
      };
      var res = await sb.from('posts').upsert(row, { onConflict: 'author_id,client_id' }).select('id').maybeSingle();
      if (res.error) throw res.error;
      post.cloudId = res.data && res.data.id;
      if (pend && pend.length > 1 && post.cloudId && imagePath) {
        var base = user.id + '/' + String(post.id).replace(/[^\w-]/g, '');
        var mrows = [{ post_id: post.cloudId, author_id: user.id, path: imagePath, position: 0, width: pend[0].w || null, height: pend[0].h || null }];
        for (var mi = 1; mi < Math.min(pend.length, 10); mi++) {
          var mp = base + '-m' + mi + '.jpg';
          var mu = await sb.storage.from(POST_BUCKET).upload(mp, dataUrlToBlob(pend[mi].dataUrl), { contentType: 'image/jpeg', upsert: true });
          if (mu.error) throw mu.error;
          mrows.push({ post_id: post.cloudId, author_id: user.id, path: mp, position: mi, width: pend[mi].w || null, height: pend[mi].h || null });
        }
        await sb.from('post_media').delete().eq('post_id', post.cloudId);
        var mr = await sb.from('post_media').insert(mrows);
        if (mr.error) throw mr.error;
        post.media = mrows.map(function (r) { return postPublicUrl(r.path); });
      }
      if (window.__avPending) delete window.__avPending[String(post.id)];
      if (imagePath) post.photo = postPublicUrl(imagePath);
      post.authorId = user.id;
      if (typeof save === 'function') save();
      if (typeof render === 'function') render();
    } catch (e) {
      toast('Posted on this phone. Cloud sync will retry: ' + ((e && e.message) || e));
    } finally {
      post._uploading = false;
    }
  }
  async function pullFeed(force) {
    if (!sb || !user || !avState() || feedBusy || !online()) return;
    if (!force && Date.now() - lastFeedPull < 15000) return;
    feedBusy = true;
    try {
      var r = await sb.from('posts').select('id, author_id, author_name, body, image_path, location, city, tags, client_id, created_at').order('created_at', { ascending: false }).limit(100);
      if (r.error) throw r.error;
      var rows = r.data || [];
      var ids = rows.map(function (x) { return x.id; });
      var likes = { data: [] }, comments = { data: [] };
      if (ids.length) {
        likes = await sb.from('post_likes').select('post_id, user_id').in('post_id', ids);
        comments = await sb.from('post_comments').select('id, post_id, author_id, author_name, body, created_at').in('post_id', ids).order('created_at', { ascending: true }).limit(2000);
      }
      var mediaBy = {};
      if (ids.length) {
        var pmr = await sb.from('post_media').select('post_id, path, position').in('post_id', ids).order('position', { ascending: true });
        (pmr.data || []).forEach(function (m) { (mediaBy[m.post_id] = mediaBy[m.post_id] || []).push(postPublicUrl(m.path)); });
      }
      var likeCount = {}, likedByMe = {}, byPost = {};
      (likes.data || []).forEach(function (l) { likeCount[l.post_id] = (likeCount[l.post_id] || 0) + 1; if (l.user_id === user.id) likedByMe[l.post_id] = true; });
      (comments.data || []).forEach(function (c) { (byPost[c.post_id] = byPost[c.post_id] || []).push(c); });
      var people = [];
      var keep = {};
      state.posts = state.posts || [];
      rows.forEach(function (row) {
        var mine = row.author_id === user.id;
        var name = localNameFor(row.author_id, row.author_name);
        if (!mine) people.push({ id: 'cloud:' + row.author_id, cloudId: row.author_id, name: name, fromCloud: true, postOnly: true, city: row.city || '' });
        var local = state.posts.filter(function (p) { return p && (p.cloudId === row.id || (mine && p.mine && String(p.id) === String(row.client_id))); })[0];
        var cmts = (byPost[row.id] || []).map(function (c) {
          var cm = c.author_id === user.id;
          if (!cm) people.push({ id: 'cloud:' + c.author_id, cloudId: c.author_id, name: localNameFor(c.author_id, c.author_name), fromCloud: true, postOnly: true });
          return { id: 'cc_' + c.id, cloudId: c.id, user: localNameFor(c.author_id, c.author_name), authorId: c.author_id, text: c.body, time: Date.parse(c.created_at) || Date.now(), mine: cm };
        });
        var pendingLocal = local ? (local.comments || []).filter(function (c) { return c && !c.cloudId && c.mine; }) : [];
        var fields = {
          cloudId: row.id, authorId: row.author_id, user: name, caption: row.body || '', location: row.location || row.city || '',
          tags: row.tags || [], photo: row.image_path ? postPublicUrl(row.image_path) : (local && local.photo) || '',
          time: Date.parse(row.created_at) || Date.now(), likes: likeCount[row.id] || 0, liked: !!likedByMe[row.id],
          comments: cmts.concat(pendingLocal), mine: mine, fromCloud: true,
          media: (mediaBy[row.id] && mediaBy[row.id].length > 1) ? mediaBy[row.id] : null
        };
        if (local) { Object.assign(local, fields); keep[local.id] = true; }
        else { var p = Object.assign({ id: 'c:' + row.id }, fields); state.posts.push(p); keep[p.id] = true; }
      });
      // drop cloud posts that were deleted or are now hidden (blocks); keep local-only posts and samples
      state.posts = state.posts.filter(function (p) { return !p || !p.cloudId || keep[p.id]; });
      mergeCloudPeople(people);
      // own posts made before signing in or while offline
      state.posts.filter(function (p) { return p && p.mine && !p.cloudId && !p.shared; }).forEach(function (p) { uploadPost(p); });
      state.posts.forEach(function (p) {
        if (!p || !p.cloudId) return;
        (p.comments || []).forEach(function (c) { if (c && c.mine && !c.cloudId) uploadComment(p, c); });
      });
      lastFeedPull = Date.now();
      if (typeof save === 'function') save();
      if (typeof render === 'function') render();
    } catch (e) {
      /* offline or server busy: keep what we have */
    } finally {
      feedBusy = false;
    }
  }
  function startFeedTimer() {
    if (feedTimer) clearInterval(feedTimer);
    feedTimer = setInterval(function () { if (document.visibilityState !== 'hidden') pullFeed(false); }, 45000);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') pullFeed(false); });

  async function uploadComment(post, c) {
    if (!sb || !user || !post || !post.cloudId || !c || c.cloudId || c._uploading) return;
    c._uploading = true;
    var r = await sb.from('post_comments').insert({ post_id: post.cloudId, author_id: user.id, body: String(c.text || '').slice(0, 500) }).select('id').maybeSingle();
    c._uploading = false;
    if (r.error) { toast('Comment saved on this phone; cloud said: ' + r.error.message); return; }
    c.cloudId = r.data && r.data.id;
    if (typeof save === 'function') save();
  }

  /* ---- Safety: reports, blocks, terms (App Store 1.2) ---- */
  function report(tgt, reason) {
    if (!sb || !user || !tgt) return false;
    var p = tgt.user ? findCloudPeer(tgt.user) : null;
    var type = tgt.source === 'chat' ? 'chat' : tgt.source === 'profile' ? 'profile' : tgt.source === 'group' ? 'group' : tgt.source === 'event' ? 'event' : 'post';
    var excerpt = null, ref = null;
    if (tgt.postId != null && tgt.postId !== '') {
      ref = 'post:' + tgt.postId;
      var post = (state.posts || []).filter(function (x) { return String(x.id) === String(tgt.postId); })[0];
      if (post) excerpt = String(post.caption || '').slice(0, 1000);
      if (post && post.cloudId) ref = 'post:' + post.cloudId;
      if (post && post.authorId && !p) p = { cloudId: post.authorId };
    } else if (type === 'chat' && tgt.user) {
      var th = (state.dms || {})[tgt.user] || [];
      excerpt = th.filter(function (m) { return m.from === 'them'; }).slice(-5).map(function (m) { return m.text; }).join('\n').slice(0, 1000) || null;
      if (p && dmByPeer[p.cloudId]) ref = 'conversation:' + dmByPeer[p.cloudId];
    }
    sb.from('content_reports').insert({
      reporter_id: user.id,
      reported_user_id: (p && p.cloudId) || null,
      reported_name: tgt.user ? String(tgt.user).slice(0, 80) : null,
      target_type: type,
      target_ref: ref,
      reason: String(reason || 'Other').slice(0, 80),
      excerpt: excerpt
    }).then(function (r) { if (r.error) toast('Report saved on this phone; the server did not accept it: ' + r.error.message); });
    return true;
  }

  function block(name) {
    var p = findCloudPeer(name);
    if (!sb || !user || !p || !p.cloudId) return;
    sb.from('user_blocks').upsert({ blocker_id: user.id, blocked_id: p.cloudId }, { onConflict: 'blocker_id,blocked_id' }).then(function (r) {
      if (r.error) toast('Blocked on this phone. Server: ' + r.error.message);
      else pullFeed(true);
    });
  }

  function unblock(name) {
    var p = findCloudPeer(name);
    if (!sb || !user || !p || !p.cloudId) return;
    sb.from('user_blocks').delete().eq('blocker_id', user.id).eq('blocked_id', p.cloudId).then(function () { pullFeed(true); });
  }

  async function pullBlocks() {
    if (!sb || !user || !avState()) return;
    var r = await sb.from('user_blocks').select('blocked_id').eq('blocker_id', user.id);
    if (r.error || !r.data || !r.data.length) return;
    var ids = r.data.map(function (x) { return x.blocked_id; });
    var profs = await sb.from('profiles').select('id, display_name').in('id', ids);
    var people = [];
    (profs.data || []).forEach(function (x) {
      if (!nameById[x.id]) nameById[x.id] = uniqueLocalName(x.id, x.display_name);
      people.push({ id: 'cloud:' + x.id, cloudId: x.id, name: nameById[x.id], fromCloud: true });
    });
    mergeCloudPeople(people);
    state.blocked = state.blocked || [];
    people.forEach(function (x) { if (state.blocked.indexOf(x.name) === -1) state.blocked.push(x.name); });
    if (typeof save === 'function') save();
    if (typeof renderBlocked === 'function') renderBlocked();
  }

  function recordTerms() {
    if (!sb || !user || !avState() || !state.termsAcceptedAt) return;
    sb.from('terms_acceptances').upsert({ user_id: user.id, terms_version: String(state.termsVersion || '2026-11'), accepted_at: new Date(state.termsAcceptedAt).toISOString() }, { onConflict: 'user_id' }).then(function () {});
  }

  // Members who joined before the Terms existed accept them once.
  function maybeAskTerms() {
    if (!avState() || !state.ageVerified || state.termsAcceptedAt || document.getElementById('avTermsGate')) return;
    var wrap = document.createElement('div');
    wrap.id = 'avTermsGate';
    wrap.className = 'overlay modal-overlay';
    wrap.style.zIndex = '120';
    wrap.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true" aria-label="Terms of Use"><h3>Community rules</h3>' +
      '<p class="legal">Afro Vibe has zero tolerance for abusive, hateful, sexual or otherwise objectionable content and users. Report or block anyone from their post, profile or chat; our safety team reviews reports within 24 hours and removes content and accounts that break the rules.</p>' +
      '<p class="legal">Read the <a href="https://afro-vibe.deed.page/terms.html" data-terms-link target="_blank" rel="noopener">Terms of Use</a> and <a href="https://afro-vibe.deed.page/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</p>' +
      '<button type="button" id="avTermsAgree" style="width:100%;">I agree</button></div>';
    document.body.appendChild(wrap);
    document.getElementById('avTermsAgree').onclick = function () {
      state.termsAcceptedAt = Date.now();
      state.termsVersion = '2026-11';
      if (typeof save === 'function') save();
      recordTerms();
      wrap.parentNode.removeChild(wrap);
    };
  }

  /* ---- Account deletion (App Store 5.1.1(v)) and password sign-in (review / existing accounts) ---- */
  function addAccountControls() {
    var signed = document.getElementById('meCloudSigned');
    if (signed && !document.getElementById('avDeleteAcct')) {
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'avDeleteAcct'; b.className = 'secondary';
      b.style.cssText = 'margin-top:8px;width:100%;color:#f87171;border-color:#7f1d1d';
      b.textContent = 'Delete my account';
      b.onclick = deleteAccount;
      signed.appendChild(b);
      var hint = document.createElement('p');
      hint.className = 'legal'; hint.style.margin = '6px 0 0';
      hint.textContent = 'Deletes your account, profile, chats, RSVPs, check-ins and SOS history from our servers straight away.';
      signed.appendChild(hint);
    }
    [['signupCloud', 'signupEmail', 'otpStatus'], ['meCloudGuest', 'meEmail', 'meOtpStatus']].forEach(function (cfg) {
      var box = document.getElementById(cfg[0]);
      if (!box || box.querySelector('.av-pw')) return;
      var d = document.createElement('div');
      d.className = 'av-pw';
      d.innerHTML = '<button type="button" class="text-link av-pw-toggle" style="margin:8px 0 0;font-size:0.85rem;">Have a password? Sign in with it</button>' +
        '<div class="av-pw-row hidden" style="margin-top:8px;"><label class="legal" for="' + cfg[0] + 'Pw">Password</label>' +
        '<input id="' + cfg[0] + 'Pw" type="password" autocomplete="current-password" maxlength="72" placeholder="Password">' +
        '<button type="button" class="av-pw-go" style="margin-top:6px;">Sign in</button></div>';
      var status = document.getElementById(cfg[2]);
      if (status && status.parentNode === box) box.insertBefore(d, status); else box.appendChild(d);
      d.querySelector('.av-pw-toggle').onclick = function () { d.querySelector('.av-pw-row').classList.toggle('hidden'); };
      d.querySelector('.av-pw-go').onclick = function () {
        var email = String((document.getElementById(cfg[1]) || {}).value || '').trim().toLowerCase();
        var pw = String((document.getElementById(cfg[0] + 'Pw') || {}).value || '');
        signInWithPassword(email, pw, status);
      };
    });
  }

  async function signInWithPassword(email, pw, statusNode) {
    if (!sb) { toast('Cloud is not ready yet.'); return; }
    if (!email || email.indexOf('@') < 1 || !pw) { toast('Enter your email and password'); return; }
    var res = await sb.auth.signInWithPassword({ email: email, password: pw });
    if (res.error) {
      if (statusNode) { statusNode.textContent = res.error.message; statusNode.classList.remove('hidden'); }
      toast(res.error.message);
      return;
    }
    if (statusNode) { statusNode.textContent = 'Signed in as ' + email + '.' + (avState() && !state.ageVerified ? '' : ''); statusNode.classList.remove('hidden'); }
    toast('Signed in');
  }

  async function deleteAccount() {
    if (!sb || !user) return;
    try {
      if (localStorage.getItem('av_native_sos_session')) { toast('End your active SOS first.'); return; }
    } catch (e) {}
    if (!window.confirm('Delete your Afro Vibe account? Your profile, posts and photos, likes, comments, chats, event RSVPs, check-ins, reports and SOS history are removed from our servers. This cannot be undone.')) return;
    for (var bi = 0, buckets = ['post-images', 'avatars', 'story-images']; bi < buckets.length; bi++) {
      try {
        var ls = await sb.storage.from(buckets[bi]).list(user.id, { limit: 1000 });
        var paths = (ls.data || []).map(function (f) { return user.id + '/' + f.name; });
        if (paths.length) await sb.storage.from(buckets[bi]).remove(paths);
      } catch (e) {}
    }
    var r = await sb.rpc('delete_my_account');
    if (r.error) { toast('Could not delete: ' + r.error.message); return; }
    // the auth user no longer exists, so a server sign-out would 403 - just drop the local session
    try { if (sb.auth.stopAutoRefresh) sb.auth.stopAutoRefresh(); } catch (e) {}
    try {
      Object.keys(localStorage).forEach(function (k) { if (/afro|mzansi|av_|^sb-/i.test(k)) localStorage.removeItem(k); });
    } catch (e) {}
    alert('Your account was deleted.');
    location.reload();
  }

  async function onSignedIn(sessUser) {
    user = sessUser;
    window.avCloud.user = user;
    window.avCloud.ready = true;
    try { window.dispatchEvent(new CustomEvent('avcloud:signedin')); } catch (e) {}
    try { if (window.avWelcome) avWelcome.onSignedIn(); } catch (e) {}
    setStatus('Signed in as ' + (user.email || 'you') + '. This profile syncs across phones.');
    // Pull first so signing in on a new phone never overwrites the saved cloud profile with an empty local one
    await pullProfile();
    await upsertFromState();
    recordTerms();
    listenRealtime();
    pullBlocks().then(syncConversations).catch(function () {});
    pullFeed(true);
    startFeedTimer();
    subscribePush();
    searchDirectory('').then(function () {
      if (typeof renderPeopleSearch === 'function') renderPeopleSearch();
    });
  }

  function onSignedOut() {
    user = null;
    window.avCloud.user = null;
    try { window.dispatchEvent(new CustomEvent('avcloud:signedout')); } catch (e) {}
    dropChannels();
    if (feedTimer) { clearInterval(feedTimer); feedTimer = null; }
    setStatus('On this device only. Sign in with an email code to sync across phones.');
  }

  function isNative() { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); }
  function redirectUrl() {
    // Native apps: the email link lands on afrovibe.co/auth-callback.html, which hands the session to the app (afrovibe://auth)
    return isNative() ? 'https://afrovibe.co/auth-callback.html' : (location.origin + '/app/');
  }

  function friendlyAuthError(err, ctx) {
    var m = String((err && err.message) || err || '');
    var code = String((err && (err.code || err.error_code)) || '');
    var wait = 0;
    var w = m.match(/after (\d+) seconds?/i);
    if (w) wait = parseInt(w[1], 10);
    if (w || code === 'over_request_rate_limit') return { message: 'Please wait ' + (wait || 60) + ' seconds before asking for another code.', wait: wait || 60 };
    if (code === 'over_email_send_rate_limit' || /email rate limit/i.test(m)) return { message: 'We have sent a lot of emails just now. Please wait a few minutes and try again.', wait: 0 };
    if (ctx === 'verify' && (code === 'otp_expired' || /expired|invalid|token/i.test(m))) return { message: 'That code is wrong or has expired. Check the newest email, or tap Resend code.', wait: 0 };
    if (code === 'email_address_invalid' || /email.*(invalid|valid)|invalid.*email/i.test(m)) return { message: 'That email address does not look right. Please check it.', wait: 0 };
    if (/failed to fetch|network|load failed|timeout/i.test(m)) return { message: 'No connection. Check your internet and try again.', wait: 0 };
    if (/sending|smtp|unexpected_failure|500|502|503/i.test(m + code)) return { message: 'We could not send the email right now. Please try again in a minute.', wait: 0 };
    if (code === 'signup_disabled') return { message: 'Sign-ups are paused right now. Please try again later.', wait: 0 };
    return { message: ctx === 'verify' ? 'That code did not work. Please try again.' : 'Something went wrong. Please try again.', wait: 0 };
  }

  async function sendOtp(email, source) {
    if (!sb) { toast('Cloud is not ready yet.'); return { ok: false, message: 'Loading… try again in a moment.' }; }
    email = String(email || '').trim().toLowerCase();
    if (!email || email.indexOf('@') < 1) { toast('Enter a valid email'); return { ok: false, message: 'Enter a valid email address, like you@email.com.' }; }
    pendingOtpEmail = email;
    var data = {};
    var p = (avState() && state.profile) || {};
    if (p.name && p.name !== 'You') data.display_name = String(p.name).slice(0, 40);
    var res;
    try {
      res = await sb.auth.signInWithOtp({
        email: email,
        options: { shouldCreateUser: true, emailRedirectTo: redirectUrl(), data: data }
      });
    } catch (e) { res = { error: e }; }
    var legacy = source !== 'welcome';
    var st = legacy ? document.getElementById(source === 'me' ? 'meOtpStatus' : 'otpStatus') : null;
    var row = legacy ? document.getElementById(source === 'me' ? 'meOtpRow' : 'otpRow') : null;
    if (res.error) {
      var fe = friendlyAuthError(res.error, 'send');
      if (st) { st.textContent = fe.message; st.classList.remove('hidden'); }
      if (legacy) toast(fe.message);
      return { ok: false, message: fe.message, wait: fe.wait };
    }
    if (row) row.classList.remove('hidden');
    if (st) { st.textContent = 'We emailed an 8-digit code to ' + email + '. Type it below, or tap the link in the email on this phone. Check spam too.'; st.classList.remove('hidden'); }
    if (legacy) toast('Check your email: ' + email);
    return { ok: true };
  }

  async function verifyOtp(email, token, source) {
    if (!sb) return { ok: false, message: 'Loading… try again in a moment.' };
    email = String(email || pendingOtpEmail || '').trim().toLowerCase();
    token = String(token || '').replace(/\s+/g, '');
    if (!email || !token) { toast('Enter the email and the code'); return { ok: false, message: 'Enter the code from the email.' }; }
    var res;
    try { res = await sb.auth.verifyOtp({ email: email, token: token, type: 'email' }); } catch (e) { res = { error: e }; }
    var legacy = source !== 'welcome';
    var st = legacy ? document.getElementById(source === 'me' ? 'meOtpStatus' : 'otpStatus') : null;
    if (res.error) {
      var fe = friendlyAuthError(res.error, 'verify');
      if (st) { st.textContent = fe.message; st.classList.remove('hidden'); }
      if (legacy) toast(fe.message);
      return { ok: false, message: fe.message };
    }
    if (res.data && res.data.user) await onSignedIn(res.data.user);
    if (st) { st.textContent = 'Signed in.'; st.classList.remove('hidden'); }
    if (legacy) toast('Signed in');
    return { ok: true };
  }

  // Apple / Google: buttons only appear once the provider is switched on in Supabase
  async function providers() {
    try {
      var r = await fetch(CFG.url + '/auth/v1/settings', { headers: { apikey: CFG.anonKey } });
      var j = await r.json();
      var x = (j && j.external) || {};
      return { apple: !!x.apple, google: !!x.google };
    } catch (e) { return { apple: false, google: false }; }
  }

  async function oauth(provider) {
    if (!sb) return { ok: false, message: 'Loading… try again in a moment.' };
    var native = isNative();
    var res;
    try {
      res = await sb.auth.signInWithOAuth({ provider: provider, options: { redirectTo: redirectUrl(), skipBrowserRedirect: native } });
    } catch (e) { res = { error: e }; }
    if (res.error) return { ok: false, message: 'Could not start sign-in. Try the email code instead.' };
    if (native && res.data && res.data.url) {
      var B = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Browser;
      if (B && B.open) B.open({ url: res.data.url }); else location.href = res.data.url;
    }
    return { ok: true };
  }

  async function signOut() {
    if (sb) await sb.auth.signOut();
    onSignedOut();
    toast('Signed out. This device still has your local profile.');
  }

  function wrapFns() {
    if (typeof finishSignup === 'function' && !finishSignup._avCloud) {
      var _fin = finishSignup;
      finishSignup = function (skip) {
        _fin(skip);
        if (!skip && user) { upsertFromState(); recordTerms(); }
      };
      finishSignup._avCloud = true;
    }
    if (typeof saveProfile === 'function' && !saveProfile._avCloud) {
      var _sp = saveProfile;
      saveProfile = function () {
        _sp();
        if (user) upsertFromState();
      };
      saveProfile._avCloud = true;
    }
    if (typeof sendMessage === 'function' && !sendMessage._avCloud) {
      var _sm = sendMessage;
      sendMessage = function () {
        var input = document.getElementById('messageInput');
        var text = input ? String(input.value || '').trim() : '';
        var peer = avState() && state.currentChat;
        var gid = avState() && state.currentGroupId;
        _sm();
        if (!user || !text) return;
        if (gid && convByLocalGroup[gid]) sendToConversation(convByLocalGroup[gid], text);
        else if (peer) {
          var p = findCloudPeer(peer);
          if (p && p.cloudId) {
            ensureDm(p.cloudId).then(function (cid) { if (cid) { peerNameByConv[cid] = peer; sendToConversation(cid, text); } });
          }
        }
      };
      sendMessage._avCloud = true;
    }
    if (typeof publishPost === 'function' && !publishPost._avCloud) {
      var _pp = publishPost;
      publishPost = function () {
        var before = avState() && state.posts && state.posts[0];
        _pp();
        var post = avState() && state.posts && state.posts[0];
        if (user && post && post !== before && post.mine && !post.cloudId) {
          if (window.__avPostMedia && window.__avPostMedia.length) { (window.__avPending = window.__avPending || {})[String(post.id)] = window.__avPostMedia; }
          uploadPost(post);
        }
      };
      publishPost._avCloud = true;
    }
    if (typeof toggleLike === 'function' && !toggleLike._avCloud) {
      var _tl = toggleLike;
      toggleLike = function (id) {
        _tl(id);
        var post = findPost(id);
        if (!user || !post || !post.cloudId) return;
        var q = post.liked
          ? sb.from('post_likes').upsert({ post_id: post.cloudId, user_id: user.id }, { onConflict: 'post_id,user_id', ignoreDuplicates: true })
          : sb.from('post_likes').delete().eq('post_id', post.cloudId).eq('user_id', user.id);
        q.then(function (r) { if (r.error) toast('Like not synced: ' + r.error.message); });
      };
      toggleLike._avCloud = true;
    }
    if (typeof addComment === 'function' && !addComment._avCloud) {
      var _ac = addComment;
      addComment = function (id) {
        var post = findPost(id);
        var n = post && post.comments ? post.comments.length : 0;
        _ac(id);
        post = findPost(id);
        if (!user || !post || !post.cloudId || !post.comments || post.comments.length <= n) return;
        uploadComment(post, post.comments[post.comments.length - 1]);
      };
      addComment._avCloud = true;
    }
    if (typeof deleteComment === 'function' && !deleteComment._avCloud) {
      var _dc = deleteComment;
      deleteComment = function (postId, commentId) {
        var c = _dc(postId, commentId);
        if (user && c && c.cloudId) sb.from('post_comments').delete().eq('id', c.cloudId).then(function (r) { if (r.error) toast('Comment not removed from cloud: ' + r.error.message); });
        return c;
      };
      deleteComment._avCloud = true;
    }
    if (typeof deletePost === 'function' && !deletePost._avCloud) {
      var _dp = deletePost;
      deletePost = function (id) {
        var post = findPost(id);
        _dp(id);
        if (!user || !post || !post.cloudId || findPost(id)) return;
        sb.from('posts').delete().eq('id', post.cloudId).eq('author_id', user.id).then(function (r) {
          if (r.error) { toast('Post not removed from cloud: ' + r.error.message); return; }
          var path = user.id + '/' + String(post.id).replace(/[^\w-]/g, '') + '.jpg';
          if (post.photo && post.photo.indexOf('/' + POST_BUCKET + '/') !== -1) sb.storage.from(POST_BUCKET).remove([path]).then(function () {});
        });
      };
      deletePost._avCloud = true;
    }
    if (typeof startChat === 'function' && !startChat._avCloud) {
      var _sc = startChat;
      startChat = function (name) {
        _sc(name);
        var p = findCloudPeer(name);
        if (user && p && p.cloudId) ensureDm(p.cloudId).then(function (cid) { if (cid) peerNameByConv[cid] = name; });
      };
      startChat._avCloud = true;
    }
    if (typeof rsvpEvent === 'function' && !rsvpEvent._avCloud) {
      var _rs = rsvpEvent;
      rsvpEvent = function (id, kind) {
        _rs(id, kind);
        if (!user) return;
        var ev = null;
        if (typeof findEvent === 'function') ev = findEvent(id);
        if (!ev && avState() && Array.isArray(state.events)) {
          ev = state.events.filter(function (e) { return e.id === id; })[0];
        }
        if (ev) rsvpCloud(ev, kind);
      };
      rsvpEvent._avCloud = true;
    }
    if (typeof confirmCheckIn === 'function' && !confirmCheckIn._avCloud) {
      var _ci = confirmCheckIn;
      confirmCheckIn = function () {
        _ci();
        if (!user || !avState() || !state.checkIns || !state.checkIns[0]) return;
        checkInCloud(state.checkIns[0]);
      };
      confirmCheckIn._avCloud = true;
    }
    if (typeof createGroup === 'function' && !createGroup._avCloud) {
      var _cg = createGroup;
      createGroup = function () {
        var before = (avState() && state.groups && state.groups[0] && state.groups[0].id) || null;
        _cg();
        if (!user || !avState() || !state.groups || !state.groups[0]) return;
        var g = state.groups[0];
        if (g.id === before) return;
        var memberIds = (g.members || []).map(function (n) {
          var p = findCloudPeer(n);
          return p && p.cloudId;
        }).filter(Boolean);
        if (!memberIds.length) return;
        sb.rpc('create_group_chat', { group_title: g.name, member_ids: memberIds }).then(function (res) {
          if (res.error) return;
          var id = typeof res.data === 'string' ? res.data : (res.data && res.data.id);
          if (id) { convByLocalGroup[g.id] = id; groupByConv[id] = g.id; g.cloudId = id; if (typeof save === 'function') save(); }
        });
      };
      createGroup._avCloud = true;
    }
    if (typeof renderPeopleSearch === 'function' && !renderPeopleSearch._avCloud) {
      var _rp = renderPeopleSearch;
      renderPeopleSearch = function () {
        _rp();
        if (!user || !online()) return;
        var qEl = document.getElementById('searchInput');
        var q = qEl ? qEl.value : '';
        searchDirectory(q).then(function (list) {
          if (!list || !list.length) return;
          mergeCloudPeople(list);
          _rp();
        });
      };
      renderPeopleSearch._avCloud = true;
    }
    if (typeof onShowTab === 'function' && !onShowTab._avCloud) {
      var _ost = onShowTab;
      onShowTab = function (tab) {
        _ost(tab);
        if (tab === 'feed' && user) pullFeed(false);
        if (tab === 'profile') setStatus(user ? ('Signed in as ' + (user.email || 'you') + '. This profile syncs across phones.') : 'On this device only. Sign in with an email code to sync across phones.');
      };
      onShowTab._avCloud = true;
    }
  }

  function findCloudPeer(name) {
    if (!name) return null;
    if (avState() && Array.isArray(state.people)) {
      var hit = state.people.filter(function (p) { return p && (p.name === name || p.cloudId === name || p.id === name); })[0];
      if (hit) return hit;
    }
    return dirCache.filter(function (p) { return p.name === name || p.cloudId === name; })[0] || null;
  }

  function mergeCloudPeople(list) {
    if (!avState()) return;
    state.people = state.people || [];
    list.forEach(function (p) {
      var i = -1;
      state.people.forEach(function (e, idx) {
        if (e && (e.cloudId === p.cloudId || (e.name === p.name && e.fromCloud))) i = idx;
      });
      if (i >= 0) {
        var wasListed = !state.people[i].postOnly;
        state.people[i] = Object.assign({}, state.people[i], p);
        if (!p.postOnly || wasListed) delete state.people[i].postOnly;
      } else state.people.unshift(p);
    });
  }

  window.avCloud = {
    ready: false,
    user: null,
    sendOtp: sendOtp,
    verifyOtp: verifyOtp,
    signOut: signOut,
    upsertFromState: upsertFromState,
    searchDirectory: searchDirectory,
    get lastSearchError() { return searchDirectory.lastError || null; },
    mergePeople: mergeCloudPeople,
    report: report,
    block: block,
    unblock: unblock,
    oauth: oauth,
    providers: providers,
    syncConversations: syncConversations,
    pullFeed: pullFeed,
    init: init,
    client: function () { return sb; },
    peerFor: findCloudPeer,
    ensurePeer: function (row) { var p = mapDirectoryRow(row); mergeCloudPeople([p]); return p; },
    nameOf: function (id) { return nameById[id] || null; },
    sendText: function (peerId, text) { return ensureDm(peerId).then(function (cid) { if (cid) return sendToConversation(cid, text); }); }
  };

  async function init() {
    wrapFns();
    addAccountControls();
    setTimeout(maybeAskTerms, 1200);
    if (!online()) { setStatus('You are offline. Guest mode is using this device only.'); return; }
    try {
      await initClient();
    } catch (e) {
      setStatus('Cloud is unavailable. You can keep using this device.', true);
      return;
    }
    if (!sb) { setStatus('Cloud is unavailable. You can keep using this device.', true); return; }
    sb.auth.onAuthStateChange(function (event, session) {
      if (session && session.user) onSignedIn(session.user);
      else if (event === 'SIGNED_OUT') onSignedOut();
    });
    var sess = await sb.auth.getSession();
    if (sess && sess.data && sess.data.session && sess.data.session.user) {
      await onSignedIn(sess.data.session.user);
    } else {
      onSignedOut();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    setTimeout(init, 0);
  }
})();

