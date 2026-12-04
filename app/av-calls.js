/* Afro Vibe 1-to-1 voice and video calls.
   WebRTC peer to peer. Signalling goes through the call_signals table on Supabase Realtime (RLS: only members who share a DM,
   blocks respected both ways). Media never touches our servers. STUN only by default; add a TURN server by setting
   window.AV_ICE_SERVERS before this file loads (see docs). */
(function () {
  'use strict';
  var ICE = window.AV_ICE_SERVERS || [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  var RING_MS = 45000, CONNECT_MS = 30000;
  var sb = null, me = null, chan = null, call = null, seen = {}, pollT = null, ringT = null, ringCtx = null, ringOsc = null;

  function dbg(m) { try { (window.__avcLog = window.__avcLog || []).push(new Date().toISOString().slice(14, 23) + ' ' + m); if (window.__avcLog.length > 80) window.__avcLog.shift(); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m) { try { showToast(m); } catch (e) { /* ignore */ } }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var a = new Uint8Array(16); crypto.getRandomValues(a); a[6] = (a[6] & 15) | 64; a[8] = (a[8] & 63) | 128;
    var h = Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  /* ---------- UI ---------- */
  var CSS = '#avc{position:fixed;inset:0;z-index:100000;background:#0a0a10;color:#fff;display:none;flex-direction:column;font-family:inherit}' +
    '#avc.show{display:flex}' +
    '#avc .avc-remote{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#0a0a10}' +
    '#avc .avc-remote.off{visibility:hidden}' +
    '#avc .avc-local{position:absolute;top:calc(14px + env(safe-area-inset-top,0px));right:14px;width:96px;height:132px;object-fit:cover;border-radius:14px;border:2px solid rgba(255,255,255,.35);background:#000;z-index:2;transform:scaleX(-1)}' +
    '#avc .avc-local.back{transform:none}#avc .avc-local.off{display:none}' +
    '#avc .avc-top{position:relative;z-index:2;margin-top:calc(60px + env(safe-area-inset-top,0px));text-align:center;padding:0 24px;text-shadow:0 2px 12px rgba(0,0,0,.6)}' +
    '#avc .avc-av{width:112px;height:112px;border-radius:50%;margin:0 auto 14px;display:flex;align-items:center;justify-content:center;font-size:2.6rem;font-weight:800;background:linear-gradient(135deg,#7c3aed,#c4b5fd);box-shadow:0 0 0 0 rgba(167,139,250,.6)}' +
    '#avc.ringing .avc-av{animation:avcPulse 1.6s infinite}' +
    '@keyframes avcPulse{0%{box-shadow:0 0 0 0 rgba(167,139,250,.6)}100%{box-shadow:0 0 0 34px rgba(167,139,250,0)}}' +
    '#avc.video.live .avc-av{display:none}' +
    '#avc .avc-name{font-size:1.5rem;font-weight:800;margin:0}#avc .avc-status{margin:6px 0 0;opacity:.9;font-size:1rem}' +
    '#avc .avc-bar{position:relative;z-index:2;margin-top:auto;display:flex;flex-wrap:wrap;justify-content:center;gap:16px;padding:20px 16px calc(28px + env(safe-area-inset-bottom,0px));background:linear-gradient(transparent,rgba(0,0,0,.55))}' +
    '#avc .avc-b{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:.72rem;font-weight:700;color:#fff;background:none;border:0;padding:0;min-height:0;width:auto;box-shadow:none;cursor:pointer}' +
    '#avc .avc-b i{width:58px;height:58px;border-radius:50%;background:rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center;backdrop-filter:blur(8px)}' +
    '#avc .avc-b.on i{background:#fff;color:#111}#avc .avc-b.end i{background:#e5334b}#avc .avc-b.ok i{background:#22b573}' +
    '#avc .avc-b svg{width:26px;height:26px}#avc .hidden{display:none!important}' +
    '#msgHdrBtn{position:relative}';
  var ICON = {
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    micoff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M3 3l18 18"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/></svg>',
    camoff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3M3 3l18 18"/></svg>',
    flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><path d="M9.5 13.5a3 3 0 0 1 5-1.5M14.5 14.5a3 3 0 0 1-5 1.5"/></svg>',
    spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    end: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 9c-3.6 0-6.9 1.2-9.3 3.3-.5.5-.5 1.3 0 1.8l1.9 1.9c.4.4 1 .5 1.5.2l2.4-1.4c.3-.2.5-.5.5-.9v-2.1c1-.3 2-.4 3-.4s2 .1 3 .4v2.1c0 .4.2.7.5.9l2.4 1.4c.5.3 1.1.2 1.5-.2l1.9-1.9c.5-.5.5-1.3 0-1.8C18.900 10.200 15.600 9 12 9z"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.800a15 15 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.25 11 11 0 0 0 3.500.56 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.200.2 2.400.56 3.500a1 1 0 0 1-.25 1z"/></svg>'
  };
  function btn(id, cls, icon, label, act) {
    return '<button type="button" class="avc-b ' + cls + '" id="' + id + '" data-avc="' + act + '" aria-label="' + label + '"><i>' + icon + '</i><span>' + label + '</span></button>';
  }
  function buildUi() {
    if ($('avc')) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'avc'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Call');
    d.innerHTML = '<video class="avc-remote off" id="avcRemote" autoplay playsinline></video>' +
      '<video class="avc-local off" id="avcLocal" autoplay playsinline muted></video>' +
      '<div class="avc-top"><div class="avc-av" id="avcAv">?</div><h2 class="avc-name" id="avcName"></h2><p class="avc-status" id="avcStatus" aria-live="polite"></p></div>' +
      '<div class="avc-bar" id="avcBarIn">' + btn('avcDecline', 'end', ICON.end, 'Decline', 'decline') + btn('avcAccept', 'ok', ICON.ok, 'Accept', 'accept') + '</div>' +
      '<div class="avc-bar hidden" id="avcBarLive">' + btn('avcMute', '', ICON.mic, 'Mute', 'mute') + btn('avcCam', 'hidden', ICON.cam, 'Camera', 'cam') + btn('avcFlip', 'hidden', ICON.flip, 'Flip', 'flip') + btn('avcSpk', 'hidden', ICON.spk, 'Speaker', 'spk') + btn('avcEnd', 'end', ICON.end, 'End', 'end') + '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-avc]') : null;
      if (!b) return;
      var a = b.getAttribute('data-avc');
      if (a === 'accept') accept(); else if (a === 'decline') decline(); else if (a === 'end') hangup(true);
      else if (a === 'mute') toggleMute(); else if (a === 'cam') toggleCam(); else if (a === 'flip') flipCam(); else if (a === 'spk') toggleSpeaker();
    });
  }
  function ui(stateName, status) {
    buildUi();
    var d = $('avc'); if (!call) { d.classList.remove('show', 'ringing', 'live', 'video'); return; }
    d.classList.add('show');
    d.classList.toggle('video', call.media === 'video');
    d.classList.toggle('ringing', stateName === 'incoming' || stateName === 'outgoing');
    d.classList.toggle('live', stateName === 'live');
    $('avcName').textContent = call.peerName;
    $('avcAv').textContent = (call.peerName || '?').trim().charAt(0).toUpperCase();
    if (status != null) $('avcStatus').textContent = status;
    $('avcBarIn').classList.toggle('hidden', stateName !== 'incoming');
    $('avcBarLive').classList.toggle('hidden', stateName === 'incoming');
    $('avcCam').classList.toggle('hidden', call.media !== 'video');
    $('avcFlip').classList.toggle('hidden', call.media !== 'video');
    $('avcSpk').classList.toggle('hidden', !canPickSpeaker());
    $('avcAccept').querySelector('span').textContent = 'Accept';
    var lv = $('avcLocal'); lv.classList.toggle('off', !(call.media === 'video' && call.local && stateName !== 'incoming'));
    call.stage = stateName;
  }
  function setStatus(t) { var s = $('avcStatus'); if (s) s.textContent = t; }

  /* ---------- tones ---------- */
  function ringStart(incoming) {
    ringStop();
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ringCtx = ringCtx || new AC(); if (ringCtx.state === 'suspended') ringCtx.resume();
      var on = false;
      ringT = setInterval(function () {
        on = !on; if (ringOsc) { try { ringOsc.stop(); } catch (e) {} ringOsc = null; }
        if (!on) return;
        var o = ringCtx.createOscillator(), g = ringCtx.createGain();
        o.frequency.value = incoming ? 880 : 440; g.gain.value = incoming ? 0.12 : 0.06;
        o.connect(g); g.connect(ringCtx.destination); o.start(); ringOsc = o;
        if (incoming && navigator.vibrate) { try { navigator.vibrate(300); } catch (e) {} }
      }, 700);
    } catch (e) { /* audio blocked */ }
  }
  function ringStop() { if (ringT) { clearInterval(ringT); ringT = null; } if (ringOsc) { try { ringOsc.stop(); } catch (e) {} ringOsc = null; } }

  /* ---------- signalling ---------- */
  async function send(kind, payload, ctx) {
    ctx = ctx || call;
    if (!ctx || !sb || !me) return false;
    var row = { call_id: ctx.id, from_id: me.id, to_id: ctx.peerId, kind: kind, media: ctx.media, payload: payload || null };
    var r = await sb.from('call_signals').insert(row);
    if (r.error) { if (kind === 'invite') toast('You can only call members you already chat with, and not anyone who blocked you.'); return false; }
    return true;
  }
  var iceBuf = [], iceT = null;
  function queueIce(c) {
    iceBuf.push(c);
    if (!iceT) iceT = setTimeout(function () { iceT = null; var b = iceBuf; iceBuf = []; if (b.length) send('ice', { c: b }); }, 200);
  }
  function startPoll() {
    stopPoll();
    pollT = setInterval(async function () {
      if (!call || !sb || !me) return;
      var r = await sb.from('call_signals').select('*').eq('to_id', me.id).eq('call_id', call.id).order('id', { ascending: true }).limit(60);
      if (r.data) r.data.forEach(handle);
    }, 3000);
  }
  function stopPoll() { if (pollT) { clearInterval(pollT); pollT = null; } }

  function peerNameFor(id) {
    var n = window.avCloud && avCloud.nameOf && avCloud.nameOf(id);
    return n || null;
  }

  async function handle(sig) {
    if (!sig || seen[sig.id]) return; seen[sig.id] = true;
    dbg('sig ' + sig.kind + ' ' + String(sig.call_id).slice(0, 4) + ' cur=' + (call ? String(call.id).slice(0, 4) : '-'));
    if (!me || sig.to_id !== me.id) return;
    if (sig.kind === 'invite') {
      if (Date.now() - Date.parse(sig.created_at) > 50000) return;
      if (call) { // already in a call
        await send('busy', null, { id: sig.call_id, peerId: sig.from_id, media: sig.media }); return;
      }
      var name = peerNameFor(sig.from_id);
      if (!name) {
        try { var pr = await sb.from('people_directory').select('display_name').eq('id', sig.from_id).maybeSingle(); name = pr && pr.data && pr.data.display_name; } catch (e) {}
      }
      name = name || 'Afro Vibe member';
      try { if (state && (state.blocked || []).indexOf(name) !== -1) { await send('decline', null, { id: sig.call_id, peerId: sig.from_id, media: sig.media }); return; } } catch (e) {}
      call = { id: sig.call_id, peerId: sig.from_id, peerName: name, media: sig.media === 'video' ? 'video' : 'voice', role: 'callee', pendingIce: [], t0: Date.now() };
      ui('incoming', (call.media === 'video' ? 'Incoming video call' : 'Incoming voice call'));
      ringStart(true);
      startPoll();
      call.ringTimer = setTimeout(function () { if (call && call.stage === 'incoming') { logLocal('Missed ' + call.media + ' call', false); finish('Missed call'); } }, RING_MS);
      try { if (document.hidden && typeof notifyUser === 'function') notifyUser(name, 'Incoming ' + call.media + ' call', { screen: 'messages', tag: 'call-in' }); } catch (e) {}
      return;
    }
    if (!call || sig.call_id !== call.id) return;
    var k = sig.kind;
    if (k === 'accept' && call.role === 'caller') {
      clearTimeout(call.ringTimer); ringStop(); ui('connecting', 'Connecting…'); armConnectTimer();
      try {
        makePc();
        var off = await call.pc.createOffer(); await call.pc.setLocalDescription(off);
        await send('offer', { sdp: call.pc.localDescription.sdp, type: 'offer' });
      } catch (e) { fail('Could not start the call'); }
    } else if (k === 'offer' && call.role === 'callee' && call.pc) {
      try {
        await call.pc.setRemoteDescription({ type: 'offer', sdp: sig.payload.sdp });
        await flushIce();
        var ans = await call.pc.createAnswer(); await call.pc.setLocalDescription(ans);
        await send('answer', { sdp: call.pc.localDescription.sdp, type: 'answer' });
      } catch (e) { fail('Could not connect the call'); }
    } else if (k === 'answer' && call.role === 'caller' && call.pc) {
      try { await call.pc.setRemoteDescription({ type: 'answer', sdp: sig.payload.sdp }); await flushIce(); } catch (e) { fail('Could not connect the call'); }
    } else if (k === 'ice') {
      var list = (sig.payload && sig.payload.c) || [];
      for (var i = 0; i < list.length; i++) {
        if (call.pc && call.pc.remoteDescription) { try { await call.pc.addIceCandidate(list[i]); } catch (e) {} }
        else call.pendingIce.push(list[i]);
      }
    } else if (k === 'decline') { logLocal('Call declined', true); finish('Declined'); }
    else if (k === 'busy') { logLocal('Call not answered (busy)', true); finish('Busy right now'); }
    else if (k === 'hangup') {
      if (call.stage === 'incoming') logLocal('Missed ' + call.media + ' call', false);
      else if (call.startedAt) logLocal(call.media === 'video' ? 'Video call · ' + dur() : 'Voice call · ' + dur(), call.role === 'caller');
      finish('Call ended');
    }
  }
  async function flushIce() {
    var p = call.pendingIce || []; call.pendingIce = [];
    for (var i = 0; i < p.length; i++) { try { await call.pc.addIceCandidate(p[i]); } catch (e) {} }
  }

  /* ---------- media / peer connection ---------- */
  function media(kind, facing) {
    var c = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false };
    if (kind === 'video') c.video = { facingMode: facing || 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } };
    return navigator.mediaDevices.getUserMedia(c);
  }
  function makePc() {
    var pc = new RTCPeerConnection({ iceServers: ICE });
    call.pc = pc;
    call.local.getTracks().forEach(function (t) { pc.addTrack(t, call.local); });
    pc.onicecandidate = function (e) { if (e.candidate) queueIce(e.candidate.toJSON ? e.candidate.toJSON() : e.candidate); };
    pc.ontrack = function (e) {
      var rv = $('avcRemote');
      call.remote = e.streams && e.streams[0] ? e.streams[0] : (call.remote || new MediaStream());
      if (!(e.streams && e.streams[0])) call.remote.addTrack(e.track);
      rv.srcObject = call.remote; rv.classList.toggle('off', call.media !== 'video');
      var p = rv.play(); if (p && p.catch) p.catch(function () {});
    };
    pc.onconnectionstatechange = function () {
      if (!call || call.pc !== pc) return;
      var s = pc.connectionState;
      if (s === 'connected') { clearTimeout(call.connTimer); clearTimeout(call.dropTimer); if (!call.startedAt) { call.startedAt = Date.now(); tick(); call.tickT = setInterval(tick, 1000); } ui('live', dur()); }
      else if (s === 'disconnected') { setStatus('Reconnecting…'); clearTimeout(call.dropTimer); call.dropTimer = setTimeout(function () { if (call && call.pc === pc && pc.connectionState !== 'connected') fail('Connection lost'); }, 10000); }
      else if (s === 'failed') fail('Could not connect. A network may be blocking calls.');
    };
    return pc;
  }
  function armConnectTimer() { clearTimeout(call.connTimer); call.connTimer = setTimeout(function () { if (call && !call.startedAt) fail('Could not connect. Try again.'); }, CONNECT_MS); }
  function dur() { var s = Math.max(0, Math.round(((Date.now()) - (call.startedAt || Date.now())) / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function tick() { if (call && call.startedAt) setStatus(dur()); }

  /* ---------- actions ---------- */
  function peerFor(name) { return window.avCloud && avCloud.peerFor ? avCloud.peerFor(name) : null; }
  function micError(e) {
    var n = e && e.name;
    if (n === 'NotAllowedError' || n === 'PermissionDeniedError') return 'Allow the microphone (and camera for video) in Settings to make calls.';
    if (n === 'NotFoundError') return 'No microphone or camera was found.';
    return 'Could not start the microphone or camera.';
  }

  async function start(kind) {
    kind = kind === 'video' ? 'video' : 'voice';
    var name = (typeof state !== 'undefined' && state.currentChat) || '';
    if (!me) { toast('Sign in to make calls.'); return true; }
    if (call) { toast('You are already in a call.'); return true; }
    if (!name) return false;
    try { if (state.blocked && state.blocked.indexOf(name) !== -1) { toast('You blocked this member.'); return true; } } catch (e) {}
    var p = peerFor(name);
    if (!p || !p.cloudId) { toast(name + ' is not on Afro Vibe yet, so calls are not available.'); return true; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.RTCPeerConnection) { toast('Calls are not supported on this browser.'); return true; }
    var stream;
    try { stream = await media(kind); } catch (e) { toast(micError(e)); return true; }
    call = { id: uuid(), peerId: p.cloudId, peerName: name, media: kind, role: 'caller', local: stream, pendingIce: [], facing: 'user' };
    attachLocal();
    ui('outgoing', 'Calling…'); ringStart(false); startPoll();
    var ok = await send('invite');
    if (!ok) { finish('Could not call'); return true; }
    call.ringTimer = setTimeout(function () {
      if (call && call.stage === 'outgoing') {
        send('hangup'); logLocal('Missed ' + call.media + ' call', true, true); finish('No answer');
      }
    }, RING_MS);
    return true;
  }
  function attachLocal() {
    var lv = $('avcLocal'); buildUi(); lv = $('avcLocal');
    lv.srcObject = call.local; lv.classList.toggle('back', false);
    var p = lv.play(); if (p && p.catch) p.catch(function () {});
  }
  async function accept() {
    if (!call || call.stage !== 'incoming') return;
    clearTimeout(call.ringTimer); ringStop();
    try { call.local = await media(call.media); } catch (e) { toast(micError(e)); decline(); return; }
    call.facing = 'user'; attachLocal();
    ui('connecting', 'Connecting…'); armConnectTimer();
    makePc();
    await send('accept');
  }
  async function decline() {
    if (!call) return;
    await send('decline'); logLocal('Declined ' + call.media + ' call', false); finish('Declined');
  }
  async function hangup(notify) {
    if (!call) return;
    if (notify) await send('hangup');
    if (call.startedAt) logLocal(call.media === 'video' ? 'Video call · ' + dur() : 'Voice call · ' + dur(), call.role === 'caller');
    else if (call.role === 'caller' && call.stage === 'outgoing') logLocal('Call cancelled', true);
    finish('Call ended');
  }
  function fail(msg) { if (!call) return; send('hangup'); toast(msg); finish(msg); }

  function finish(msg) {
    var c = call; if (!c) return;
    dbg('finish ' + (msg || '') + ' stage=' + c.stage);
    call = null;
    clearTimeout(c.ringTimer); clearTimeout(c.connTimer); clearTimeout(c.dropTimer); if (c.tickT) clearInterval(c.tickT);
    ringStop(); stopPoll();
    try { if (c.pc) { c.pc.onconnectionstatechange = null; c.pc.close(); } } catch (e) {}
    [c.local, c.remote].forEach(function (s) { if (s) s.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); });
    var rv = $('avcRemote'), lv = $('avcLocal'); if (rv) { rv.srcObject = null; rv.classList.add('off'); } if (lv) lv.srcObject = null;
    var d = $('avc'); if (d) { var s = $('avcStatus'); if (s) s.textContent = msg || ''; setTimeout(function () { if (!call && d) d.classList.remove('show', 'ringing', 'live', 'video'); }, msg ? 900 : 0); }
    iceBuf = [];
    // tidy the signalling rows of this call (both sides are allowed to delete them)
    if (sb && me) { try { sb.from('call_signals').delete().eq('call_id', c.id).then(function () {}, function () {}); } catch (e) {} }
  }

  function toggleMute() {
    if (!call || !call.local) return;
    var on = !call.muted; call.muted = on;
    call.local.getAudioTracks().forEach(function (t) { t.enabled = !on; });
    var b = $('avcMute'); b.classList.toggle('on', on); b.querySelector('i').innerHTML = on ? ICON.micoff : ICON.mic; b.querySelector('span').textContent = on ? 'Unmute' : 'Mute';
  }
  function toggleCam() {
    if (!call || !call.local) return;
    var off = !call.camOff; call.camOff = off;
    call.local.getVideoTracks().forEach(function (t) { t.enabled = !off; });
    var b = $('avcCam'); b.classList.toggle('on', off); b.querySelector('i').innerHTML = off ? ICON.camoff : ICON.cam; b.querySelector('span').textContent = off ? 'Camera on' : 'Camera off';
  }
  async function flipCam() {
    if (!call || !call.local || call.media !== 'video') return;
    var next = call.facing === 'user' ? 'environment' : 'user';
    try {
      var ns = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: next }, width: { ideal: 640 }, height: { ideal: 480 } } });
      var nt = ns.getVideoTracks()[0];
      var old = call.local.getVideoTracks()[0];
      var sender = call.pc && call.pc.getSenders().filter(function (s) { return s.track && s.track.kind === 'video'; })[0];
      if (sender) await sender.replaceTrack(nt);
      if (old) { call.local.removeTrack(old); old.stop(); }
      call.local.addTrack(nt); nt.enabled = !call.camOff;
      call.facing = next; $('avcLocal').classList.toggle('back', next === 'environment'); $('avcLocal').srcObject = call.local;
    } catch (e) { toast('Could not switch camera.'); }
  }
  function canPickSpeaker() { return !!(window.HTMLMediaElement && HTMLMediaElement.prototype.setSinkId && navigator.mediaDevices && navigator.mediaDevices.enumerateDevices); }
  async function toggleSpeaker() {
    try {
      var devs = (await navigator.mediaDevices.enumerateDevices()).filter(function (d) { return d.kind === 'audiooutput'; });
      if (devs.length < 2) { toast('No other speaker available.'); return; }
      call.spk = ((call.spk || 0) + 1) % devs.length;
      await $('avcRemote').setSinkId(devs[call.spk].deviceId);
      var b = $('avcSpk'); b.classList.toggle('on', call.spk > 0); toast('Audio: ' + (devs[call.spk].label || 'speaker'));
    } catch (e) { toast('Could not switch speaker.'); }
  }

  /* ---------- chat log lines (kept on this phone; missed calls are also sent to the other member) ---------- */
  function logLocal(text, fromMe, sendCloud) {
    try {
      if (!call) return;
      var name = call.peerName, msg = (call.media === 'video' ? '📹 ' : '📞 ') + text;
      if (typeof state === 'undefined') return;
      state.dms = state.dms || {};
      if (!state.dms[name]) return;
      state.dms[name].push({ from: fromMe ? 'me' : 'them', sender: fromMe ? (typeof myDisplayName === 'function' ? myDisplayName() : 'You') : name, text: msg, time: Date.now() });
      if (sendCloud && window.avCloud && avCloud.sendText) avCloud.sendText(call.peerId, msg);
      if (typeof save === 'function') save();
      if (typeof state.currentChat !== 'undefined' && state.currentChat === name && typeof renderChat === 'function') renderChat();
      else if (typeof renderDMs === 'function') renderDMs();
    } catch (e) { /* ignore */ }
  }

  /* ---------- sign in / out ---------- */
  function listen() {
    if (!sb || !me) return;
    try { if (chan) sb.removeChannel(chan); } catch (e) {}
    chan = sb.channel('calls-' + me.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'call_signals', filter: 'to_id=eq.' + me.id }, function (p) { handle(p.new); })
      .subscribe(function (status) {
        if (status === 'SUBSCRIBED') {
          // catch an invite that landed while the socket was reconnecting (skip calls that already ended or were answered)
          sb.from('call_signals').select('*').eq('to_id', me.id).gt('created_at', new Date(Date.now() - 30000).toISOString()).order('id').limit(40)
            .then(function (r) {
              var rows = (r && r.data) || [], done = {};
              rows.forEach(function (x) { if (x.kind !== 'invite') done[x.call_id] = true; });
              rows.forEach(function (x) { if (x.kind === 'invite' && !done[x.call_id]) handle(x); });
            }, function () {});
        }
      });
  }
  function signedIn() {
    var c = window.avCloud;
    if (!c || !c.client || !c.user) return;
    sb = c.client(); me = c.user; buildUi(); listen();
  }
  function signedOut() { if (call) finish(''); try { if (chan && sb) sb.removeChannel(chan); } catch (e) {} chan = null; me = null; }

  window.addEventListener('avcloud:signedin', signedIn);
  window.addEventListener('avcloud:signedout', signedOut);
  window.addEventListener('pagehide', function () { if (call) { try { send('hangup'); } catch (e) {} } });
  if (window.avCloud && window.avCloud.user) signedIn();

  window.avCalls = { start: start, active: function () { return !!call; }, _state: function () { return call && { stage: call.stage, role: call.role, media: call.media, connected: call.pc && call.pc.connectionState, ice: call.pc && call.pc.iceConnectionState, gather: call.pc && call.pc.iceGatheringState, sig: call.pc && call.pc.signalingState }; } };
})();
