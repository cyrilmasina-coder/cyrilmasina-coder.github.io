/* Afro Vibe 1.3 media: image pipeline (crop, filters, adjust, compress + thumbnails), create-post flow,
   in-app camera (photo, hold-to-record, flip, flash, zoom, timer, filters, beauty, lenses), story editor + upload. */
(function () {
  'use strict';
  var W = window, D = document, A = W.AV13;
  var $ = A.$, esc = A.esc, sb = A.sb, me = A.me, toast = A.toast;
  var MAX_PHOTOS = 10;

  /* ---------------- colour matrices (same maths as CSS filters, so preview = export) ---------------- */
  function mul(a, b) { // 4x5 matrices as arrays of 20
    var o = new Array(20);
    for (var r = 0; r < 4; r++) for (var c = 0; c < 5; c++) {
      var v = 0; for (var k = 0; k < 4; k++) v += a[r * 5 + k] * b[k * 5 + c];
      if (c === 4) v += a[r * 5 + 4];
      o[r * 5 + c] = v;
    }
    return o;
  }
  var I = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
  function mBright(b) { return [b, 0, 0, 0, 0, 0, b, 0, 0, 0, 0, 0, b, 0, 0, 0, 0, 0, 1, 0]; }
  function mContrast(c) { var t = 0.5 - 0.5 * c; return [c, 0, 0, 0, t, 0, c, 0, 0, t, 0, 0, c, 0, t, 0, 0, 0, 1, 0]; }
  function mSat(s) { return [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0, 0, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0, 0, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s, 0, 0, 0, 0, 0, 1, 0]; }
  function mGray(g) { return mSat(1 - g); }
  function mSepia(a) { return [0.393 + 0.607 * (1 - a), 0.769 - 0.769 * (1 - a), 0.189 - 0.189 * (1 - a), 0, 0, 0.349 - 0.349 * (1 - a), 0.686 + 0.314 * (1 - a), 0.168 - 0.168 * (1 - a), 0, 0, 0.272 - 0.272 * (1 - a), 0.534 - 0.534 * (1 - a), 0.131 + 0.869 * (1 - a), 0, 0, 0, 0, 0, 1, 0]; }
  function mHue(deg) {
    var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0, 0,
      0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283, 0, 0,
      0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0, 0, 0, 0, 0, 1, 0];
  }
  // filter = list of [fn, value]; CSS applies left to right, so the matrix is built right to left
  var FILTERS = [
    { id: 'orig', name: 'Original', ops: [] },
    { id: 'gold', name: 'Gold', ops: [['sepia', 0.25], ['saturate', 1.35], ['brightness', 1.05]] },
    { id: 'lagos', name: 'Lagos', ops: [['contrast', 1.25], ['saturate', 1.2], ['sepia', 0.15]] },
    { id: 'savannah', name: 'Savannah', ops: [['sepia', 0.35], ['contrast', 0.9], ['brightness', 1.08], ['saturate', 0.9]] },
    { id: 'kente', name: 'Kente', ops: [['saturate', 1.7], ['contrast', 1.1]] },
    { id: 'jozi', name: 'Jozi Nights', ops: [['contrast', 1.15], ['saturate', 1.3], ['hue-rotate', -8], ['brightness', 0.95]] },
    { id: 'durban', name: 'Durban Sun', ops: [['sepia', 0.2], ['saturate', 1.4], ['brightness', 1.1]] },
    { id: 'kasi', name: 'Kasi Gold', ops: [['sepia', 0.45], ['contrast', 1.2], ['saturate', 1.25]] },
    { id: 'mono', name: 'Mono', ops: [['grayscale', 1]] },
    { id: 'noir', name: 'Noir', ops: [['grayscale', 1], ['contrast', 1.45], ['brightness', 0.95]] },
    { id: 'cool', name: 'Cool', ops: [['hue-rotate', -12], ['saturate', 1.1], ['brightness', 1.03]] }
  ];
  A.FILTERS = FILTERS;
  function opsFor(ed) {
    var f = FILTERS.filter(function (x) { return x.id === (ed.filter || 'orig'); })[0] || FILTERS[0];
    var a = ed.adj || {}, ops = f.ops.slice();
    if (a.bright) ops.push(['brightness', 1 + a.bright / 200]);
    if (a.contrast) ops.push(['contrast', 1 + a.contrast / 200]);
    if (a.sat) ops.push(['saturate', Math.max(0, 1 + a.sat / 100)]);
    if (ed.beauty) ops.push(['brightness', 1.04], ['saturate', 1.05]);
    return ops;
  }
  function cssFilter(ed) { return opsFor(ed).map(function (o) { return o[0] + '(' + o[1] + (o[0] === 'hue-rotate' ? 'deg' : '') + ')'; }).join(' ') || 'none'; }
  function matrixFor(ed) {
    var m = I;
    opsFor(ed).forEach(function (o) {
      var f = o[0], v = o[1], x = f === 'brightness' ? mBright(v) : f === 'contrast' ? mContrast(v) : f === 'saturate' ? mSat(v) : f === 'sepia' ? mSepia(v) : f === 'grayscale' ? mGray(v) : f === 'hue-rotate' ? mHue(v) : I;
      m = mul(x, m);
    });
    return m;
  }
  function applyMatrix(ctx, w, h, m) {
    if (m === I) return;
    var id = ctx.getImageData(0, 0, w, h), d = id.data, n = d.length;
    for (var i = 0; i < n; i += 4) {
      var r = d[i], g = d[i + 1], b = d[i + 2];
      d[i] = m[0] * r + m[1] * g + m[2] * b + m[4] * 255;
      d[i + 1] = m[5] * r + m[6] * g + m[7] * b + m[9] * 255;
      d[i + 2] = m[10] * r + m[11] * g + m[12] * b + m[14] * 255;
    }
    ctx.putImageData(id, 0, 0);
  }
  function overlays(ctx, w, h, ed) {
    var a = ed.adj || {};
    if (a.warmth) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = a.warmth > 0 ? 'rgba(255,150,40,' + (a.warmth / 220) + ')' : 'rgba(60,140,255,' + (-a.warmth / 220) + ')'; ctx.fillRect(0, 0, w, h); ctx.restore(); }
    if (a.fade) { ctx.save(); ctx.fillStyle = 'rgba(255,255,255,' + (a.fade / 400) + ')'; ctx.fillRect(0, 0, w, h); ctx.restore(); }
    if (a.vignette) { ctx.save(); var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (a.vignette / 120) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore(); }
  }
  function beautify(ctx, w, h) { // soft skin: blend a downscaled (blurred) copy at low alpha
    var t = D.createElement('canvas'), s = 0.12; t.width = Math.max(8, Math.round(w * s)); t.height = Math.max(8, Math.round(h * s));
    var tc = t.getContext('2d'); tc.imageSmoothingQuality = 'high'; tc.drawImage(ctx.canvas, 0, 0, t.width, t.height);
    ctx.save(); ctx.globalAlpha = 0.28; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(t, 0, 0, w, h); ctx.restore();
  }

  /* ---------------- image load + export ---------------- */
  async function loadImage(file) {
    if (W.createImageBitmap) { try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) {} }
    return await new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { res(im); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('Could not open that photo. Please choose a JPEG or PNG.')); };
      im.src = u;
    });
  }
  function dims(img) { return { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height }; }
  var ASPECTS = { '1:1': 1, '4:5': 0.8, '3:4': 0.75, '1.91:1': 1.91, '9:16': 0.5625 };
  // ed.crop = { s: zoom >=1, x: -1..1, y: -1..1 } relative pan inside the cover box; ed.rot = 0/90/180/270
  function cropRect(img, ed, aspect) {
    var d = dims(img), rot = (ed.rot || 0) % 180 !== 0, iw = rot ? d.h : d.w, ih = rot ? d.w : d.h;
    var ar = aspect === 'fit' || !ASPECTS[aspect] ? iw / ih : ASPECTS[aspect];
    var cw, ch; if (iw / ih > ar) { ch = ih; cw = ih * ar; } else { cw = iw; ch = iw / ar; }
    var c = ed.crop || { s: 1, x: 0, y: 0 }, s = Math.max(1, c.s || 1);
    cw /= s; ch /= s;
    var maxX = (iw - cw) / 2, maxY = (ih - ch) / 2;
    var cx = iw / 2 + (c.x || 0) * maxX, cy = ih / 2 + (c.y || 0) * maxY;
    return { x: cx - cw / 2, y: cy - ch / 2, w: cw, h: ch, iw: iw, ih: ih };
  }
  function renderTo(img, ed, aspect, maxEdge) {
    var r = cropRect(img, ed, aspect), sc = Math.min(1, maxEdge / Math.max(r.w, r.h));
    var w = Math.max(1, Math.round(r.w * sc)), h = Math.max(1, Math.round(r.h * sc));
    var c = D.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
    // draw the (rotated) source so that the crop rect lands on the canvas
    var d = dims(img), rot = ((ed.rot || 0) % 360 + 360) % 360;
    ctx.save(); ctx.scale(sc, sc); ctx.translate(-r.x, -r.y);
    if (rot === 90) { ctx.translate(d.h, 0); ctx.rotate(Math.PI / 2); }
    else if (rot === 180) { ctx.translate(d.w, d.h); ctx.rotate(Math.PI); }
    else if (rot === 270) { ctx.translate(0, d.w); ctx.rotate(-Math.PI / 2); }
    ctx.drawImage(img, 0, 0);
    ctx.restore();
    if (ed.beauty) beautify(ctx, w, h);
    applyMatrix(ctx, w, h, matrixFor(ed));
    overlays(ctx, w, h, ed);
    return c;
  }
  function toBlob(c, q) { return new Promise(function (res) { c.toBlob(function (b) { res(b); }, 'image/jpeg', q); }); }
  async function encode(c, maxBytes) {
    var q = 0.86, cur = c, b;
    for (var i = 0; i < 9; i++) {
      b = await toBlob(cur, q);
      if (!b) throw new Error('Could not encode this photo');
      if (b.size <= maxBytes) return { blob: b, w: cur.width, h: cur.height };
      if (q > 0.55) q -= 0.1; else { var n = D.createElement('canvas'); n.width = Math.round(cur.width * 0.85); n.height = Math.round(cur.height * 0.85); n.getContext('2d').drawImage(cur, 0, 0, n.width, n.height); cur = n; q = 0.8; }
    }
    return { blob: b, w: cur.width, h: cur.height };
  }
  async function exportPhoto(img, ed, aspect) {
    var full = await encode(renderTo(img, ed, aspect, 1080), 300000);
    var thumb = await encode(renderTo(img, ed, aspect, 400), 32000);
    return { full: full, thumb: thumb };
  }
  A.loadImage = loadImage; A.renderTo = renderTo; A.encode = encode; A.cssFilter = cssFilter; A.exportPhoto = exportPhoto;

  /* ---------------- shared full-screen layer (editor, camera, story editor) ---------------- */
  A.addCss('v13EditCss', '' +
    '.v13-layer{position:fixed;inset:0;z-index:9300;background:#000;color:#fff;display:flex;flex-direction:column;max-width:480px;margin:0 auto;}' +
    '.v13-ltop{display:flex;align-items:center;gap:8px;padding:calc(8px + var(--safe-t,0px)) 10px 8px;flex-shrink:0;}' +
    '.v13-ltop h3{flex:1;margin:0;text-align:center;font-size:1rem;}' +
    '.v13-ltop button,.v13-tool{width:auto;min-width:44px;min-height:40px;padding:6px 10px;background:rgba(255,255,255,.08);border:0;box-shadow:none;color:#fff;border-radius:12px;}' +
    '.v13-ltop button.v13-next{background:var(--accent,#7c3aed);font-weight:800;}' +
    '.v13-stage{flex:1;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;touch-action:none;}' +
    '.v13-frame{position:relative;overflow:hidden;background:#111;max-width:100%;max-height:100%;}' +
    '.v13-frame img{position:absolute;left:0;top:0;transform-origin:0 0;user-select:none;-webkit-user-drag:none;pointer-events:none;}' +
    '.v13-frame .v13-grid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.25) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.25) 1px,transparent 1px);background-size:33.33% 33.33%;}' +
    '.v13-lbot{flex-shrink:0;padding:8px 10px calc(10px + var(--safe-b,0px));background:#0b0b0e;}' +
    '.v13-seg13{display:flex;gap:6px;overflow-x:auto;padding:4px 0;scrollbar-width:none;}.v13-seg13::-webkit-scrollbar{display:none;}' +
    '.v13-seg13 button{flex-shrink:0;width:auto;min-height:36px;padding:6px 12px;border-radius:99px;background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.15);box-shadow:none;font-size:.85rem;}' +
    '.v13-seg13 button.on{background:#fff;color:#000;font-weight:800;}' +
    '.v13-film{display:flex;gap:6px;overflow-x:auto;padding:6px 0;}' +
    '.v13-film .v13-th{position:relative;flex:0 0 58px;height:58px;border-radius:8px;overflow:hidden;border:2px solid transparent;padding:0;background:#222;min-height:0;touch-action:none;}' +
    '.v13-film .v13-th.on{border-color:#ffb612;}.v13-film .v13-th img{width:100%;height:100%;object-fit:cover;pointer-events:none;}' +
    '.v13-film .v13-th i{position:absolute;top:2px;left:3px;font-style:normal;font-size:.7rem;font-weight:800;background:#ffb612;color:#000;border-radius:8px;padding:0 5px;}' +
    '.v13-film .v13-th.drag{opacity:.6;transform:scale(1.08);}' +
    '.v13-fl{display:flex;gap:8px;overflow-x:auto;padding:6px 0;}' +
    '.v13-fl button{flex:0 0 72px;padding:0;background:none;border:0;box-shadow:none;color:#ddd;font-size:.72rem;min-height:0;}' +
    '.v13-fl button img{width:72px;height:72px;object-fit:cover;border-radius:10px;border:2px solid transparent;display:block;margin-bottom:3px;}' +
    '.v13-fl button.on img{border-color:#ffb612;}.v13-fl button.on{color:#fff;font-weight:800;}' +
    '.v13-sl{display:flex;align-items:center;gap:10px;margin:6px 0;font-size:.85rem;}.v13-sl span{width:92px;}.v13-sl input{flex:1;margin:0;}.v13-sl b{width:34px;text-align:right;font-weight:600;color:#bbb;}' +
    '.v13-details{flex:1;overflow-y:auto;background:var(--bg);color:var(--text);padding:12px 14px;}' +
    '.v13-details .v13-cap{display:flex;gap:10px;}.v13-details .v13-cap img{width:72px;height:90px;object-fit:cover;border-radius:8px;}' +
    '.v13-details textarea{flex:1;min-height:90px;margin:0;}' +
    '.v13-opt{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid var(--border);}.v13-opt label{flex:1;}.v13-opt input[type=checkbox]{width:22px;height:22px;}' +
    '.v13-sugg{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0;}' +
    /* camera */
    '.v13-cam video,.v13-cam canvas.v13-prev{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}' +
    '.v13-cam .v13-mirror{transform:scaleX(-1);}' +
    '.v13-cam .v13-side{position:absolute;right:10px;top:12px;display:flex;flex-direction:column;gap:10px;z-index:3;}' +
    '.v13-cam .v13-side button{width:46px;height:46px;min-height:46px;padding:0;border-radius:50%;background:rgba(0,0,0,.45);border:0;color:#fff;font-size:1.15rem;box-shadow:none;}' +
    '.v13-cam .v13-side button.on{background:#ffb612;color:#000;}' +
    '.v13-shut{display:flex;align-items:center;justify-content:space-between;padding:6px 18px;}' +
    '.v13-shut .v13-sbtn{width:78px;height:78px;min-height:78px;border-radius:50%;border:5px solid #fff;background:rgba(255,255,255,.18);padding:0;box-shadow:none;position:relative;}' +
    '.v13-shut .v13-sbtn.rec{border-color:#ef4444;background:rgba(239,68,68,.45);}' +
    '.v13-shut .v13-sbtn svg{position:absolute;inset:-5px;width:78px;height:78px;transform:rotate(-90deg);}' +
    '.v13-shut .v13-round{width:50px;height:50px;min-height:50px;border-radius:50%;padding:0;background:rgba(255,255,255,.12);border:0;color:#fff;font-size:1.3rem;box-shadow:none;}' +
    '.v13-count{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:6rem;font-weight:900;z-index:4;text-shadow:0 4px 18px #000;pointer-events:none;}' +
    '.v13-flash{position:absolute;inset:0;background:#fff;z-index:5;pointer-events:none;opacity:0;transition:opacity .15s;}' +
    '.v13-zoom{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;background:rgba(0,0,0,.5);border-radius:99px;padding:3px 10px;font-size:.8rem;z-index:3;}' +
    '.v13-hint{text-align:center;font-size:.74rem;color:#bbb;padding:0 0 4px;}' +
    /* story editor overlays */
    '.v13-ov{position:absolute;left:0;top:0;transform-origin:center;touch-action:none;user-select:none;cursor:grab;white-space:pre-wrap;text-align:center;line-height:1.15;max-width:90%;}' +
    '.v13-ov.txt{font-weight:800;padding:4px 10px;border-radius:10px;}' +
    '.v13-ov.stk{font-size:56px;}' +
    '.v13-ov.poll,.v13-ov.q,.v13-ov.ay{background:#fff;color:#111;border-radius:16px;padding:10px 12px;min-width:200px;box-shadow:0 6px 20px rgba(0,0,0,.35);font-weight:700;}' +
    '.v13-ov.poll .o{display:flex;gap:6px;margin-top:8px;}.v13-ov.poll .o span{flex:1;background:#eee;border-radius:10px;padding:8px 4px;font-size:.9rem;}' +
    '.v13-ov.q small,.v13-ov.ay small{display:block;color:#666;font-weight:600;margin-top:6px;background:#f1f1f1;border-radius:10px;padding:8px;}' +
    '.v13-trash{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);width:54px;height:54px;border-radius:50%;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;font-size:1.4rem;z-index:6;}' +
    '.v13-trash.on{display:flex;}.v13-trash.hot{background:#ef4444;}' +
    '.v13-stickers{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;}.v13-stickers button{font-size:1.8rem;min-height:56px;padding:0;background:rgba(255,255,255,.06);border:0;box-shadow:none;border-radius:12px;color:var(--text);}' +
    '.v13-stickers button.w{grid-column:span 5;font-size:1rem;font-weight:800;}' +
    '.v13-colors{display:flex;gap:8px;justify-content:center;padding:6px 0;}.v13-colors button{width:28px;height:28px;min-height:28px;padding:0;border-radius:50%;border:2px solid #fff;box-shadow:none;}' +
    '');
  var layer = null;
  function openLayer(html, onClose) {
    closeLayer();
    var d = D.createElement('div'); d.className = 'v13-layer'; d.id = 'v13Layer'; d.innerHTML = html; D.body.appendChild(d);
    layer = { el: d, onClose: onClose };
    D.documentElement.style.overflow = 'hidden';
    return d;
  }
  function closeLayer() {
    if (!layer) return; var l = layer; layer = null;
    try { if (l.onClose) l.onClose(); } catch (e) {}
    l.el.remove(); D.documentElement.style.overflow = '';
  }
  A.layerOpen = function () { return !!layer; }; A.closeLayer = closeLayer;

  /* ---------------- create menu ---------------- */
  A.openCreate = function () {
    var b = '<div class="v13-stickers" style="grid-template-columns:repeat(2,1fr)">' +
      '<button type="button" class="w" style="grid-column:span 1;min-height:76px" data-v13="create-post">📷<br>Photo post</button>' +
      '<button type="button" class="w" style="grid-column:span 1;min-height:76px" data-v13="camera">📸<br>Camera & story</button>' +
      '<button type="button" class="w" style="grid-column:span 1;min-height:76px" data-v13="addyours">✨<br>Add Yours</button>' +
      '<button type="button" class="w" style="grid-column:span 1;min-height:76px" data-v13="vibecheck">🎬<br>5s vibe check</button>' +
      '<button type="button" class="w" style="grid-column:span 1;min-height:76px" data-v13="checkin">📍<br>Check in</button>' +
      '<button type="button" class="w" style="grid-column:span 1;min-height:76px" data-v13="text-post">✍️<br>Text post</button></div>';
    A.openBottom('Create', b, '', { auto: true });
  };
  A.on('create', A.openCreate);
  A.on('text-post', function () { A.closeBottom(); try { openComposer(); } catch (e) {} });

  /* ---------------- create post: pick → crop → edit → details ---------------- */
  var P = null; // { items:[{file,img,ed,url}], aspect, cur, step }
  function pickFiles(multiple, cb, capture) {
    var inp = D.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; if (multiple) inp.multiple = true; if (capture) inp.setAttribute('capture', 'environment');
    inp.style.display = 'none'; D.body.appendChild(inp);
    inp.onchange = function () { var f = Array.from(inp.files || []); inp.remove(); if (f.length) cb(f); };
    inp.click();
    setTimeout(function () { if (D.body.contains(inp) && !inp.files.length) {} }, 60000);
  }
  A.pickFiles = pickFiles;
  A.on('create-post', function () { A.closeBottom(); if (A.needSignIn()) return; pickFiles(true, function (files) { startPost(files); }); });
  async function startPost(files, opts) {
    opts = opts || {};
    if (files.length > MAX_PHOTOS) { toast('Up to ' + MAX_PHOTOS + ' photos per post. Using the first ' + MAX_PHOTOS + '.'); files = files.slice(0, MAX_PHOTOS); }
    var items = [];
    for (var i = 0; i < files.length; i++) {
      try { var img = await loadImage(files[i]); items.push({ img: img, ed: { crop: { s: 1, x: 0, y: 0 }, rot: 0, filter: 'orig', adj: {} }, prev: null }); }
      catch (e) { toast((e && e.message) || 'Could not open one photo. Please choose a JPEG.'); }
    }
    if (!items.length) return;
    items.forEach(function (it) { it.prev = renderTo(it.img, { crop: { s: 1, x: 0, y: 0 }, rot: 0 }, 'fit', 900).toDataURL('image/jpeg', 0.85); });
    var d0 = dims(items[0].img), r0 = d0.w / d0.h;
    P = { items: items, aspect: opts.aspect || (r0 > 1.3 ? '1.91:1' : r0 > 0.9 ? '1:1' : r0 > 0.78 ? '4:5' : '3:4'), cur: 0, step: 'crop', caption: opts.caption || '', place: opts.place || null, tags: '', story: false, collab: null, kind: opts.kind || 'post', eventId: opts.eventId || null };
    paintPost();
  }
  A.startPost = startPost;
  function thumbsHtml() {
    return '<div class="v13-film" id="v13Film">' + P.items.map(function (it, i) { return '<button type="button" class="v13-th' + (i === P.cur ? ' on' : '') + '" data-v13="p-sel" data-i="' + i + '"><img src="' + it.prev + '" alt=""><i>' + (i + 1) + '</i></button>'; }).join('') +
      (P.items.length < MAX_PHOTOS ? '<button type="button" class="v13-th" data-v13="p-add" style="font-size:1.6rem;color:#fff">＋</button>' : '') + '</div>' +
      (P.items.length > 1 ? '<div class="v13-hint">Hold and drag a photo to reorder · first photo sets the shape</div>' : '');
  }
  function paintPost() {
    if (!P) return;
    var st = P.step, title = st === 'crop' ? 'Crop' : st === 'edit' ? 'Edit' : 'New post';
    var top = '<div class="v13-ltop"><button type="button" data-v13="p-back">' + (st === 'crop' ? '✕' : '←') + '</button><h3>' + title + '</h3><button type="button" class="v13-next" data-v13="p-next">' + (st === 'details' ? 'Share' : 'Next') + '</button></div>';
    if (st === 'details') { openLayer(top + detailsHtml(), function () {}); wireDetails(); return; }
    var bot = st === 'crop'
      ? '<div class="v13-seg13">' + ['fit', '1:1', '4:5', '3:4', '1.91:1'].map(function (a) { return '<button type="button" data-v13="p-aspect" data-a="' + a + '" class="' + (P.aspect === a ? 'on' : '') + '">' + (a === 'fit' ? '⤢ Original' : a) + '</button>'; }).join('') + '<button type="button" data-v13="p-rot">⟳ Rotate</button></div>'
      : '<div class="v13-seg13"><button type="button" data-v13="p-etab" data-t="filters" class="' + (P.etab !== 'adjust' ? 'on' : '') + '">Filters</button><button type="button" data-v13="p-etab" data-t="adjust" class="' + (P.etab === 'adjust' ? 'on' : '') + '">Adjust</button><button type="button" data-v13="p-apply-all">Apply to all</button></div><div id="v13EditTools"></div>';
    openLayer(top + '<div class="v13-stage" id="v13Stage"><div class="v13-frame" id="v13Frame"><img id="v13Img" alt=""><div class="v13-grid"></div></div></div><div class="v13-lbot">' + bot + thumbsHtml() + '</div>', function () {});
    layoutFrame(); wireCrop(); wireReorder();
    if (st === 'edit') paintEditTools();
  }
  function layoutFrame() {
    var it = P.items[P.cur], stage = $('v13Stage'), fr = $('v13Frame'), im = $('v13Img'); if (!stage || !fr) return;
    var sw = stage.clientWidth, sh = stage.clientHeight, r = cropRect(it.img, it.ed, P.aspect), ar = r.w / r.h;
    var fw = sw, fh = sw / ar; if (fh > sh) { fh = sh; fw = sh * ar; }
    fr.style.width = fw + 'px'; fr.style.height = fh + 'px';
    // show a cheap preview of the rotated full image, positioned so the crop rect fills the frame
    if (!it.rotPrev || it.rotPrevRot !== it.ed.rot) { it.rotPrev = renderTo(it.img, { crop: { s: 1 }, rot: it.ed.rot }, 'fit', 1200).toDataURL('image/jpeg', 0.85); it.rotPrevRot = it.ed.rot; }
    im.src = it.rotPrev;
    var k = fw / r.w;
    im.style.width = (r.iw * k) + 'px'; im.style.height = (r.ih * k) + 'px';
    im.style.transform = 'translate(' + (-r.x * k) + 'px,' + (-r.y * k) + 'px)';
    im.style.filter = cssFilter(it.ed);
    fr.querySelector('.v13-grid').style.display = P.step === 'crop' ? '' : 'none';
    var vig = fr.querySelector('.v13-vig'); if (vig) vig.remove();
    var a = it.ed.adj || {};
    if (a.vignette || a.warmth || a.fade) fr.insertAdjacentHTML('beforeend', '<div class="v13-vig" style="position:absolute;inset:0;pointer-events:none;background:' + (a.vignette ? 'radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(0,0,0,' + (a.vignette / 120) + ') 100%)' : 'none') + (a.warmth ? ',' + (a.warmth > 0 ? 'rgba(255,150,40,' + a.warmth / 300 + ')' : 'rgba(60,140,255,' + (-a.warmth / 300) + ')') : '') + (a.fade ? ',rgba(255,255,255,' + a.fade / 400 + ')' : '') + '"></div>');
  }
  function wireCrop() {
    var stage = $('v13Stage'); if (!stage || P.step !== 'crop') return;
    var pts = {}, start = null;
    stage.addEventListener('pointerdown', function (e) { stage.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; start = snap(); });
    stage.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !start) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts), it = P.items[P.cur], c = it.ed.crop, fr = $('v13Frame');
      if (ids.length === 1) {
        var p = pts[ids[0]], r = cropRect(it.img, { crop: start.c, rot: it.ed.rot }, P.aspect);
        var k = fr.clientWidth / r.w, maxX = (r.iw - r.w) / 2 || 1, maxY = (r.ih - r.h) / 2 || 1;
        c.x = clamp(start.c.x - (p.x - start.p[0].x) / k / maxX, -1, 1); c.y = clamp(start.c.y - (p.y - start.p[0].y) / k / maxY, -1, 1);
      } else if (ids.length >= 2 && start.p.length >= 2) {
        var a = pts[ids[0]], b = pts[ids[1]], d0 = dist(start.p[0], start.p[1]), d1 = dist(a, b);
        c.s = clamp(start.c.s * (d1 / (d0 || 1)), 1, 5);
      }
      layoutFrame();
    });
    function end(e) { delete pts[e.pointerId]; start = Object.keys(pts).length ? snap() : null; }
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', function (e) { var c = P.items[P.cur].ed.crop; c.s = clamp(c.s * (e.deltaY < 0 ? 1.08 : 0.93), 1, 5); layoutFrame(); e.preventDefault(); }, { passive: false });
    function snap() { var c = P.items[P.cur].ed.crop; return { c: { s: c.s, x: c.x, y: c.y }, p: Object.keys(pts).map(function (k) { return { x: pts[k].x, y: pts[k].y }; }) }; }
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function wireReorder() {
    var film = $('v13Film'); if (!film || P.items.length < 2) return;
    var drag = null, timer = null;
    film.addEventListener('pointerdown', function (e) {
      var th = e.target.closest('.v13-th[data-i]'); if (!th) return;
      var i = +th.getAttribute('data-i');
      timer = setTimeout(function () { drag = { i: i, el: th }; th.classList.add('drag'); A.haptic(); }, 220);
    });
    film.addEventListener('pointermove', function (e) {
      if (!drag) { return; }
      e.preventDefault();
      var over = D.elementFromPoint(e.clientX, e.clientY), th = over && over.closest && over.closest('.v13-th[data-i]');
      if (th && +th.getAttribute('data-i') !== drag.i) {
        var j = +th.getAttribute('data-i'), it = P.items.splice(drag.i, 1)[0]; P.items.splice(j, 0, it);
        P.cur = j; drag.i = j; repaintFilm();
        drag.el = film.querySelector('.v13-th[data-i="' + j + '"]'); if (drag.el) drag.el.classList.add('drag');
      }
    });
    function end() { clearTimeout(timer); if (drag) { drag = null; repaintFilm(); layoutFrame(); } }
    film.addEventListener('pointerup', end); film.addEventListener('pointercancel', end); film.addEventListener('pointerleave', function () { clearTimeout(timer); });
  }
  function repaintFilm() { var f = $('v13Film'); if (!f) return; var tmp = D.createElement('div'); tmp.innerHTML = thumbsHtml(); f.replaceWith(tmp.firstChild); var h = D.querySelector('#v13Layer .v13-hint'); if (h && tmp.querySelector('.v13-hint')) {} wireReorder(); }
  function paintEditTools() {
    var box = $('v13EditTools'); if (!box) return; var it = P.items[P.cur];
    if (P.etab === 'adjust') {
      var a = it.ed.adj || (it.ed.adj = {});
      box.innerHTML = [['bright', '☀ Brightness'], ['contrast', '◐ Contrast'], ['sat', '🎨 Saturation'], ['warmth', '🌡 Warmth'], ['fade', '🌫 Fade'], ['vignette', '◉ Vignette']].map(function (x) {
        var min = (x[0] === 'fade' || x[0] === 'vignette') ? 0 : -100;
        return '<div class="v13-sl"><span>' + x[1] + '</span><input type="range" min="' + min + '" max="100" value="' + (a[x[0]] || 0) + '" data-adj="' + x[0] + '"><b>' + (a[x[0]] || 0) + '</b></div>';
      }).join('');
      box.querySelectorAll('input[data-adj]').forEach(function (r) { r.addEventListener('input', function () { a[r.getAttribute('data-adj')] = +r.value; r.nextElementSibling.textContent = r.value; layoutFrame(); }); });
    } else {
      var small = it.small || (it.small = renderTo(it.img, { crop: it.ed.crop, rot: it.ed.rot }, P.aspect, 160).toDataURL('image/jpeg', 0.8));
      box.innerHTML = '<div class="v13-fl">' + FILTERS.map(function (f) { return '<button type="button" data-v13="p-filter" data-f="' + f.id + '" class="' + (it.ed.filter === f.id ? 'on' : '') + '"><img src="' + small + '" style="filter:' + cssFilter({ filter: f.id }) + '" alt="">' + esc(f.name) + '</button>'; }).join('') + '</div>';
    }
  }
  function detailsHtml() {
    var cover = renderTo(P.items[0].img, P.items[0].ed, P.aspect, 300).toDataURL('image/jpeg', 0.8);
    return '<div class="v13-details"><div class="v13-cap"><img src="' + cover + '" alt=""><textarea id="v13Cap" maxlength="2000" placeholder="Write a caption… #tags work too">' + esc(P.caption) + '</textarea></div>' +
      '<div class="v13-field"><label>📍 Check in / location</label><input id="v13Place" maxlength="80" placeholder="Venue or place" value="' + esc(P.place ? P.place.name : '') + '" list="v13PlaceList"><datalist id="v13PlaceList">' + placeOptions() + '</datalist></div>' +
      '<div class="v13-field"><label>#️⃣ Tags (comma separated)</label><input id="v13Tags" maxlength="200" placeholder="amapiano, jozi" value="' + esc(P.tags) + '"></div>' +
      '<div class="v13-field"><label>🤝 Collab with (their @handle)</label><input id="v13Collab" maxlength="40" placeholder="@handle (they accept to show it on their profile)" value="' + esc(P.collabHandle || '') + '"></div>' +
      '<div class="v13-opt"><label for="v13AlsoStory">⭕ Also share to your story</label><input type="checkbox" id="v13AlsoStory"' + (P.story ? ' checked' : '') + '></div>' +
      '<p class="v13-note">Photos are resized to 1080 px with a small grid thumbnail to keep the app fast and light on data.</p></div>';
  }
  function placeOptions() {
    var list = []; try { list = allKnownPlaces(); } catch (e) {}
    var seen = {}; return list.slice(0, 300).filter(function (p) { if (!p.name || seen[p.name]) return false; seen[p.name] = 1; return true; }).map(function (p) { return '<option value="' + esc(p.name) + '">' + esc(p.city || '') + '</option>'; }).join('');
  }
  A.placeOptions = placeOptions;
  function findPlace(name) {
    if (!name) return null; var list = []; try { list = allKnownPlaces(); } catch (e) {}
    var p = list.filter(function (x) { return x.name && x.name.toLowerCase() === name.toLowerCase(); })[0];
    return p ? { name: p.name, city: p.city || '', lat: p.lat, lon: p.lon, key: A.slug(p.name) } : { name: name, city: A.myCity(), key: A.slug(name) };
  }
  A.findPlace = findPlace;
  function wireDetails() {}
  A.on('p-sel', function (t) { if (!P) return; P.cur = +t.getAttribute('data-i'); D.querySelectorAll('#v13Film .v13-th').forEach(function (b, i) { b.classList.toggle('on', i === P.cur); }); layoutFrame(); if (P.step === 'edit') paintEditTools(); });
  A.on('p-add', function () { pickFiles(true, async function (files) { for (var i = 0; i < files.length && P.items.length < MAX_PHOTOS; i++) { try { var img = await loadImage(files[i]); P.items.push({ img: img, ed: { crop: { s: 1, x: 0, y: 0 }, rot: 0, filter: 'orig', adj: {} }, prev: renderTo(img, { crop: { s: 1 } }, 'fit', 300).toDataURL('image/jpeg', 0.8) }); } catch (e) { toast('Could not open one photo'); } } paintPost(); }); });
  A.on('p-aspect', function (t) { P.aspect = t.getAttribute('data-a'); P.items.forEach(function (it) { it.small = null; }); paintPost(); });
  A.on('p-rot', function () { var it = P.items[P.cur]; it.ed.rot = ((it.ed.rot || 0) + 90) % 360; it.ed.crop = { s: 1, x: 0, y: 0 }; it.small = null; layoutFrame(); });
  A.on('p-etab', function (t) { P.etab = t.getAttribute('data-t'); D.querySelectorAll('[data-v13="p-etab"]').forEach(function (b) { b.classList.toggle('on', b === t); }); paintEditTools(); });
  A.on('p-filter', function (t) { P.items[P.cur].ed.filter = t.getAttribute('data-f'); layoutFrame(); paintEditTools(); });
  A.on('p-apply-all', function () { var src = P.items[P.cur].ed; P.items.forEach(function (it) { it.ed.filter = src.filter; it.ed.adj = Object.assign({}, src.adj); }); toast('Applied to all photos'); });
  A.on('p-back', function () { if (!P) return closeLayer(); if (P.step === 'crop') { if (confirm('Discard this post?')) { P = null; closeLayer(); } } else { saveDetails(); P.step = P.step === 'details' ? 'edit' : 'crop'; paintPost(); } });
  A.on('p-next', function () { if (!P) return; if (P.step === 'crop') { P.step = 'edit'; P.items.forEach(function (it) { it.small = null; }); paintPost(); } else if (P.step === 'edit') { P.step = 'details'; paintPost(); } else sharePost(); });
  function saveDetails() {
    if (!$('v13Cap')) return;
    P.caption = $('v13Cap').value; P.tags = $('v13Tags').value; P.story = $('v13AlsoStory').checked; P.collabHandle = $('v13Collab').value.trim();
    var pl = $('v13Place').value.trim(); P.place = pl ? findPlace(pl) : null;
  }
  var posting = false;
  async function sharePost() {
    if (posting) return; saveDetails(); if (A.needSignIn()) return;
    posting = true; var btn = D.querySelector('[data-v13="p-next"]'); if (btn) { btn.disabled = true; btn.textContent = 'Posting…'; }
    try {
      var uid = me(), base = uid + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), rows = [], cover = null;
      for (var i = 0; i < P.items.length; i++) {
        var ex = await exportPhoto(P.items[i].img, P.items[i].ed, P.aspect);
        var fp = base + '-' + i + '.jpg', tp = base + '-' + i + '_thumb.jpg';
        var u1 = await sb().storage.from('post-images').upload(fp, ex.full.blob, { contentType: 'image/jpeg' }); if (u1.error) throw u1.error;
        var u2 = await sb().storage.from('post-images').upload(tp, ex.thumb.blob, { contentType: 'image/jpeg' }); if (u2.error) throw u2.error;
        rows.push({ path: fp, thumb_path: tp, position: i, width: ex.full.w, height: ex.full.h, edit_meta: { filter: P.items[i].ed.filter, adj: P.items[i].ed.adj, aspect: P.aspect } });
        if (i === 0) cover = ex.full.blob;
        if (btn) btn.textContent = 'Posting ' + (i + 1) + '/' + P.items.length;
      }
      var tags = String(P.tags || '').split(',').map(function (t) { return t.trim().replace(/^#/, '').toLowerCase(); }).filter(Boolean);
      (P.caption.match(/#([\p{L}0-9_]{2,40})/gu) || []).forEach(function (h) { var t = h.slice(1).toLowerCase(); if (tags.indexOf(t) < 0) tags.push(t); });
      var row = { author_id: uid, body: P.caption.slice(0, 2000), image_path: rows[0].path, location: P.place ? P.place.name : (A.myCity() || null), city: P.place ? (P.place.city || null) : (A.myCity() || null),
        country: (typeof countryId === 'function' ? countryId() : null), tags: tags.slice(0, 12), client_id: 'v13-' + Date.now().toString(36), aspect: P.aspect, place_name: P.place ? P.place.name : null,
        place_lat: P.place && P.place.lat != null ? P.place.lat : null, place_lon: P.place && P.place.lon != null ? P.place.lon : null };
      if (P.kind === 'dump') { row.kind = 'dump'; row.event_id = P.eventId; }
      var ins = await sb().from('posts').insert(row).select('id').single(); if (ins.error) throw ins.error;
      var pid = ins.data.id;
      var mr = await sb().from('post_media').insert(rows.map(function (r) { return Object.assign({ post_id: pid, author_id: uid }, r); })); if (mr.error) throw mr.error;
      if (P.place) await sb().from('check_ins').insert({ user_id: uid, place_name: P.place.name, venue_key: P.place.key, city: P.place.city || null, lat: P.place.lat != null ? P.place.lat : null, lon: P.place.lon != null ? P.place.lon : null, post_id: pid });
      if (P.collabHandle) {
        var h = P.collabHandle.replace(/^@/, '').toLowerCase();
        var pr = await sb().from('people_directory').select('id,display_name').eq('handle', h).maybeSingle();
        if (pr.data) { var c = await sb().from('post_collabs').insert({ post_id: pid, user_id: pr.data.id }); toast(c.error ? 'Collab invite not sent: ' + c.error.message : 'Collab invite sent to ' + pr.data.display_name); }
        else toast('No member with @' + h + ' — posted without a collab.');
      }
      if (P.story && A.uploadStory) { try { await A.uploadStory({ blob: (await exportPhotoStory(P.items[0])).blob, type: 'image', caption: P.caption.slice(0, 300), postId: pid, place: P.place }); } catch (e) {} }
      P = null; closeLayer(); toast('Posted 🎉'); A.invalidateFresh && A.invalidateFresh();
      try { await avCloud.pullFeed(true); } catch (e) {}
      try { showTab('feed'); } catch (e) {}
    } catch (e) {
      toast('Could not post: ' + ((e && e.message) || e));
      if (btn) { btn.disabled = false; btn.textContent = 'Share'; }
    } finally { posting = false; }
  }
  async function exportPhotoStory(it) {
    var c = renderTo(it.img, it.ed, P ? P.aspect : 'fit', 1080), out = D.createElement('canvas'); out.width = 1080; out.height = 1920;
    var x = out.getContext('2d'), g = x.createLinearGradient(0, 0, 1080, 1920); g.addColorStop(0, '#2a1446'); g.addColorStop(1, '#4a1010'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
    var s = Math.min(960 / c.width, 1500 / c.height), w = c.width * s, h = c.height * s; x.drawImage(c, (1080 - w) / 2, (1920 - h) / 2, w, h);
    return await encode(out, 350000);
  }

  /* ---------------- camera ---------------- */
  var CAM = null;
  A.cameraOpen = function () { return !!CAM; };
  A.closeCamera = function () { stopCam(); closeLayer(); };
  function stopCam() { if (!CAM) return; try { if (CAM.rec && CAM.rec.state !== 'inactive') CAM.rec.stop(); } catch (e) {} if (CAM.stream) CAM.stream.getTracks().forEach(function (t) { t.stop(); }); clearInterval(CAM.recTimer); CAM = null; }
  A.on('camera', function () { A.closeBottom(); openCamera({ mode: 'story' }); });
  A.on('addyours', function () { A.closeBottom(); openCamera({ mode: 'story', addYours: A.addYoursPrompt() }); });
  A.on('vibecheck', function () { A.closeBottom(); if (A.needSignIn()) return; A.pickVenue ? A.pickVenue(function (v) { openCamera({ mode: 'vibe', venue: v }); }) : openCamera({ mode: 'vibe' }); });
  async function openCamera(opts) {
    opts = opts || {};
    var vibe = opts.mode === 'vibe';
    var html = '<div class="v13-ltop"><button type="button" data-v13="cam-close">✕</button><h3>' + (vibe ? '🎬 Vibe check · ' + esc(opts.venue ? opts.venue.name : '') : opts.addYours ? '✨ ' + esc(opts.addYours) : 'Camera') + '</h3><button type="button" data-v13="cam-native" title="Full-quality camera">HQ</button></div>' +
      '<div class="v13-stage v13-cam" id="v13CamStage"><video id="v13Vid" playsinline muted autoplay></video><div class="v13-grid" id="v13CamGrid" style="display:none;position:absolute;inset:0"></div>' +
      '<div class="v13-side"><button type="button" data-v13="cam-flash" id="v13Fl" aria-label="Flash">⚡</button><button type="button" data-v13="cam-grid" aria-label="Grid">▦</button><button type="button" data-v13="cam-timer" id="v13Tm" aria-label="Timer">⏱</button><button type="button" data-v13="cam-beauty" id="v13Bt" aria-label="Soft beauty">✨</button></div>' +
      '<div class="v13-zoom" id="v13Zoom">1×</div><div class="v13-flash" id="v13Flash"></div></div>' +
      '<div class="v13-lbot"><div class="v13-seg13" id="v13CamF">' + FILTERS.slice(0, 9).map(function (f, i) { return '<button type="button" data-v13="cam-filter" data-f="' + f.id + '" class="' + (i === 0 ? 'on' : '') + '">' + esc(f.name) + '</button>'; }).join('') + '</div>' +
      '<div class="v13-shut"><button type="button" class="v13-round" data-v13="cam-gallery" aria-label="Gallery">🖼</button><button type="button" class="v13-sbtn" id="v13Shut" aria-label="Tap for photo, hold for video"><svg viewBox="0 0 78 78"><circle id="v13Ring" cx="39" cy="39" r="36" fill="none" stroke="#ef4444" stroke-width="5" stroke-dasharray="226" stroke-dashoffset="226"/></svg></button><button type="button" class="v13-round" data-v13="cam-flip" aria-label="Flip camera">🔄</button></div>' +
      '<div class="v13-hint">' + (vibe ? 'Hold to record a 5-second clip' : 'Tap for photo · hold for video (up to 15 s) · pinch to zoom') + '</div></div>';
    openLayer(html, stopCam);
    CAM = { opts: opts, facing: vibe ? 'environment' : (opts.facing || 'environment'), flash: 'off', timer: 0, filter: 'orig', beauty: false, zoom: 1 };
    wireShutter(); wirePinch();
    await startStream();
  }
  A.openCamera = openCamera;
  async function startStream() {
    if (!CAM) return;
    if (CAM.stream) CAM.stream.getTracks().forEach(function (t) { t.stop(); });
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
      CAM.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: CAM.facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: CAM.opts.mode !== 'post' });
    } catch (e) {
      try { CAM.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: CAM.facing }, audio: false }); }
      catch (e2) { toast('Camera not available. Opening your phone camera instead.'); var o = CAM.opts; A.closeCamera(); return nativeCapture(o); }
    }
    if (!CAM) { return; }
    var v = $('v13Vid'); v.srcObject = CAM.stream; v.classList.toggle('v13-mirror', CAM.facing === 'user');
    try { await v.play(); } catch (e) {}
    var tr = CAM.stream.getVideoTracks()[0], caps = tr && tr.getCapabilities ? tr.getCapabilities() : {};
    CAM.torch = !!caps.torch; CAM.zoomCap = caps.zoom || null;
    applyPreviewFilter();
  }
  function applyPreviewFilter() { var v = $('v13Vid'); if (v && CAM) v.style.filter = cssFilter({ filter: CAM.filter, beauty: CAM.beauty }) + (CAM.beauty ? ' blur(0.4px)' : ''); if (v && CAM && !CAM.zoomCap) v.style.transform = (CAM.facing === 'user' ? 'scaleX(-1) ' : '') + 'scale(' + CAM.zoom + ')'; }
  function wirePinch() {
    var st = $('v13CamStage'), pts = {}, z0 = 1, d0 = 0;
    st.addEventListener('pointerdown', function (e) { pts[e.pointerId] = e; var k = Object.keys(pts); if (k.length === 2) { d0 = dist({ x: pts[k[0]].clientX, y: pts[k[0]].clientY }, { x: pts[k[1]].clientX, y: pts[k[1]].clientY }); z0 = CAM.zoom; } });
    st.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !CAM) return; pts[e.pointerId] = e; var k = Object.keys(pts); if (k.length < 2 || !d0) return;
      var d1 = dist({ x: pts[k[0]].clientX, y: pts[k[0]].clientY }, { x: pts[k[1]].clientX, y: pts[k[1]].clientY });
      var max = CAM.zoomCap ? CAM.zoomCap.max : 4, min = CAM.zoomCap ? CAM.zoomCap.min : 1;
      CAM.zoom = clamp(z0 * d1 / d0, min, Math.min(max, 8));
      $('v13Zoom').textContent = CAM.zoom.toFixed(1) + '×';
      if (CAM.zoomCap) { try { CAM.stream.getVideoTracks()[0].applyConstraints({ advanced: [{ zoom: CAM.zoom }] }); } catch (er) {} } else applyPreviewFilter();
    });
    function up(e) { delete pts[e.pointerId]; if (Object.keys(pts).length < 2) d0 = 0; }
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  }
  function wireShutter() {
    var b = $('v13Shut'), holdT = null, holding = false;
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); holding = false; holdT = setTimeout(function () { holding = true; startRec(); }, 320); });
    function up() { clearTimeout(holdT); if (holding) stopRec(); else if (CAM && !CAM.recording) { if (CAM.opts.mode === 'vibe') toast('Hold the button to record your 5-second vibe check'); else snapWithTimer(); } holding = false; }
    b.addEventListener('pointerup', up); b.addEventListener('pointerleave', function () { if (holding) up(); else clearTimeout(holdT); });
  }
  function snapWithTimer() {
    if (!CAM) return;
    if (!CAM.timer) return snap();
    var n = CAM.timer, st = $('v13CamStage'), el = D.createElement('div'); el.className = 'v13-count'; st.appendChild(el);
    (function tick() { if (!CAM) return el.remove(); el.textContent = n; if (n-- <= 0) { el.remove(); snap(); } else setTimeout(tick, 1000); })();
  }
  async function snap() {
    if (!CAM) return; var v = $('v13Vid'); if (!v || !v.videoWidth) return toast('Camera is starting…');
    var useTorch = CAM.flash === 'on' && CAM.torch && CAM.facing !== 'user', screen = CAM.flash === 'on' && (!CAM.torch || CAM.facing === 'user');
    if (useTorch) { try { await CAM.stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: true }] }); await wait(350); } catch (e) {} }
    if (screen) { $('v13Flash').style.opacity = '1'; await wait(260); }
    var vw = v.videoWidth, vh = v.videoHeight, tw = 1080, th = 1920, s = Math.max(tw / vw, th / vh) * (CAM.zoomCap ? 1 : CAM.zoom);
    var c = D.createElement('canvas'); c.width = tw; c.height = th; var x = c.getContext('2d');
    x.save(); if (CAM.facing === 'user') { x.translate(tw, 0); x.scale(-1, 1); }
    x.drawImage(v, (tw - vw * s) / 2, (th - vh * s) / 2, vw * s, vh * s); x.restore();
    if (screen) $('v13Flash').style.opacity = '0';
    if (useTorch) { try { CAM.stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: false }] }); } catch (e) {} }
    if (CAM.beauty) beautify(x, tw, th);
    applyMatrix(x, tw, th, matrixFor({ filter: CAM.filter, beauty: CAM.beauty }));
    A.haptic();
    var opts = CAM.opts; A.closeCamera();
    if (opts.mode === 'post') { var b = await toBlob(c, 0.92); return startPost([new File([b], 'cam.jpg', { type: 'image/jpeg' })]); }
    openStoryEditor({ canvas: c, type: 'image', addYours: opts.addYours });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function pickMime() { var l = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm']; for (var i = 0; i < l.length; i++) if (W.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(l[i])) return l[i]; return ''; }
  function startRec() {
    if (!CAM || !CAM.stream) return; if (!W.MediaRecorder) { toast('Video recording is not supported on this device'); return; }
    var mime = pickMime(), max = CAM.opts.mode === 'vibe' ? 5 : 15, chunks = [];
    try { CAM.rec = new MediaRecorder(CAM.stream, mime ? { mimeType: mime, videoBitsPerSecond: CAM.opts.mode === 'vibe' ? 1400000 : 900000, audioBitsPerSecond: 64000 } : undefined); } catch (e) { toast('Could not start recording'); return; }
    CAM.recording = true; CAM.recMime = (CAM.rec.mimeType || mime || 'video/mp4').split(';')[0];
    CAM.rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    CAM.rec.onstop = function () {
      var blob = new Blob(chunks, { type: CAM ? CAM.recMime : 'video/mp4' }), opts = CAM ? CAM.opts : {}, poster = grabPoster();
      A.closeCamera();
      if (blob.size > (opts.mode === 'vibe' ? 1500000 : 2000000)) { toast('That clip is too big. Try a shorter one.'); return; }
      if (opts.mode === 'vibe') return A.uploadVibeClip && A.uploadVibeClip(blob, poster, opts.venue);
      openStoryEditor({ video: blob, poster: poster, type: 'video', addYours: opts.addYours });
    };
    CAM.rec.start(250); $('v13Shut').classList.add('rec');
    var t0 = Date.now(), ring = $('v13Ring');
    CAM.recTimer = setInterval(function () { var p = (Date.now() - t0) / 1000 / max; if (ring) ring.setAttribute('stroke-dashoffset', String(226 * (1 - Math.min(1, p)))); if (p >= 1) stopRec(); }, 100);
  }
  function grabPoster() { try { var v = $('v13Vid'), c = D.createElement('canvas'); c.width = 360; c.height = 640; var x = c.getContext('2d'), s = Math.max(360 / v.videoWidth, 640 / v.videoHeight); x.drawImage(v, (360 - v.videoWidth * s) / 2, (640 - v.videoHeight * s) / 2, v.videoWidth * s, v.videoHeight * s); return c; } catch (e) { return null; } }
  function stopRec() { if (!CAM || !CAM.rec) return; clearInterval(CAM.recTimer); CAM.recording = false; try { CAM.rec.stop(); } catch (e) {} }
  function nativeCapture(opts) {
    pickFiles(false, async function (files) {
      try { var img = await loadImage(files[0]); if (opts && opts.mode === 'post') return startPost(files); var c = renderTo(img, { crop: { s: 1 } }, '9:16', 1920); openStoryEditor({ canvas: c, type: 'image', addYours: opts && opts.addYours }); }
      catch (e) { toast((e && e.message) || 'Could not open that photo'); }
    }, true);
  }
  A.on('cam-close', function () { A.closeCamera(); });
  A.on('cam-native', function () { var o = CAM ? CAM.opts : {}; A.closeCamera(); nativeCapture(o); });
  A.on('cam-flip', function () { if (!CAM) return; CAM.facing = CAM.facing === 'user' ? 'environment' : 'user'; CAM.zoom = 1; $('v13Zoom').textContent = '1×'; startStream(); });
  A.on('cam-flash', function (t) { if (!CAM) return; CAM.flash = CAM.flash === 'on' ? 'off' : 'on'; t.classList.toggle('on', CAM.flash === 'on'); toast(CAM.flash === 'on' ? (CAM.torch && CAM.facing !== 'user' ? 'Flash on' : 'Screen flash on') : 'Flash off'); });
  A.on('cam-grid', function (t) { var g = $('v13CamGrid'); var on = g.style.display === 'none'; g.style.display = on ? '' : 'none'; g.className = 'v13-grid'; t.classList.toggle('on', on); });
  A.on('cam-timer', function (t) { if (!CAM) return; CAM.timer = CAM.timer === 0 ? 3 : CAM.timer === 3 ? 10 : 0; t.textContent = CAM.timer ? CAM.timer + 's' : '⏱'; t.classList.toggle('on', !!CAM.timer); });
  A.on('cam-beauty', function (t) { if (!CAM) return; CAM.beauty = !CAM.beauty; t.classList.toggle('on', CAM.beauty); applyPreviewFilter(); toast(CAM.beauty ? 'Soft beauty on' : 'Soft beauty off'); });
  A.on('cam-filter', function (t) { if (!CAM) return; CAM.filter = t.getAttribute('data-f'); D.querySelectorAll('#v13CamF button').forEach(function (b) { b.classList.toggle('on', b === t); }); applyPreviewFilter(); });
  A.on('cam-gallery', function () { var o = CAM ? CAM.opts : {}; A.closeCamera(); pickFiles(o.mode === 'post', async function (files) { if (o.mode === 'post') return startPost(files); try { var img = await loadImage(files[0]); openStoryEditor({ canvas: renderTo(img, { crop: { s: 1 } }, '9:16', 1920), type: 'image', addYours: o.addYours }); } catch (e) { toast((e && e.message) || 'Could not open that photo'); } }); });

  /* ---------------- story editor ---------------- */
  var SE = null;
  var STICKERS = ['🔥', '😍', '💃', '🕺', '🎶', '🥂', '🍾', '🇿🇦', '🇳🇬', '🇬🇭', '🇰🇪', '🇿🇼', '❤️', '😂', '🙌', '✨', '🌙', '☀️', '🍖', '💯'];
  var WORDS = ['Yoh!', 'Awe!', 'Ke Dezemba', 'Sho’t left', 'Lekker', 'Eish', 'Vibes only', 'Amapiano Friday'];
  var LENSES = [['😎', 'Sunglasses'], ['👑', 'Crown'], ['🎅', 'Dezemba hat'], ['🌸', 'Flower crown'], ['🐰', 'Bunny ears']];
  var FONTS = ['-apple-system,system-ui,sans-serif', 'Georgia,serif', '"Arial Black",Impact,sans-serif'];
  var COLORS = ['#ffffff', '#000000', '#ffb612', '#de3831', '#007a4d', '#002395', '#a78bfa', '#f472b6'];
  function openStoryEditor(src) {
    SE = { src: src, items: [], audience: 'all', filter: 'orig', place: null, stickers: [] };
    var media = src.type === 'video' ? '<video id="v13SeMedia" playsinline autoplay loop muted style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video>' : '<img id="v13SeMedia" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">';
    openLayer('<div class="v13-ltop"><button type="button" data-v13="se-close">←</button><h3></h3><button type="button" data-v13="se-text">Aa</button><button type="button" data-v13="se-stk">☺</button><button type="button" data-v13="se-save" aria-label="Save to phone">↓</button></div>' +
      '<div class="v13-stage"><div class="v13-frame" id="v13SeFrame" style="aspect-ratio:9/16;height:100%;max-height:100%;">' + media + '<div class="v13-trash" id="v13Trash">🗑</div></div></div>' +
      '<div class="v13-lbot">' + (src.type === 'image' ? '<div class="v13-seg13" id="v13SeF">' + FILTERS.slice(0, 9).map(function (f, i) { return '<button type="button" data-v13="se-filter" data-f="' + f.id + '" class="' + (i === 0 ? 'on' : '') + '">' + esc(f.name) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="v13-row" style="margin:8px 0 0"><button type="button" class="secondary" data-v13="se-aud" id="v13Aud" style="background:rgba(255,255,255,.08);color:#fff;border:0">👥 Everyone</button><button type="button" data-v13="se-post">Your story ›</button><button type="button" class="secondary" data-v13="se-send" style="background:rgba(255,255,255,.08);color:#fff;border:0">✈️ Send</button></div></div>', function () { SE = null; });
    var m = $('v13SeMedia');
    if (src.type === 'video') { m.src = URL.createObjectURL(src.video); } else { m.src = src.canvas.toDataURL('image/jpeg', 0.9); }
    if (src.addYours) addOverlay({ kind: 'ay', text: src.addYours });
  }
  A.openStoryEditor = openStoryEditor;
  function addOverlay(o) {
    var fr = $('v13SeFrame'); if (!fr || !SE) return;
    o.x = o.x == null ? 0.5 : o.x; o.y = o.y == null ? 0.4 : o.y; o.s = o.s || 1; o.r = o.r || 0;
    var el = D.createElement('div'); el.className = 'v13-ov ' + (o.kind === 'text' ? 'txt' : o.kind);
    if (o.kind === 'text') { el.textContent = o.text; el.style.color = o.color; el.style.fontFamily = FONTS[o.font || 0]; el.style.fontSize = '30px'; if (o.bg) el.style.background = o.color === '#000000' ? '#fff' : 'rgba(0,0,0,.55)'; }
    else if (o.kind === 'stk') el.textContent = o.text;
    else if (o.kind === 'poll') el.innerHTML = esc(o.text) + '<div class="o"><span>' + esc(o.a) + '</span><span>' + esc(o.b) + '</span></div>';
    else if (o.kind === 'q') el.innerHTML = esc(o.text) + '<small>Tap to answer</small>';
    else if (o.kind === 'ay') el.innerHTML = '✨ Add Yours<br>' + esc(o.text) + '<small>Tap to add yours</small>';
    else if (o.kind === 'loc') { el.className = 'v13-ov txt'; el.textContent = '📍 ' + o.text; el.style.background = '#fff'; el.style.color = '#7c3aed'; el.style.fontSize = '22px'; }
    fr.appendChild(el); o.el = el; SE.items.push(o); place(o); dragify(o);
  }
  function place(o) { var fr = $('v13SeFrame'); o.el.style.left = (o.x * fr.clientWidth) + 'px'; o.el.style.top = (o.y * fr.clientHeight) + 'px'; o.el.style.transform = 'translate(-50%,-50%) rotate(' + o.r + 'rad) scale(' + o.s + ')'; }
  function dragify(o) {
    var pts = {}, st = null, trash = $('v13Trash');
    o.el.addEventListener('pointerdown', function (e) { e.stopPropagation(); o.el.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; st = snapO(); trash.classList.add('on'); });
    o.el.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !st) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var fr = $('v13SeFrame'), k = Object.keys(pts);
      if (k.length === 1) { o.x = clamp(st.x + (pts[k[0]].x - st.p[0].x) / fr.clientWidth, 0.02, 0.98); o.y = clamp(st.y + (pts[k[0]].y - st.p[0].y) / fr.clientHeight, 0.02, 0.98); }
      else if (st.p.length >= 2) {
        var a = pts[k[0]], b = pts[k[1]];
        o.s = clamp(st.s * dist(a, b) / (dist(st.p[0], st.p[1]) || 1), 0.4, 4);
        o.r = st.r + Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(st.p[1].y - st.p[0].y, st.p[1].x - st.p[0].x);
      }
      place(o);
      var tr = trash.getBoundingClientRect(); trash.classList.toggle('hot', e.clientY > tr.top - 10 && Math.abs(e.clientX - (tr.left + tr.width / 2)) < 50);
    });
    function up(e) {
      delete pts[e.pointerId];
      if (!Object.keys(pts).length) { if (trash.classList.contains('hot')) { o.el.remove(); SE.items = SE.items.filter(function (x) { return x !== o; }); if (o.kind === 'loc') SE.place = null; } trash.classList.remove('on', 'hot'); st = null; }
      else st = snapO();
    }
    o.el.addEventListener('pointerup', up); o.el.addEventListener('pointercancel', up);
    function snapO() { return { x: o.x, y: o.y, s: o.s, r: o.r, p: Object.keys(pts).map(function (k) { return pts[k]; }) }; }
  }
  A.on('se-close', function () { if (confirm('Discard this story?')) closeLayer(); });
  A.on('se-filter', function (t) { if (!SE) return; SE.filter = t.getAttribute('data-f'); D.querySelectorAll('#v13SeF button').forEach(function (b) { b.classList.toggle('on', b === t); }); $('v13SeMedia').style.filter = cssFilter({ filter: SE.filter }); });
  A.on('se-aud', function (t) { if (!SE) return; SE.audience = SE.audience === 'all' ? 'close' : 'all'; t.textContent = SE.audience === 'all' ? '👥 Everyone' : '💚 Close friends'; t.style.background = SE.audience === 'close' ? '#16a34a' : 'rgba(255,255,255,.08)'; });
  A.on('se-text', function () {
    var b = A.openBottom('Add text', '<textarea id="v13SeTxt" maxlength="140" style="width:100%;min-height:80px" placeholder="Type something"></textarea><div class="v13-colors">' + COLORS.map(function (c, i) { return '<button type="button" data-v13="se-col" data-c="' + c + '" style="background:' + c + (i === 0 ? ';outline:3px solid #ffb612' : '') + '"></button>'; }).join('') + '</div>' +
      '<div class="v13-seg13" style="justify-content:center"><button type="button" class="on" data-v13="se-font" data-f="0">Classic</button><button type="button" data-v13="se-font" data-f="1">Serif</button><button type="button" data-v13="se-font" data-f="2">Bold</button><button type="button" data-v13="se-bg">Background</button></div>',
      '<button type="button" style="width:100%" data-v13="se-text-add">Add</button>', { auto: true });
    A._seTxt = { color: '#ffffff', font: 0, bg: false }; setTimeout(function () { var t = $('v13SeTxt'); if (t) t.focus(); }, 50);
  });
  A.on('se-col', function (t) { A._seTxt.color = t.getAttribute('data-c'); D.querySelectorAll('[data-v13="se-col"]').forEach(function (b) { b.style.outline = b === t ? '3px solid #ffb612' : ''; }); });
  A.on('se-font', function (t) { A._seTxt.font = +t.getAttribute('data-f'); D.querySelectorAll('[data-v13="se-font"]').forEach(function (b) { b.classList.toggle('on', b === t); }); });
  A.on('se-bg', function (t) { A._seTxt.bg = !A._seTxt.bg; t.classList.toggle('on', A._seTxt.bg); });
  A.on('se-text-add', function () { var v = ($('v13SeTxt').value || '').trim(); A.closeBottom(); if (v) addOverlay(Object.assign({ kind: 'text', text: v }, A._seTxt)); });
  A.on('se-stk', function () {
    var b = '<div class="v13-stickers">' +
      '<button type="button" class="w" data-v13="se-loc">📍 Location / check in</button>' +
      '<button type="button" class="w" data-v13="se-poll">📊 Poll</button><button type="button" class="w" data-v13="se-q">❓ Questions</button><button type="button" class="w" data-v13="se-ay">✨ Add Yours</button>' +
      '<button type="button" class="w" data-v13="se-time">🕘 Time</button>' +
      WORDS.map(function (w) { return '<button type="button" class="w" style="grid-column:span 1;font-size:.78rem" data-v13="se-word" data-w="' + esc(w) + '">' + esc(w) + '</button>'; }).join('') +
      '<button type="button" class="w" style="font-size:.85rem;color:var(--muted)" disabled>Lenses (drag onto your face)</button>' +
      LENSES.map(function (l) { return '<button type="button" data-v13="se-emoji" data-e="' + l[0] + '" title="' + esc(l[1]) + '">' + l[0] + '</button>'; }).join('') +
      STICKERS.map(function (s) { return '<button type="button" data-v13="se-emoji" data-e="' + s + '">' + s + '</button>'; }).join('') + '</div>';
    A.openBottom('Stickers', b, '', {});
  });
  A.on('se-emoji', function (t) { A.closeBottom(); addOverlay({ kind: 'stk', text: t.getAttribute('data-e') }); });
  A.on('se-word', function (t) { A.closeBottom(); addOverlay({ kind: 'text', text: t.getAttribute('data-w'), color: '#ffb612', font: 2, bg: true }); });
  A.on('se-time', function () { A.closeBottom(); var d = new Date(); addOverlay({ kind: 'text', text: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), color: '#ffffff', font: 2, bg: true }); });
  A.on('se-loc', function () {
    A.openBottom('Location', '<input id="v13SeLoc" list="v13SeLocL" maxlength="80" placeholder="Venue or place" style="width:100%"><datalist id="v13SeLocL">' + placeOptions() + '</datalist><p class="v13-note">Tagging a venue also checks you in, so friends see it on Tonight.</p>', '<button type="button" style="width:100%" data-v13="se-loc-add">Add</button>', { auto: true });
  });
  A.on('se-loc-add', function () { var v = ($('v13SeLoc').value || '').trim(); A.closeBottom(); if (!v) return; SE.place = findPlace(v); addOverlay({ kind: 'loc', text: v, y: 0.7 }); });
  A.on('se-poll', function () { A.openBottom('Poll', '<input id="v13PQ" maxlength="80" placeholder="Ask a question" style="width:100%"><div class="v13-row"><input id="v13PA" maxlength="24" value="Yes" style="margin:0"><input id="v13PB" maxlength="24" value="No" style="margin:0"></div>', '<button type="button" style="width:100%" data-v13="se-poll-add">Add poll</button>', { auto: true }); });
  A.on('se-poll-add', function () { var q = $('v13PQ').value.trim() || 'Which one?', a = $('v13PA').value.trim() || 'Yes', b = $('v13PB').value.trim() || 'No'; A.closeBottom(); SE.items = SE.items.filter(function (x) { if (x.kind === 'poll') { x.el.remove(); return false; } return true; }); addOverlay({ kind: 'poll', text: q, a: a, b: b, y: 0.62 }); });
  A.on('se-q', function () { A.openBottom('Questions', '<input id="v13QQ" maxlength="80" value="Ask me anything" style="width:100%">', '<button type="button" style="width:100%" data-v13="se-q-add">Add</button>', { auto: true }); });
  A.on('se-q-add', function () { var q = $('v13QQ').value.trim() || 'Ask me anything'; A.closeBottom(); SE.items = SE.items.filter(function (x) { if (x.kind === 'q') { x.el.remove(); return false; } return true; }); addOverlay({ kind: 'q', text: q, y: 0.62 }); });
  A.on('se-ay', function () { A.openBottom('Add Yours', '<input id="v13AY" maxlength="80" value="' + esc(A.addYoursPrompt()) + '" style="width:100%">', '<button type="button" style="width:100%" data-v13="se-ay-add">Add</button>', { auto: true }); });
  A.on('se-ay-add', function () { var q = $('v13AY').value.trim(); A.closeBottom(); if (q) addOverlay({ kind: 'ay', text: q, y: 0.62 }); });
  function bakeStory() {
    var src = SE.src, fr = $('v13SeFrame'), W2 = 1080, H2 = 1920, c = D.createElement('canvas'); c.width = W2; c.height = H2; var x = c.getContext('2d');
    var sc = src.canvas, s = Math.max(W2 / sc.width, H2 / sc.height); x.drawImage(sc, (W2 - sc.width * s) / 2, (H2 - sc.height * s) / 2, sc.width * s, sc.height * s);
    applyMatrix(x, W2, H2, matrixFor({ filter: SE.filter }));
    var k = W2 / fr.clientWidth;
    SE.items.forEach(function (o) {
      if (o.kind === 'poll' || o.kind === 'q' || o.kind === 'ay') return; // interactive: drawn live by the viewer
      x.save(); x.translate(o.x * W2, o.y * H2); x.rotate(o.r); x.scale(o.s * k, o.s * k);
      var cs = getComputedStyle(o.el), fs = parseFloat(cs.fontSize) || 30;
      x.font = (o.kind === 'stk' ? '' : '800 ') + fs + 'px ' + (o.kind === 'stk' ? 'sans-serif' : cs.fontFamily);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      var lines = String(o.kind === 'loc' ? '📍 ' + o.text : o.text).split('\n'), lh = fs * 1.15, wmax = 0;
      lines.forEach(function (l) { wmax = Math.max(wmax, x.measureText(l).width); });
      var bg = cs.backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') { x.fillStyle = bg; roundRect(x, -wmax / 2 - 10, -lines.length * lh / 2 - 4, wmax + 20, lines.length * lh + 8, 10); x.fill(); }
      x.fillStyle = cs.color || '#fff';
      lines.forEach(function (l, i) { x.fillText(l, 0, (i - (lines.length - 1) / 2) * lh); });
      x.restore();
    });
    return c;
  }
  function roundRect(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
  function interactiveStickers() {
    var fr = $('v13SeFrame');
    return SE.items.filter(function (o) { return o.kind === 'poll' || o.kind === 'q' || o.kind === 'ay'; }).map(function (o) { return { kind: o.kind, text: o.text, a: o.a, b: o.b, x: +o.x.toFixed(3), y: +o.y.toFixed(3), s: +o.s.toFixed(2) }; });
  }
  function videoOverlays() {
    return SE.items.filter(function (o) { return ['text', 'stk', 'loc'].indexOf(o.kind) >= 0; }).map(function (o) { var cs = getComputedStyle(o.el); return { kind: o.kind, text: o.kind === 'loc' ? '📍 ' + o.text : o.text, color: cs.color, bg: cs.backgroundColor, font: cs.fontFamily, fs: parseFloat(cs.fontSize), x: +o.x.toFixed(3), y: +o.y.toFixed(3), s: +o.s.toFixed(2), r: +o.r.toFixed(3) }; });
  }
  A.on('se-save', async function () {
    if (!SE) return;
    try {
      var blob = SE.src.type === 'video' ? SE.src.video : (await encode(bakeStory(), 900000)).blob, name = 'afro-vibe-' + Date.now() + (SE.src.type === 'video' ? (SE.src.video.type.indexOf('mp4') >= 0 ? '.mp4' : '.webm') : '.jpg');
      var f = new File([blob], name, { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
      var a = D.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; D.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 400); toast('Saved');
    } catch (e) { if (!(e && e.name === 'AbortError')) toast('Could not save'); }
  });
  async function buildUpload() {
    if (SE.src.type === 'video') return { blob: SE.src.video, type: 'video', poster: SE.src.poster, overlays: videoOverlays(), stickers: interactiveStickers(), audience: SE.audience, place: SE.place };
    var c = bakeStory(), e1 = await encode(c, 380000);
    return { blob: e1.blob, type: 'image', canvas: c, stickers: interactiveStickers(), audience: SE.audience, place: SE.place };
  }
  A.on('se-post', async function (t) {
    if (!SE || A.needSignIn()) return; t.disabled = true; t.textContent = 'Posting…';
    try { var u = await buildUpload(); await A.uploadStory(u); closeLayer(); toast(u.audience === 'close' ? 'Shared with close friends 💚' : 'Added to your story'); }
    catch (e) { toast('Story not posted: ' + ((e && e.message) || e)); t.disabled = false; t.textContent = 'Your story ›'; }
  });
  A.on('se-send', async function () {
    if (!SE || A.needSignIn()) return;
    try { var u = await buildUpload(); var sid = await A.uploadStory(u, { quiet: true }); closeLayer(); A.share({ kind: 'story', id: sid, text: 'Look at my Afro Vibe story' }); }
    catch (e) { toast('Could not send: ' + ((e && e.message) || e)); }
  });

  /* ---------------- story upload ---------------- */
  A.uploadStory = async function (u, opts) {
    opts = opts || {};
    var uid = me(), base = uid + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), path, thumb = null, ct;
    if (u.type === 'video') {
      ct = (u.blob.type || 'video/mp4').split(';')[0]; path = base + (ct.indexOf('webm') >= 0 ? '.webm' : ct.indexOf('quicktime') >= 0 ? '.mov' : '.mp4');
      if (u.poster) { var pb = await encode(u.poster, 40000); thumb = base + '_thumb.jpg'; await sb().storage.from('story-images').upload(thumb, pb.blob, { contentType: 'image/jpeg' }); }
    } else {
      ct = 'image/jpeg'; path = base + '.jpg';
      if (u.canvas) { var tb = await encode(renderSmall(u.canvas, 240), 25000); thumb = base + '_thumb.jpg'; await sb().storage.from('story-images').upload(thumb, tb.blob, { contentType: 'image/jpeg' }); }
    }
    var up = await sb().storage.from('story-images').upload(path, u.blob, { contentType: ct }); if (up.error) throw up.error;
    var row = { author_id: uid, media_path: path, thumb_path: thumb, media_type: u.type, caption: String(u.caption || '').slice(0, 300), expires_at: new Date(Date.now() + 24 * 3600000).toISOString(),
      post_id: u.postId || null, audience: u.audience || 'all', stickers: u.stickers && u.stickers.length ? u.stickers : null, overlays: u.overlays && u.overlays.length ? u.overlays : null, place_name: u.place ? u.place.name : null };
    var r = await sb().from('stories').insert(row).select('id').single(); if (r.error) throw r.error;
    if (u.place) { try { await sb().from('check_ins').insert({ user_id: uid, place_name: u.place.name, venue_key: u.place.key, city: u.place.city || null, lat: u.place.lat != null ? u.place.lat : null, lon: u.place.lon != null ? u.place.lon : null, story_id: r.data.id }); } catch (e) {} }
    try { if (W.avV12 && avV12.pullStories) await avV12.pullStories(); } catch (e) {}
    return r.data.id;
  };
  function renderSmall(c, w) { var o = D.createElement('canvas'); o.width = w; o.height = Math.round(c.height * w / c.width); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o; }

  /* the old composer's "post as story" and story ring "+" open the new camera */
  A.boots.push(function () {
    D.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-action="open-composer"]'); if (!t) return;
      if (t.getAttribute('data-story') === '1') { e.preventDefault(); e.stopPropagation(); openCamera({ mode: 'story' }); }
    }, true);
  });
})();
