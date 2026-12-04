/* Afro Vibe — Africa pack runtime: local radio, country guide (identity + airports), 54-country picker.
   Data comes from av-africa-data.js (window.AV_AFRICA). Loaded before the main app script; everything
   that touches app state runs later, when the app calls in. */
(function (root) {
  'use strict';
  var A = root.AV_AFRICA || { order: [], countries: {}, identity: {}, airports: {}, flags: {}, priority: [] };

  /* ------------------------------------------------------------------ helpers */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function hav(a, b, c, d) { var p = Math.PI / 180, x = Math.pow(Math.sin((c - a) * p / 2), 2) + Math.cos(a * p) * Math.cos(c * p) * Math.pow(Math.sin((d - b) * p / 2), 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function tr(key, fb) { try { return (typeof root.t === 'function') ? root.t(key, fb) : fb; } catch (e) { return fb; } }
  /* global state, placeCity: `let` bindings of the main script, reachable by bare name at call time */
  function appState() { try { return (typeof state !== 'undefined' && state) ? state : {}; } catch (e) { return {}; } }
  function curPlaceCity() { try { return typeof placeCity !== 'undefined' ? placeCity : ''; } catch (e) { return ''; } }
  function curCountryId() { try { return root.countryId(); } catch (e) { return 'za'; } }
  function countryObj(id) { try { return root.COUNTRIES[id]; } catch (e) { return null; } }
  function flagSvg(id, cls) { try { return root.flagSvgMarkup(id, cls); } catch (e) { return ''; } }
  function toast(m) { try { root.showToast(m, 3200); } catch (e) {} }

  /* ------------------------------------------------------------------ radio: data */
  var RB_FALLBACK = ['de1.api.radio-browser.info', 'de2.api.radio-browser.info', 'fi1.api.radio-browser.info'];
  var rbHosts = null;
  var DENY_NAME = /^(talk ?radio|cbs news|sky news|bbc world service|cnn|fox news|npr|bloomberg|al jazeera english)\b/i;
  var DENY_HOST = /(cbsnews\.com|news\.sky\.com|talkradio\.co\.uk|npr\.org|foxnews|bbc\.co\.uk|bloomberg)/i;

  function withTimeout(p, ms) {
    return new Promise(function (res, rej) { var tm = setTimeout(function () { rej(new Error('timeout')); }, ms); p.then(function (v) { clearTimeout(tm); res(v); }, function (e) { clearTimeout(tm); rej(e); }); });
  }
  function rbServers() {
    if (rbHosts) return Promise.resolve(rbHosts);
    // Radio Browser asks clients to pick a mirror from all.api.radio-browser.info (DNS round robin / server list)
    return withTimeout(fetch('https://all.api.radio-browser.info/json/servers', { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error('rb'); return r.json(); }), 5000)
      .then(function (rows) {
        var names = [];
        (rows || []).forEach(function (r) { if (r && r.name && names.indexOf(r.name) === -1) names.push(r.name); });
        names.sort(function () { return Math.random() - 0.5; });
        RB_FALLBACK.forEach(function (h) { if (names.indexOf(h) === -1) names.push(h); });
        rbHosts = names; return names;
      }).catch(function () { rbHosts = RB_FALLBACK.slice(); return rbHosts; });
  }
  function rbGet(path) {
    return rbServers().then(function (hosts) {
      var i = 0;
      function next() {
        if (i >= hosts.length) return Promise.reject(new Error('radio-browser unreachable'));
        var h = hosts[i++];
        return withTimeout(fetch('https://' + h + path, { headers: { Accept: 'application/json' } }), 9000)
          .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
          .catch(function () { return next(); });
      }
      return next();
    });
  }
  function canHls() {
    try {
      var ua = navigator.userAgent || '';
      if (/android/i.test(ua)) return false; // Android WebView has no native HLS in <audio>
      return !!document.createElement('audio').canPlayType('application/vnd.apple.mpegurl');
    } catch (e) { return false; }
  }
  function usable(s, hlsOk) {
    if (!s || !s.name) return false;
    var u = String(s.url_resolved || s.url || '');
    if (!/^https:\/\//i.test(u)) return false;            // App Store / Play: secure streams only
    if (Number(s.lastcheckok) !== 1) return false;         // last directory health check passed
    if (DENY_NAME.test(String(s.name).trim()) || DENY_HOST.test(u)) return false;
    var codec = String(s.codec || '').toUpperCase();
    var isHls = Number(s.hls) === 1 || /\.m3u8(\?|$)/i.test(u);
    if (isHls) return !!hlsOk;
    return codec === 'MP3' || codec === 'AAC' || codec === 'AAC+' || codec === '';
  }
  function popularity(s) { return (Number(s.clickcount) || 0) * 1000 + Math.min(Number(s.votes) || 0, 999); }
  function cityMatch(s, city) {
    if (!city) return false;
    var keys = [city.name].concat(city.aliases || []).map(norm).filter(Boolean);
    var hay = ' ' + norm(s.state) + ' | ' + norm(s.tags) + ' | ' + norm(s.name) + ' ';
    for (var i = 0; i < keys.length; i++) { if (keys[i].length > 2 && hay.indexOf(' ' + keys[i] + ' ') !== -1) return true; }
    var la = Number(s.geo_lat), lo = Number(s.geo_long);
    if (s.geo_lat != null && s.geo_long != null && isFinite(la) && isFinite(lo) && (la || lo) && city.lat != null) {
      return hav(la, lo, city.lat, city.lon) <= Math.max(35, (city.r || 10) * 3);
    }
    return false;
  }
  /* rows: Radio Browser stations for a country. Returns {city:[], rest:[]} ranked by clickcount then votes. */
  function rank(rows, city, hlsOk) {
    var seen = {}, list = [];
    (rows || []).forEach(function (s) {
      if (!usable(s, hlsOk)) return;
      var k = norm(s.name).replace(/\b(fm|radio|live|online)\b/g, '').replace(/\s+/g, '') || norm(s.name);
      var u = String(s.url_resolved || s.url);
      if (seen[k] || seen[u]) return;
      seen[k] = 1; seen[u] = 1;
      list.push(s);
    });
    list.sort(function (a, b) { return popularity(b) - popularity(a); });
    var c = [], r = [];
    list.forEach(function (s) { (cityMatch(s, city) ? c : r).push(s); });
    return { city: c, rest: r };
  }
  var memCache = {};
  function stationsFor(cc) {
    cc = String(cc || 'za').toUpperCase();
    var key = 'av_radio_' + cc, now = Date.now();
    if (memCache[cc] && now - memCache[cc].t < 6 * 3600e3) return Promise.resolve(memCache[cc].rows);
    try {
      var hit = JSON.parse(localStorage.getItem(key) || 'null');
      if (hit && hit.rows && now - hit.t < 6 * 3600e3) { memCache[cc] = hit; return Promise.resolve(hit.rows); }
    } catch (e) {}
    var path = '/json/stations/search?countrycode=' + encodeURIComponent(cc) + '&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=300';
    return rbGet(path).then(function (rows) {
      var slim = (rows || []).map(function (s) {
        return { stationuuid: s.stationuuid, name: String(s.name || '').trim(), url: s.url, url_resolved: s.url_resolved, state: s.state, tags: s.tags,
          geo_lat: s.geo_lat, geo_long: s.geo_long, clickcount: s.clickcount, votes: s.votes, lastcheckok: s.lastcheckok, codec: s.codec, bitrate: s.bitrate, hls: s.hls, favicon: s.favicon };
      });
      var rec = { t: now, rows: slim };
      memCache[cc] = rec;
      try { localStorage.setItem(key, JSON.stringify(rec)); } catch (e) {}
      return slim;
    }).catch(function (e) {
      try { var old = JSON.parse(localStorage.getItem(key) || 'null'); if (old && old.rows) return old.rows; } catch (x) {}
      throw e;
    });
  }

  /* ------------------------------------------------------------------ radio: player */
  /* Countries with no secure streams in Radio Browser (Dec 2026) fall back to a neighbour's top stations */
  var NEAR = { bi: 'rw', gq: 'cm', dj: 'et', km: 'tz', ga: 'cm', mr: 'sn', sz: 'za', st: 'cm', gm: 'sn', er: 'et', ss: 'ug', cf: 'cm', td: 'cm', ne: 'ng', gw: 'sn', ls: 'za' };
  var R = { active: false, fallback: '', cc: '', cityName: '', ranked: { city: [], rest: [] }, queue: [], idx: -1, status: 'idle', msg: '', tries: 0, token: 0 };
  var audio = null, watchdog = null;
  var SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=';
  function el() {
    if (audio) return audio;
    audio = document.createElement('audio');
    audio.id = 'avRadioAudio'; audio.preload = 'none'; audio.setAttribute('playsinline', '');
    document.body.appendChild(audio);
    audio.addEventListener('playing', function () { if (audio.src === SILENT) return; clearTimeout(watchdog); R.status = 'playing'; R.tries = 0; R.msg = ''; paintNow(); });
    audio.addEventListener('pause', function () { if (R.status === 'playing') { R.status = 'paused'; paintNow(); } });
    audio.addEventListener('waiting', function () { if (R.status === 'playing') { R.status = 'loading'; paintNow(); } });
    audio.addEventListener('error', function () { if (!audio.getAttribute('src') || audio.src === SILENT || R.status === 'idle') return; failOver('error'); });
    return audio;
  }
  function prime() { // called inside a tap so later async play() is allowed on strict browsers
    var a = el();
    if (!a.paused) return;
    try { a.src = SILENT; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  function stopMusicPlayer() { try { if (root.hubAudio && !root.hubAudio.paused) root.hubAudio.pause(); } catch (e) {} }
  function countClick(s) { if (s && s.stationuuid) rbGet('/json/url/' + encodeURIComponent(s.stationuuid)).catch(function () {}); }
  function playIdx(i, why) {
    var s = R.queue[i];
    if (!s) { R.status = 'error'; R.msg = 'No station would play right now. Try again later or pick another city.'; paintNow(); return; }
    var a = el();
    R.idx = i; R.status = 'loading'; R.msg = '';
    stopMusicPlayer();
    a.src = s.url_resolved || s.url;
    var p = a.play();
    if (p && p.catch) p.catch(function (err) {
      if (err && err.name === 'NotAllowedError') { R.status = 'paused'; R.msg = 'Tap Play to start.'; paintNow(); return; }
    });
    clearTimeout(watchdog);
    watchdog = setTimeout(function () { if (R.status === 'loading' && R.queue[R.idx] === s) failOver('timeout'); }, 12000);
    try {
      if (navigator.mediaSession && root.MediaMetadata) navigator.mediaSession.metadata = new root.MediaMetadata({ title: s.name, artist: (R.cityName || '') + ' · Afro Vibe radio' });
    } catch (e) {}
    if (why !== 'failover') countClick(s);
    paintNow(); paintList();
  }
  function failOver(why) {
    if (!R.active) return;
    R.tries++;
    if (R.tries > 5 || R.idx + 1 >= R.queue.length) { R.status = 'error'; R.msg = 'Stations here are offline right now. Pick another station or city.'; try { el().pause(); } catch (e) {} paintNow(); return; }
    toast('That station is offline — trying the next one.');
    playIdx(R.idx + 1, 'failover');
  }
  function stop() {
    clearTimeout(watchdog);
    R.active = false; R.status = 'idle'; R.idx = -1; R.msg = '';
    if (audio) { try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) {} }
    try { if (navigator.mediaSession) navigator.mediaSession.metadata = null; } catch (e) {}
  }
  function autoplayOn() { var st = appState(); return st.radioAutoplay !== false; }
  function defaultCity(cc) {
    var c = countryObj(cc); if (!c) return '';
    var st = appState(), names = (c.cities || []).map(function (x) { return x.name; });
    if (cc === curCountryId()) {
      if (st.locCity && names.indexOf(st.locCity) !== -1) return st.locCity;
      var pc = curPlaceCity(); if (pc && names.indexOf(pc) !== -1) return pc;
    }
    return names[0] || '';
  }
  function cityObj(cc, name) { var c = countryObj(cc); return c ? (c.cities || []).filter(function (x) { return x.name === name; })[0] || null : null; }
  /* Select a country/city for the radio. autoplay=true starts the most popular matching station. */
  function select(cc, cityName, autoplay) {
    R.active = true; R.cc = cc; R.cityName = cityName || '';
    R.token++; var tok = R.token;
    R.status = 'loading'; R.msg = 'Finding stations…'; R.queue = []; R.idx = -1; R.tries = 0;
    if (autoplay) prime();
    paint();
    stationsFor(cc).then(function (rows) {
      if (tok !== R.token) return;
      R.ranked = rank(rows, cityObj(cc, R.cityName), canHls());
      R.queue = R.ranked.city.concat(R.ranked.rest);
      R.fallback = '';
      if (!R.queue.length && NEAR[cc]) {
        return stationsFor(NEAR[cc]).then(function (rows2) {
          if (tok !== R.token) return;
          R.ranked = rank(rows2, null, canHls());
          R.queue = R.ranked.city.concat(R.ranked.rest);
          var from = (countryObj(cc) || {}).name || '', to = (countryObj(NEAR[cc]) || {}).name || '';
          R.fallback = 'No secure live streams are listed for ' + from + ' yet, so here is ' + to + '’s most popular radio.';
          if (!R.queue.length) { R.status = 'error'; R.msg = 'No secure live streams are listed for this country yet.'; paint(); return; }
          if (autoplay) playIdx(0, 'auto'); else { R.status = 'idle'; paint(); }
          paint();
        });
      }
      if (!R.queue.length) { R.status = 'error'; R.msg = 'No secure live streams are listed for this country yet.'; paint(); return; }
      R.msg = '';
      if (autoplay) playIdx(0, 'auto'); else { R.status = 'idle'; paint(); }
      paint();
    }).catch(function () {
      if (tok !== R.token) return;
      R.status = 'error'; R.msg = 'Could not reach the radio directory. Check your connection and try again.'; paint();
    });
  }
  function enter() { // opening the Local radio screen
    var cc = curCountryId();
    if (R.active && R.cc) { paint(); return; }
    select(cc, defaultCity(cc), autoplayOn());
  }
  function togglePlay() {
    var a = el();
    if (R.idx < 0) { if (R.queue.length) playIdx(0, 'user'); return; }
    if (a.paused || R.status === 'error') {
      if (R.status === 'error') { R.tries = 0; playIdx(R.idx, 'user'); return; }
      R.status = 'loading'; stopMusicPlayer();
      var p = a.play(); if (p && p.catch) p.catch(function () { failOver('error'); });
      clearTimeout(watchdog); watchdog = setTimeout(function () { if (R.status === 'loading') failOver('timeout'); }, 12000);
    } else { a.pause(); R.status = 'paused'; }
    paintNow();
  }

  /* ------------------------------------------------------------------ radio: view */
  function stationLine(s) {
    var bits = [];
    if (s.state) bits.push(s.state);
    if (s.tags) bits.push(String(s.tags).split(',').slice(0, 2).join(', '));
    return bits.join(' · ');
  }
  function rowHtml(s, i) {
    var on = i === R.idx && (R.status === 'playing' || R.status === 'loading');
    return '<div class="radio-row"><div style="min-width:0;flex:1;"><strong>' + esc(s.name) + '</strong>' +
      (stationLine(s) ? '<div class="legal">' + esc(stationLine(s)) + '</div>' : '') + '</div>' +
      '<button type="button" class="' + (on ? '' : 'secondary') + '" data-action="avx-radio-play" data-i="' + i + '">' + (on ? (R.status === 'loading' ? '…' : tr('pause', 'Pause')) : tr('play', 'Play')) + '</button></div>';
  }
  function nowHtml() {
    var s = R.queue[R.idx];
    var c = countryObj(R.cc) || {};
    var where = R.fallback ? 'Nearby: ' + ((countryObj(NEAR[R.cc]) || {}).name || '') : (R.cityName ? R.cityName + ', ' : '') + (c.name || '');
    var label = R.status === 'playing' ? '● Live now' : R.status === 'loading' ? 'Connecting…' : R.status === 'paused' ? 'Paused' : R.status === 'error' ? 'Not playing' : 'Ready';
    var h = '<div class="hub-card avx-now"><div class="avx-now-top">' + flagSvg(R.cc, 'avx-now-flag') +
      '<div style="min-width:0;flex:1;"><div class="legal">' + esc(label) + ' · ' + esc(where) + '</div>' +
      '<strong class="avx-now-name">' + esc(s ? s.name : (R.queue.length ? R.queue[0].name : 'Local radio')) + '</strong>' +
      (s && stationLine(s) ? '<div class="legal">' + esc(stationLine(s)) + '</div>' : '') + '</div></div>';
    h += '<div class="avx-now-btns"><button type="button" data-action="avx-radio-toggle">' + (R.status === 'playing' || R.status === 'loading' ? tr('pause', 'Pause') : tr('play', 'Play')) + '</button>' +
      '<button type="button" class="secondary" data-action="avx-radio-next">Next station</button>' +
      '<button type="button" class="secondary" data-action="avx-radio-stop">Stop</button></div>';
    if (R.msg) h += '<p class="legal" style="margin:8px 0 0;">' + esc(R.msg) + '</p>';
    h += '</div>';
    return h;
  }
  function paintNow() { var box = document.getElementById('avxRadioNow'); if (box) box.innerHTML = nowHtml(); paintList(); }
  function paintList() {
    var box = document.getElementById('avxRadioList'); if (!box) return;
    var c = countryObj(R.cc) || {};
    var h = '';
    var nCity = R.ranked.city.length;
    if (R.fallback) h += '<p class="legal">' + esc(R.fallback) + '</p>';
    if (R.queue.length && R.fallback) { box.innerHTML = h + R.queue.slice(0, 30).map(rowHtml).join(''); return; }
    if (R.queue.length) {
      if (R.cityName && nCity) h += '<h4 class="avx-sub">Popular in ' + esc(R.cityName) + '</h4>' + R.queue.slice(0, nCity).map(rowHtml).join('');
      if (R.cityName && !nCity) h += '<p class="legal">No stations are tagged for ' + esc(R.cityName) + ' yet, so these are ' + esc(c.name || '') + '’s most popular.</p>';
      var rest = R.queue.slice(nCity, nCity + 30);
      if (rest.length) h += '<h4 class="avx-sub">Top in ' + esc(c.name || '') + '</h4>' + rest.map(function (s, j) { return rowHtml(s, nCity + j); }).join('');
    }
    box.innerHTML = h;
  }
  function radioHtml() {
    var c = countryObj(R.cc) || {};
    var h = '<div class="hub-card"><div class="avx-head">' + flagSvg(R.cc, 'avx-head-flag') + '<div style="min-width:0;flex:1;"><h4 style="margin:0;">' + esc(c.name || '') + ' radio</h4>' +
      '<p class="legal" style="margin:2px 0 0;">Pick a city and its most popular live station starts playing.</p></div></div>';
    h += '<label class="legal" for="avxRadioCountry" style="display:block;margin:10px 0 4px;">Country</label><select id="avxRadioCountry" data-avx-change="radio-country">' +
      order().map(function (id) { var x = countryObj(id); return x ? '<option value="' + id + '"' + (id === R.cc ? ' selected' : '') + '>' + esc(x.name) + '</option>' : ''; }).join('') + '</select>';
    h += '<div class="chips avx-wrap" style="margin-top:10px;">' + (c.cities || []).map(function (x) {
      return '<button type="button" class="chip' + (x.name === R.cityName ? ' active' : '') + '" data-action="avx-radio-city" data-city="' + esc(x.name) + '">' + esc(x.name) + '</button>';
    }).join('') + '</div>';
    h += '<label class="legal avx-check"><input type="checkbox" data-avx-change="radio-autoplay"' + (autoplayOn() ? ' checked' : '') + '> Auto-play when I pick a city</label></div>';
    h += '<div id="avxRadioNow">' + nowHtml() + '</div><div class="hub-card" id="avxRadioList"></div>';
    h += '<p class="legal">Live streams from the free community directory Radio Browser (radio-browser.info), ranked by listener clicks and votes. Only secure (https) streams are listed. Stations can go offline; we skip to the next one automatically. Radio stops when you leave this screen.</p>';
    return h;
  }
  function paint() {
    if (root.hubView !== 'radio') return;
    var box = document.getElementById('hubBody'); if (!box) return;
    box.innerHTML = radioHtml(); paintList();
  }

  /* ------------------------------------------------------------------ country guide (identity + airports) */
  function order() {
    var o = (A.order || []).filter(function (id) { return !!countryObj(id); });
    try { Object.keys(root.COUNTRIES).forEach(function (id) { if (o.indexOf(id) === -1) o.push(id); }); } catch (e) {}
    return o;
  }
  function palette(c) {
    var out = [];
    if (c && c.banner) { [c.banner.field].concat((c.banner.top || []).map(function (x) { return x[0]; }), (c.banner.bottom || []).map(function (x) { return x[0]; })).forEach(function (col) { col = String(col).toUpperCase(); if (out.indexOf(col) === -1) out.push(col); }); }
    return out;
  }
  function airportHtml(a, c) {
    var h = '<div class="station-row"><div class="avx-iata">' + esc(a.iata) + '</div><div class="meta"><h5>' + esc(a.name) + '</h5>' +
      '<div class="legal">Serves ' + esc(a.city) + (a.roadKm ? ' · about ' + a.roadKm + ' km by road' : (a.straightKm ? ' · about ' + a.straightKm + ' km away' : '')) +
      (a.driveMin ? ' · ~' + a.driveMin + ' min with no traffic (estimate)' : '') + '</div>' +
      '<p class="avx-advice">' + esc(a.advice || '') + '</p>' +
      '<div class="ride-row"><a class="official-link" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&origin=' + a.lat + ',' + a.lon + '&destination=' + encodeURIComponent(a.city + ', ' + (c.name || '')) + '&travelmode=driving">Route to ' + esc(a.city) + '</a></div>' +
      '</div></div>';
    return h;
  }
  function guideHtml() {
    var id = curCountryId(), c = countryObj(id) || {}, I = (A.identity || {})[id] || {};
    var h = '<div class="hub-card avx-id"><div class="avx-id-top">' + flagSvg(id, 'avx-id-flag') + '<div style="min-width:0;"><h4 style="margin:0 0 2px;">' + esc(c.name) + '</h4>' +
      '<div class="legal">' + esc(c.appName || '') + (I.official && I.official !== c.name ? ' · ' + esc(I.official) : '') + '</div>' +
      '<div class="avx-swatches">' + palette(c).map(function (col) { return '<span title="' + esc(col) + '" style="background:' + esc(col) + '"></span>'; }).join('') + '</div></div></div>';
    h += '<dl class="avx-dl">';
    if (I.capital) h += '<dt>Capital</dt><dd>' + esc(I.capital) + '</dd>';
    if (I.languages) h += '<dt>Official languages</dt><dd>' + esc(I.languages) + '</dd>';
    if (I.currency) h += '<dt>Currency</dt><dd>' + esc(I.currency) + '</dd>';
    if (I.dial) h += '<dt>Dialling code</dt><dd>' + esc(I.dial) + '</dd>';
    if (c.panic && c.panic.length) h += '<dt>Emergency</dt><dd>' + esc(c.panic.map(function (p) { return p.num + ' ' + p.label; }).join(' · ')) + '</dd>';
    h += '</dl>';
    h += '<h4 class="avx-sub">Featured cities</h4><div class="chips avx-wrap">' + (c.cities || []).map(function (x) {
      return '<button type="button" class="chip" data-action="avx-city-radio" data-city="' + esc(x.name) + '">📻 ' + esc(x.name) + '</button>';
    }).join('') + '</div><p class="legal" style="margin:6px 0 0;">Tap a city to hear its local radio.</p></div>';
    if ((A.travelWarning || []).indexOf(id) !== -1) h += '<div class="warn-box">Several governments currently advise against all or most travel to ' + esc(c.name) + '. Check your government’s official travel advice before you plan a trip.</div>';
    var aps = (A.airports || {})[id] || [];
    h += '<div class="hub-card"><h4>✈️ Airports and getting there</h4>';
    if (!aps.length) h += '<p class="legal">No international airport is listed yet.</p>';
    h += aps.map(function (a) { return airportHtml(a, c); }).join('');
    h += '<p class="legal" style="margin:8px 0 0;">Airport list: OurAirports (public domain). Road distances and no-traffic times: OpenStreetMap routing (OSRM) — estimates only. Transfer tips checked Dec 2026 against airport, operator and travel-advice pages; things change, so confirm with your airline or hotel.</p></div>';
    h += '<button type="button" class="secondary" style="width:100%;" data-action="avx-change-country">Change country</button>';
    return h;
  }
  function paintGuide() { if (root.hubView !== 'guide') return; var box = document.getElementById('hubBody'); if (box) box.innerHTML = guideHtml(); }

  /* ------------------------------------------------------------------ country picker (54 countries + search) */
  function countryListHtml(cur, q) {
    q = norm(q);
    var ids = order().filter(function (id) {
      if (!q) return true;
      var c = countryObj(id); return norm(c.name + ' ' + c.appName + ' ' + id).indexOf(q) !== -1;
    });
    if (!ids.length) return '<p class="legal">No country matches.</p>';
    return ids.map(function (id) {
      var c = countryObj(id);
      return '<button type="button" class="country-item' + (id === cur ? ' on' : '') + '" data-action="set-country" data-country="' + id + '">' +
        flagSvg(id, 'country-flag') + '<span class="country-item-text"><strong>' + esc(c.name) + '</strong><em>' + esc(c.appName) + '</em></span></button>';
    }).join('');
  }
  function renderCountryList(box, cur) {
    var sec = box.parentNode;
    var inp = document.getElementById('countrySearch');
    if (!inp && sec) {
      inp = document.createElement('input');
      inp.id = 'countrySearch'; inp.type = 'search'; inp.placeholder = 'Search 54 African countries'; inp.setAttribute('aria-label', 'Search countries');
      inp.className = 'avx-search';
      sec.insertBefore(inp, box);
      inp.addEventListener('input', function () { box.innerHTML = countryListHtml(curCountryId(), inp.value); });
    }
    box.innerHTML = countryListHtml(cur, inp ? inp.value : '');
  }

  /* ------------------------------------------------------------------ app hooks */
  function handleAction(action, node) {
    if (action === 'avx-radio-play') { var i = Number(node.getAttribute('data-i')); if (i === R.idx && (R.status === 'playing' || R.status === 'loading')) { el().pause(); R.status = 'paused'; paintNow(); } else { prime(); R.tries = 0; playIdx(i, 'user'); } return true; }
    if (action === 'avx-radio-toggle') { togglePlay(); return true; }
    if (action === 'avx-radio-next') { if (R.queue.length) { prime(); R.tries = 0; playIdx((R.idx + 1) % R.queue.length, 'user'); } return true; }
    if (action === 'avx-radio-stop') { var cc = R.cc, cn = R.cityName; stop(); R.active = true; R.cc = cc; R.cityName = cn; paintNow(); return true; }
    if (action === 'avx-radio-city') { select(R.cc, node.getAttribute('data-city') || '', autoplayOn()); return true; }
    if (action === 'avx-city-radio') { var city = node.getAttribute('data-city') || ''; stop(); root.showHub('radio'); select(curCountryId(), city, true); return true; }
    if (action === 'avx-change-country') { try { root.hideHub(); root.showTab('profile'); var s = document.getElementById('countrySection'); if (s) s.scrollIntoView({ block: 'start' }); } catch (e) {} return true; }
    return false;
  }
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.getAttribute) return;
    var k = t.getAttribute('data-avx-change');
    if (k === 'radio-country') { var cc = t.value; select(cc, defaultCity(cc), autoplayOn()); }
    if (k === 'radio-autoplay') { var st = appState(); st.radioAutoplay = !!t.checked; try { root.save(); } catch (x) {} }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && audio && !audio.paused && R.status !== 'idle') { audio.pause(); R.status = 'paused'; paintNow(); }
  });
  function onCountryChange(id) {
    if (root.hubView === 'radio') select(id, defaultCity(id), autoplayOn());
    else if (root.hubView === 'guide') paintGuide();
    else if (R.active) stop();
  }
  function musicTeaser() {
    var c = countryObj(curCountryId()) || {};
    return '<div class="hub-card"><h4>' + esc(tr('radio', 'Radio')) + '</h4><p class="legal">Live local stations for ' + esc(c.name || '') + ', city by city. The most popular one starts when you pick a city.</p>' +
      '<button type="button" data-action="open-hub" data-id="radio">📻 Open local radio</button></div>';
  }

  root.AVX = {
    data: A, rank: rank, usable: usable, cityMatch: cityMatch, stationsFor: stationsFor, order: order,
    radioEnter: enter, radioStop: stop, radioPaint: paint, radioState: R, guidePaint: paintGuide,
    renderCountryList: renderCountryList, handleAction: handleAction, onCountryChange: onCountryChange, musicTeaser: musicTeaser
  };
})(typeof window !== 'undefined' ? window : globalThis);
