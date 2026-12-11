/* Calling It — offline party game. Name and tagline come from config.js. */
(() => {
  const CFG = Object.assign({
    name: "Calling It",
    shortName: "Calling It",
    tagline: "The 18+ truth game where your friends decide if you're lying."
  }, window.DOD || {});

  const MODES = [
    { id: "warmup", label: "Warm-up", blurb: "Ice-breakers and cheeky secrets. Start here." },
    { id: "spicy", label: "Spicy", blurb: "Flirting, chemistry, and slightly dangerous honesty." },
    { id: "couples", label: "Couples", blurb: "Two players in the hot seat together." },
    { id: "nofilter", label: "No Filter", blurb: "The most outrageous cards still allowed at the table." },
    { id: "kissandtell", label: "Kiss and Tell", blurb: "Spill a story about your own kisses, hookups or exes. Refuse and you drink — or take a dare." },
    { id: "neverhaveiever", label: "Never Have I Ever", blurb: "One statement at a time. If you’ve done it, you drink. The table can call out a lie." }
  ];
  const TONES = ["flirty", "kinky", "cheeky"];
  const PENALTIES = [
    { id: "1-sip", label: "1 sip", short: "a sip" },
    { id: "2-sips", label: "2 sips", short: "two sips" },
    { id: "shot", label: "A small shot", short: "a small shot" }
  ];

  const $app = document.getElementById("app");
  let baseDeck = { truths: [], dares: [] };
  let deck = { truths: [], dares: [] };
  let packCatalog = [];
  let packData = {};
  let timerId = null;
  let toastTimer = null;
  let lastScreen = null;

  const state = {
    screen: "gate",
    rulesFrom: "gate",
    confirmSelf: false,
    confirmAll: false,
    playerCount: 4,
    players: [],
    direction: 1,
    penalty: "2-sips",
    timerSeconds: 45,
    maxDrinks: 6,
    maxRounds: 0,
    waterEvery: 4,
    mode: "warmup",
    tones: ["flirty", "kinky", "cheeky"],
    variant: "classic",
    nhieRound: "mild",
    accuseId: null,
    homeCountry: "",
    priceRevealed: {},
    packsFrom: "setup",
    round: 1,
    turnIndex: 0,
    turnsDone: 0,
    partnerId: null,
    phase: "choose",
    currentCard: null,
    choice: null,
    timeLeft: 0,
    toast: null,
    overlay: null,
    usedIds: [],
    loadError: ""
  };

  function uid() {
    return "p" + Math.random().toString(36).slice(2, 9);
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  function brand() {
    const n = CFG.name;
    const parts = n.split(" ");
    if (parts.length > 1) {
      return `${esc(parts.slice(0, -1).join(" "))} <em>${esc(parts[parts.length - 1])}</em>`;
    }
    return esc(n);
  }
  function penaltyMeta() {
    return PENALTIES.find((p) => p.id === state.penalty) || PENALTIES[1];
  }
  function currentPlayer() {
    return state.players[state.turnIndex] || null;
  }
  function partner() {
    return state.players.find((p) => p.id === state.partnerId) || null;
  }
  function modeLabel(id) {
    return (MODES.find((m) => m.id === id) || { label: id }).label;
  }
  function isKissTell() {
    return state.mode === "kissandtell";
  }
  function isNHIE() {
    return state.mode === "neverhaveiever";
  }
  function isNhieSpicyUnlocked() {
    return !!(window.DOD && window.DOD.isUnlocked && window.DOD.isUnlocked("nhiespicy") && window.DOD.isEnabled("nhiespicy"));
  }
  function voteTarget() {
    if (state.accuseId) {
      return state.players.find((p) => p.id === state.accuseId) || currentPlayer();
    }
    return currentPlayer();
  }

  const MIN_PLAYERS = 2;
  const MAX_PLAYERS = 16;
  const DEFAULT_PLAYERS = 4;

  function playerLabel(p) {
    if (!p) return "a player";
    return "Player " + p.number;
  }

  function makePlayers(count) {
    const n = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, count | 0));
    return Array.from({ length: n }, (_, i) => ({
      id: "p" + (i + 1),
      number: i + 1,
      name: "Player " + (i + 1),
      drinks: 0,
      passedThisRound: 0
    }));
  }

  function setPlayerCount(count, andRender) {
    const n = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, count | 0));
    const prevPartner = state.partnerId;
    state.playerCount = n;
    state.players = makePlayers(n);
    if (state.turnIndex >= n) state.turnIndex = 0;
    if (prevPartner && !state.players.some((p) => p.id === prevPartner)) state.partnerId = null;
    if (andRender) render();
  }

  function neighbor(player, side) {
    const list = state.players;
    const len = list.length;
    if (!player || !len) return null;
    const idx = list.findIndex((p) => p.id === player.id);
    if (idx < 0) return null;
    const next = side === "right" ? (idx + 1) % len : (idx - 1 + len) % len;
    return list[next];
  }

  function personalize(text) {
    if (!text) return text;
    const me = currentPlayer();
    const right = neighbor(me, "right");
    const left = neighbor(me, "left");
    let t = String(text);
    if (right) t = t.replace(/the person on your right/gi, playerLabel(right));
    if (left) {
      t = t.replace(/the person on your left/gi, playerLabel(left));
      t = t.replace(/the person to your left/gi, playerLabel(left));
    }
    t = t.replace(/someone in this room who you're not already with/gi, "another player you're not already with");
    t = t.replace(/someone in this room/gi, "another player");
    t = t.replace(/someone in the room/gi, "another player");
    t = t.replace(/Who here would/g, "Which player would");
    t = t.replace(/Who here do you/g, "Which player do you");
    t = t.replace(/Who here seems/g, "Which player seems");
    t = t.replace(/If that person is in the room/gi, "If that person is one of the players");
    t = t.replace(/If they're in the room/gi, "If they're one of the players");
    t = t.replace(/in this room/gi, "among the players");
    return t;
  }

  function packTitle(id) {
    if (!id) return "";
    const canon = (window.DOD && window.DOD.canonical) ? window.DOD.canonical(id) : id;
    const pack = packCatalog.find((p) => p.id === canon || (p.aliases || []).includes(id));
    if (pack && pack.title) return pack.title;
    if (window.DOD && window.DOD.packTitle) return window.DOD.packTitle(canon);
    if (canon === "nightout" || canon === "mzansi") return "Night Out";
    if (canon === "nhiespicy") return "Spicy 18+";
    if (canon === "bundle") return "Night Out + Spicy 18+";
    if (canon === "girlstrip") return "Girls' Trip";
    if (canon === "boysnight") return "Boys' Night";
    if (canon === "football") return "Football";
    if (canon === "goduka") return "Goduka";
    if (canon === "southafrica" || canon === "za") return "South Africa";
    if (canon === "zimbabwe") return "Zimbabwe";
    if (canon === "nigeria") return "Nigeria";
    if (canon === "ghana") return "Ghana";
    if (canon === "rwanda") return "Rwanda";
    if (canon === "allafrica") return "All Africa";
    return String(id);
  }

  function turnTitle() {
    const p = currentPlayer();
    if (!p) return "";
    if (state.mode === "couples" && partner()) {
      return `${p.name} & ${partner().name}`;
    }
    return `${p.name}'s turn`;
  }

  function stopTimer() {
    if (timerId) clearInterval(timerId);
    timerId = null;
  }
  function startTimer() {
    stopTimer();
    state.timeLeft = state.timerSeconds;
    timerId = setInterval(() => {
      state.timeLeft -= 1;
      if (state.timeLeft <= 0) {
        stopTimer();
        if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
        applyPenalty(currentPlayer(), "time ran out", true);
        return;
      }
      if (state.screen === "play" && (state.phase === "card" || state.phase === "vote" || state.phase === "dare-check" || state.phase === "rapid-secret")) {
        const el = document.querySelector("[data-timer-num]");
        const wrap = document.querySelector(".timer-wrap");
        const circle = document.querySelector(".timer-ring .val");
        if (el) el.textContent = String(state.timeLeft);
        if (wrap) wrap.classList.toggle("low", state.timeLeft <= 8);
        if (circle) {
          const c = 2 * Math.PI * 22;
          circle.style.strokeDasharray = String(c);
          circle.style.strokeDashoffset = String(c * (1 - state.timeLeft / state.timerSeconds));
        }
      }
    }, 1000);
  }

  function toast(msg) {
    state.toast = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      state.toast = null;
      const t = document.querySelector(".toast");
      if (t) t.remove();
    }, 3800);
    render();
  }

  function cardText(card) {
    if (!card) return "";
    const raw = (state.mode === "couples" && card.couplesText) ? card.couplesText : card.text;
    return personalize(raw);
  }

  function rebuildDeck() {
    const truths = (baseDeck.truths || []).slice();
    const dares = (baseDeck.dares || []).slice();
    const never = (baseDeck.never || []).slice();
    packCatalog.forEach((pack) => {
      if (!window.DOD.isUnlocked(pack.id) || !window.DOD.isEnabled(pack.id)) return;
      const data = packData[pack.id];
      if (!data) return;
      (data.truths || []).forEach((c) => truths.push(c));
      (data.dares || []).forEach((c) => dares.push(c));
      (data.never || []).forEach((c) => never.push(c));
    });
    deck = Object.assign({}, baseDeck, { truths, dares, never });
  }

  function packById(id) {
    return packCatalog.find((p) => p.id === id) || packData[id] || null;
  }

  function packIncludes(pack) {
    return (pack && Array.isArray(pack.includes) && pack.includes.length) ? pack.includes : [];
  }

  function isPackUnlocked(pack) {
    if (!pack || !window.DOD || !window.DOD.isUnlocked) return false;
    const included = packIncludes(pack);
    if (included.length && included.every((id) => window.DOD.isUnlocked(id))) return true;
    return window.DOD.isUnlocked(pack.id);
  }


  function packSaveLabel(pack) {
    return (pack && pack.save && pack.save.label) || "";
  }

  function isIosBilling() {
    return !!(window.DOD && window.DOD.billing && window.DOD.billing.provider === "ios");
  }

  function packPriceLabel(pack) {
    const id = pack && pack.id;
    if (id && window.DOD && window.DOD.billing && typeof window.DOD.billing.priceLabel === "function") {
      const live = window.DOD.billing.priceLabel(id);
      if (live) return live;
    }
    return (pack && pack.price && pack.price.label) || "£1.49 (R29)";
  }

  function isPriceRevealed(id) {
    return !!(id && state.priceRevealed && state.priceRevealed[id]);
  }

  function buyButtonLabel() {
    return isIosBilling() ? "Unlock" : "Coming soon";
  }

  function buyHint(pack, price) {
    if (isIosBilling()) {
      return "This is a one-off unlock at " + price + ". Use Restore Purchases if you already paid.";
    }
    return "Unlock will be " + price + " on Google Play and the web. No payment is taken in this version.";
  }


  const COUNTRY_PACKS = [
    { id: "southafrica", flag: "🇿🇦", short: "South Africa" },
    { id: "zimbabwe", flag: "🇿🇼", short: "Zimbabwe" },
    { id: "nigeria", flag: "🇳🇬", short: "Nigeria" },
    { id: "ghana", flag: "🇬🇭", short: "Ghana" },
    { id: "rwanda", flag: "🇷🇼", short: "Rwanda" }
  ];
  const AFRO_VIBE_URL = "https://afrovibe.co";
  const AFRO_SHARE = "We just played Calling It — the 18+ truth game with an Afro feel. Come through on Afro Vibe: https://afrovibe.co";

  function afroFooter() {
    return `<p class="afro-foot"><a href="${AFRO_VIBE_URL}" target="_blank" rel="noopener">Play with your Afro Vibe crew</a></p>`;
  }

  function shareAfroVibe() {
    const text = AFRO_SHARE;
    const url = AFRO_VIBE_URL;
    if (navigator.share) {
      navigator.share({ title: "Calling It", text, url }).catch(() => {
        window.open(url + "?utm_source=callingit", "_blank", "noopener");
      });
      return;
    }
    window.open(url + "?utm_source=callingit", "_blank", "noopener");
  }

  function renderCountryPicker() {
    const btns = COUNTRY_PACKS.map((c) =>
      `<button type="button" class="country-btn" data-act="set-country" data-id="${c.id}" aria-pressed="${state.homeCountry === c.id}">
        <span class="flag" aria-hidden="true">${c.flag}</span>
        <span>${esc(c.short)}</span>
      </button>`
    ).join("");
    const selected = state.homeCountry ? packById(state.homeCountry) : null;
    const detail = selected ? `<div class="country-detail" data-country="${selected.id}">${renderPackDetail(selected)}</div>` : `<p class="hint">Pick a flag for a home deck — food, music, school days, slang and pride. Decks stay separate.</p>`;
    return `<div class="section-title">Home decks</div>
      <div class="country-grid">${btns}</div>
      ${detail}`;
  }

  function previewCards(pack) {
    if (!pack) return [];
    const data = packData[pack.id] || pack;
    const all = [].concat(data.truths || [], data.dares || [], data.never || []);
    packIncludes(pack).forEach((id) => {
      const d = packData[id];
      if (!d) return;
      all.push.apply(all, [].concat(d.truths || [], d.dares || [], d.never || []));
    });
    const ids = pack.previewIds || data.previewIds || [];
    const found = ids.map((id) => all.find((c) => c.id === id)).filter(Boolean);
    if (found.length) return found.slice(0, 3);
    return all.filter((c) => c.preview).slice(0, 3);
  }

  function filtered(type) {
    const tones = new Set(state.tones);
    return deck[type === "truth" ? "truths" : "dares"].filter((c) => {
      if (c.mode !== state.mode) return false;
      if (tones.size && !tones.has(c.tone)) return false;
      if (c.pack && (!window.DOD.isUnlocked(c.pack) || !window.DOD.isEnabled(c.pack))) return false;
      return true;
    });
  }

  function drawKissDare() {
    const tones = new Set(state.tones);
    const unused = (c) => !state.usedIds.includes(c.id);
    const toneOk = (c) => !tones.size || tones.has(c.tone);
    let pool = deck.dares.filter((c) => c.mode === "kissandtell" && toneOk(c) && unused(c));
    if (!pool.length) pool = deck.dares.filter((c) => c.mode === "kissandtell" && unused(c));
    if (!pool.length) {
      const kt = deck.dares.filter((c) => c.mode === "kissandtell");
      if (kt.length) {
        state.usedIds = state.usedIds.filter((id) => !kt.some((c) => c.id === id));
        pool = kt.filter(toneOk);
        if (!pool.length) pool = kt;
      }
    }
    if (!pool.length) {
      pool = deck.dares.filter((c) => c.mode !== "couples" && toneOk(c) && unused(c));
    }
    if (!pool.length) pool = deck.dares.filter((c) => c.mode !== "couples" && unused(c));
    if (!pool.length) pool = deck.dares.slice();
    if (!pool.length) return null;
    const card = pool[Math.floor(Math.random() * pool.length)];
    state.usedIds.push(card.id);
    return card;
  }

  function drawCard(type) {
    let pool = filtered(type).filter((c) => !state.usedIds.includes(c.id));
    if (!pool.length) {
      const allOfMode = filtered(type);
      if (allOfMode.length) {
        state.usedIds = state.usedIds.filter((id) => !allOfMode.some((c) => c.id === id));
        pool = allOfMode;
      }
    }
    if (!pool.length) {
      // Fallback if tone filter emptied the mode
      pool = (type === "truth" ? deck.truths : deck.dares).filter((c) => c.mode === state.mode);
    }
    const prefer = window.DOD.peekPreferredDeal && window.DOD.peekPreferredDeal();
    if (prefer) {
      const fromPack = pool.filter((c) => c.pack === prefer);
      if (fromPack.length) {
        pool = fromPack;
        window.DOD.takePreferredDeal();
      }
    }
    if (!pool.length) return null;
    const card = pool[Math.floor(Math.random() * pool.length)];
    state.usedIds.push(card.id);
    return card;
  }

  function nhiePool(unusedOnly) {
    const round = state.nhieRound || "mild";
    const all = (deck.never || []).filter((c) => c.round === round);
    if (!unusedOnly) return all;
    return all.filter((c) => !state.usedIds.includes(c.id));
  }

  function drawNHIE() {
    stopTimer();
    let pool = nhiePool(true);
    let reshuffled = false;
    if (!pool.length) {
      const all = nhiePool(false);
      const ids = new Set(all.map((c) => c.id));
      state.usedIds = state.usedIds.filter((id) => !ids.has(id));
      pool = all.slice();
      reshuffled = all.length > 0;
    }
    if (!pool.length) {
      toast("No statements in this round.");
      return;
    }
    const card = pool[Math.floor(Math.random() * pool.length)];
    state.usedIds.push(card.id);
    state.currentCard = card;
    state.choice = "never";
    state.phase = "nhie";
    state.accuseId = null;
    if (reshuffled) {
      const label = state.nhieRound === "spicy" ? "Spicy 18+ round" : "Mild round";
      state.toast = "That’s the full " + label + ". Shuffling again.";
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        state.toast = null;
        const t = document.querySelector(".toast");
        if (t) t.remove();
      }, 3800);
    }
    render();
  }

  function canDrink(player) {
    if (!player) return false;
    if (state.maxDrinks > 0 && player.drinks >= state.maxDrinks) return false;
    return true;
  }

  function giveDrink(player, why) {
    if (!player) return { drunk: false, limited: false };
    if (!canDrink(player)) {
      return { drunk: false, limited: true, name: player.name };
    }
    player.drinks += 1;
    return { drunk: true, limited: false, name: player.name, why };
  }

  function applyPenalty(player, reason, fromTimer) {
    stopTimer();
    const targets = [player];
    if (state.mode === "couples" && partner() && partner().id !== (player && player.id)) {
      // Couples share a truth vote / timeout — both take it only for timeout or a shared refuse; vote is on the speaker unless both were answering.
      // For timeout and refuse of a shared card, both are on the hook if they didn't pass.
    }
    const res = giveDrink(player, reason);
    let body;
    if (res.limited) {
      body = `${player.name} has reached the agreed drink limit. They skip this drink. Check in with the table.`;
    } else {
      body = `${player.name} takes ${penaltyMeta().short} — ${reason}.`;
    }
    if (state.maxDrinks > 0 && player && player.drinks >= state.maxDrinks) {
      body += ` That’s the maximum for ${player.name}.`;
    }
    state.phase = "result";
    state.overlay = null;
    state.result = {
      kind: "penalty",
      title: fromTimer ? "Time’s up" : "Forfeit",
      body
    };
    maybeWater();
    render();
  }

  function maybeWater() {
    if (state.waterEvery > 0 && state.turnsDone > 0 && state.turnsDone % state.waterEvery === 0) {
      state.toast = "Water break. Pace yourselves. Nobody has to drink.";
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        state.toast = null;
        const t = document.querySelector(".toast");
        if (t) t.remove();
      }, 4000);
    }
  }

  function nextPlayerIndex(from) {
    const n = state.players.length;
    if (!n) return 0;
    return (from + state.direction + n) % n;
  }

  function advanceTurn() {
    stopTimer();
    state.currentCard = null;
    state.choice = null;
    state.result = null;
    state.partnerId = null;
    state.accuseId = null;
    state.turnsDone += 1;
    const last = state.turnIndex;
    let next = nextPlayerIndex(last);
    // If we wrapped past the last player in clockwise terms, increment round when we return to start of circle
    if (state.direction === 1 && next < last) {
      newRound();
    } else if (state.direction === -1 && next > last) {
      newRound();
    }
    if (state.maxRounds > 0 && state.round > state.maxRounds) {
      endGame("You’ve reached the agreed number of rounds.");
      return;
    }
    state.turnIndex = next;
    startTurn();
  }

  function newRound() {
    state.round += 1;
    state.players.forEach((p) => { p.passedThisRound = 0; });
  }

  function endGame(reason) {
    stopTimer();
    state.toast = null;
    clearTimeout(toastTimer);
    state.screen = "end";
    state.endReason = reason || "That’s the night.";
    render();
  }

  function beginCard(type) {
    const card = drawCard(type);
    if (!card) {
      toast("No cards left in this mode with the current tone filter. Turn a tone back on, or pick another mode.");
      return;
    }
    state.choice = type;
    state.currentCard = card;
    state.phase = "card";
    startTimer();
    render();
  }

  function dealDraw() {
    if (isKissTell()) {
      beginCard("truth");
      return;
    }
    const type = Math.random() < 0.5 ? "truth" : "dare";
    beginCard(type);
  }

  function dealRapid() {
    state.choice = "truth";
    const card = drawCard("truth");
    if (!card) {
      toast("No truths left in this mode. Try another mode or tone.");
      state.phase = "choose";
      render();
      return;
    }
    state.currentCard = card;
    state.phase = "card";
    startTimer();
    render();
  }

  function startGame() {
    if (state.players.length < 2) {
      toast("You need at least two players.");
      return;
    }
    if (state.mode === "couples" && state.players.length < 2) {
      toast("Couples mode needs at least two players.");
      return;
    }
    if (!isNHIE() && !state.tones.length) {
      toast("Leave at least one tone switched on.");
      return;
    }
    if (isNHIE()) {
      if ((state.nhieRound || "mild") === "spicy" && !isNhieSpicyUnlocked()) {
        toast("Coming soon. Spicy 18+ will be £2.99 (R59). Payments aren’t live yet.");
        return;
      }
      const n = ((deck.never || []).filter((c) => c.round === (state.nhieRound || "mild"))).length;
      if (!n) {
        toast("No statements in this round.");
        return;
      }
    } else {
      const tCount = filtered("truth").length;
      const dCount = filtered("dare").length;
      if (state.variant !== "rapid" && tCount + dCount === 0) {
        toast("No cards match this mode and tone filter.");
        return;
      }
      if ((state.variant === "rapid" || isKissTell()) && tCount === 0) {
        toast("No questions in this mode with the current tones.");
        return;
      }
    }
    state.screen = "play";
    state.round = 1;
    state.turnIndex = 0;
    state.turnsDone = 0;
    state.usedIds = [];
    state.accuseId = null;
    state.toast = null;
    clearTimeout(toastTimer);
    state.players.forEach((p) => { p.drinks = 0; p.passedThisRound = 0; });
    state.result = null;
    startTurn();
  }

  function startTurn() {
    if (state.mode === "couples" && !state.partnerId) {
      state.phase = "partner";
      render();
      return;
    }
    if (isNHIE()) {
      drawNHIE();
      return;
    }
    if (isKissTell()) {
      beginCard("truth");
      return;
    }
    if (state.variant === "rapid") {
      dealRapid();
      return;
    }
    if (state.variant === "deck") {
      dealDraw();
      return;
    }
    state.phase = "choose";
    render();
  }


  function onPass() {
    const p = currentPlayer();
    if (!p) return;
    if (p.passedThisRound < 1) {
      p.passedThisRound += 1;
      stopTimer();
      state.currentCard = null;
      state.choice = null;
      state.toast = `${p.name} uses their free pass this round. Draw again.`;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        state.toast = null;
        const el = document.querySelector(".toast");
        if (el) el.remove();
      }, 3800);
      if (isKissTell() || state.variant === "rapid") {
        if (isKissTell()) beginCard("truth");
        else dealRapid();
      } else if (state.variant === "deck") dealDraw();
      else { state.phase = "choose"; render(); }
      return;
    }
    applyPenalty(p, "repeated pass", false);
  }

  function onAnswered() {
    stopTimer();
    if (state.variant === "rapid") {
      state.phase = "rapid-secret";
      render();
      return;
    }
    if (state.choice === "dare") {
      state.phase = "dare-check";
      render();
      return;
    }
    // Truth: the hook
    state.phase = "vote";
    render();
  }

  function onVote(callIt) {
    const p = voteTarget();
    if (callIt) {
      if (navigator.vibrate) navigator.vibrate(70);
      const res = giveDrink(p, "the table called it");
      state.phase = "result";
      state.result = {
        kind: "called",
        title: "Called it",
        body: res.limited
          ? `The table called it, but ${p.name} has reached the drink limit. They skip the drink.`
          : `The table didn’t buy it. ${p.name} takes ${penaltyMeta().short}.`
      };
      maybeWater();
      render();
      return;
    }
    state.phase = "result";
    state.result = {
      kind: "bought",
      title: "Buying it",
      body: `The table bought ${p.name}’s answer. No drink.`
    };
    maybeWater();
    render();
  }

  function onDareResult(done) {
    if (done) {
      state.phase = "result";
      state.result = {
        kind: "bought",
        title: "Done",
        body: `${currentPlayer().name} completed the dare.`
      };
      maybeWater();
      render();
      return;
    }
    applyPenalty(currentPlayer(), "refused the dare", false);
  }

  function onRapidSecret(revealed) {
    if (!revealed) {
      state.phase = "result";
      state.result = {
        kind: "bought",
        title: "Keep it moving",
        body: `${currentPlayer().name} answered. The table drinks only when a secret lands.`
      };
      maybeWater();
      render();
      return;
    }
    const others = state.players.filter((p) => p.id !== currentPlayer().id);
    const limited = [];
    others.forEach((p) => {
      const r = giveDrink(p, "a secret was revealed");
      if (r.limited) limited.push(p.name);
    });
    let body = `${currentPlayer().name} revealed a secret. Everyone else takes ${penaltyMeta().short}.`;
    if (limited.length) body += ` ${limited.join(", ")} already hit the drink limit.`;
    state.phase = "result";
    state.result = { kind: "called", title: "A secret", body };
    maybeWater();
    render();
  }

  /* ---------- render ---------- */
  function timerSVG() {
    const c = 2 * Math.PI * 22;
    const off = c * (1 - (state.timeLeft || 0) / state.timerSeconds);
    const low = state.timeLeft <= 8 ? " low" : "";
    return `<div class="timer-wrap${low}">
      <svg class="timer-ring" viewBox="0 0 54 54" aria-hidden="true">
        <circle class="track" cx="27" cy="27" r="22"></circle>
        <circle class="val" cx="27" cy="27" r="22" style="stroke-dasharray:${c};stroke-dashoffset:${off}"></circle>
      </svg>
      <span class="timer-num" data-timer-num>${state.timeLeft}</span>
    </div>`;
  }

  function renderGate() {
    const ready = state.confirmSelf && state.confirmAll;
    return `<section class="screen" data-screen="gate" style="padding-top:12vh">
      <div class="wordmark">
        <span class="kicker">Adults only · 18+</span>
        <div class="brand">${brand()}</div>
        <p class="tagline">${esc(CFG.tagline)}</p>
      </div>
      <div class="mt-lg">
        <label class="check">
          <input type="checkbox" data-act="toggle-self" ${state.confirmSelf ? "checked" : ""}>
          <span>I confirm that I am 18 or over the legal drinking age where I am.</span>
        </label>
        <label class="check">
          <input type="checkbox" data-act="toggle-all" ${state.confirmAll ? "checked" : ""}>
          <span>I confirm that every person playing tonight is 18 or over the legal drinking age where they are.</span>
        </label>
      </div>
      <div class="mt-lg">
        <button class="btn btn-gold" data-act="enter" ${ready ? "" : "disabled"}>Enter the room</button>
        <button class="linkish" data-act="open-rules" data-from="gate">Rules &amp; safety</button>
      </div>
    </section>`;
  }

  function renderSetup() {
    const n = state.players.length || state.playerCount || DEFAULT_PLAYERS;
    const preview = state.players.map((p) =>
      `<span class="chip chip-plain">${esc(p.name)}</span>`
    ).join("");
    const modes = MODES.map((m) =>
      `<button type="button" class="mode-btn${(m.id === "kissandtell" || m.id === "neverhaveiever") ? " wide" : ""}" data-act="set-mode" data-id="${m.id}" aria-pressed="${state.mode === m.id}">
        <strong>${esc(m.label)}</strong><small>${esc(m.blurb)}</small>
      </button>`
    ).join("");
    const tones = TONES.map((t) =>
      `<button type="button" class="tone-btn" data-act="toggle-tone" data-id="${t}" aria-pressed="${state.tones.includes(t)}">${t}</button>`
    ).join("");
    const pens = PENALTIES.map((p) =>
      `<button type="button" class="pen-btn" data-act="set-penalty" data-id="${p.id}" aria-pressed="${state.penalty === p.id}">${esc(p.label)}</button>`
    ).join("");
    return `<section class="screen" data-screen="setup">
      <div class="topbar">
        <div class="mini-brand">${brand()}</div>
        <div style="display:flex;gap:8px">
          <button class="icon-btn" data-act="open-packs" data-from="setup" aria-label="Packs">Packs</button>
          <button class="icon-btn" data-act="open-rules" data-from="setup" aria-label="Rules">Rules</button>
        </div>
      </div>
      <p class="tagline" style="margin:0 0 8px;text-align:left;max-width:none">${esc(CFG.tagline)}</p>
      ${renderCountryPicker()}

      <div class="section-title">Players</div>
      <div class="card">
        <div class="count-picker">
          <button type="button" class="count-btn" data-act="players-dec" ${n <= MIN_PLAYERS ? "disabled" : ""} aria-label="Fewer players">−</button>
          <div class="count-value"><strong>${n}</strong><small>player${n === 1 ? "" : "s"}</small></div>
          <button type="button" class="count-btn" data-act="players-inc" ${n >= MAX_PLAYERS ? "disabled" : ""} aria-label="More players">+</button>
        </div>
        <p class="hint">They sit in a circle as Player 1 to Player ${n}. No names — just numbers. 2 to 16 people.</p>
        <div class="chips">${preview}</div>
      </div>

      <div class="section-title">Mode</div>
      <div class="mode-grid">${modes}</div>
      <p class="hint">${isNHIE()
        ? "One statement at a time. Anyone who has done it takes the drink. The table can call out anyone they think is lying."
        : isKissTell()
        ? "Kiss and Tell: you get a question about your own past. Spill, then the table votes. If you refuse, drink or take a dare."
        : "The table always votes Buying it or Calling it on a truth. If they call it, the speaker takes the drink."}</p>

      ${isNHIE() ? `
      <div class="section-title">Round</div>
      <div class="seg">
        <button type="button" data-act="set-nhie-round" data-id="mild" aria-pressed="${state.nhieRound !== "spicy"}">Mild · Free</button>
        <button type="button" data-act="set-nhie-round" data-id="spicy" aria-pressed="${state.nhieRound === "spicy"}">Spicy 18+${isNhieSpicyUnlocked() ? "" : " · Locked"}</button>
      </div>
      <p class="hint">${state.nhieRound === "spicy"
        ? (isNhieSpicyUnlocked()
          ? "Adult 18+ statements. If you’ve done it, you drink. The table can still Call it if they think someone is lying."
          : (isPriceRevealed("nhiespicy")
            ? ("A paid 18+ round at " + packPriceLabel(packById("nhiespicy") || { id: "nhiespicy", price: { label: "£2.99 (R59)" } }) + ". Three statements are visible below." + (isIosBilling() ? "" : " Payments aren’t live yet."))
            : "A paid 18+ round. Tap the lock to see the price. Three statements are visible below."))
        : "Lighter confessions, and free. Same rule: if you’ve done it, you drink."}</p>
      ${state.nhieRound === "spicy" && !isNhieSpicyUnlocked() ? `
        <div class="card nhie-lock-card">
          ${isPriceRevealed("nhiespicy")
            ? `<div class="lock-row"><span class="padlock" aria-hidden="true">🔐</span> Locked · ${esc(packPriceLabel(packById("nhiespicy") || { id: "nhiespicy", price: { label: "£2.99 (R59)" } }))}</div>`
            : `<button type="button" class="lock-only-btn" data-act="reveal-price" data-id="nhiespicy" aria-label="Show price">🔐</button>`}
          <div class="section-title">Preview</div>
          <ul class="previews">${(previewCards(packById("nhiespicy") || { id: "nhiespicy" }).map((c) => `<li><span class="pill">Never have I ever</span><p>${esc(c.text)}</p></li>`).join("")) || "<li><p>Preview cards will appear here.</p></li>"}</ul>
          ${isPriceRevealed("nhiespicy") ? `<button class="btn ${isIosBilling() ? "btn-gold" : "btn-soon"}" data-act="buy-pack" data-id="nhiespicy">${buyButtonLabel()}</button>` : ""}
        </div>
      ` : ""}
      ` : `
      <div class="section-title">Tone filter</div>
      <div class="seg">${tones}</div>
      <p class="hint">Optional. Leave all three on for the full deck in this mode.</p>

      <div class="section-title">How you play</div>
      <div class="seg">
        <button type="button" data-act="set-variant" data-id="classic" aria-pressed="${state.variant === "classic"}">Truth or Dare</button>
        <button type="button" data-act="set-variant" data-id="deck" aria-pressed="${state.variant === "deck"}">Card draw</button>
        <button type="button" data-act="set-variant" data-id="rapid" aria-pressed="${state.variant === "rapid"}">Rapid truths</button>
      </div>
      <p class="hint">${variantHint()}</p>
      `}

      <div class="section-title">Drink penalty</div>
      <div class="seg">${pens}</div>
      <p class="hint">Agreed in advance. Anyone can drink water instead. The app counts each penalty as one drink toward the cap.</p>

      <div class="section-title">Pace</div>
      <div class="card">
        ${isNHIE() ? "" : `<label class="range"><span>Timer</span><span>${state.timerSeconds}s</span></label>
        <input type="range" min="30" max="60" step="5" value="${state.timerSeconds}" data-act="set-timer">`}
        <div class="field"><span>Max drinks per person</span><input class="num" type="number" min="0" max="20" value="${state.maxDrinks}" data-act="set-max-drinks"></div>
        <div class="field"><span>Max rounds (0 = no cap)</span><input class="num" type="number" min="0" max="30" value="${state.maxRounds}" data-act="set-max-rounds"></div>
        <div class="field"><span>Water reminder every N turns</span><input class="num" type="number" min="0" max="20" value="${state.waterEvery}" data-act="set-water"></div>
        <div class="field"><span>Play direction</span>
          <div class="seg" style="flex:1;max-width:190px">
            <button type="button" data-act="set-dir" data-id="1" aria-pressed="${state.direction === 1}">Clockwise</button>
            <button type="button" data-act="set-dir" data-id="-1" aria-pressed="${state.direction === -1}">Other way</button>
          </div>
        </div>
        <p class="hint">Set 0 on the caps or reminders to turn them off. Stop the game if anyone is uncomfortable.</p>
      </div>

      <div class="section-title">Packs</div>
      ${renderPackTeasers()}
      <p class="hint">Optional extras. The first pack is priced, but payments are not live yet.</p>

      <div class="mt-lg stack">
        <button class="btn ${(isNHIE() && state.nhieRound === "spicy" && !isNhieSpicyUnlocked()) ? "btn-soon" : "btn-gold"}" data-act="${(isNHIE() && state.nhieRound === "spicy" && !isNhieSpicyUnlocked()) ? "buy-pack" : "start"}"${(isNHIE() && state.nhieRound === "spicy" && !isNhieSpicyUnlocked()) ? ' data-id="nhiespicy"' : ""}>${(isNHIE() && state.nhieRound === "spicy" && !isNhieSpicyUnlocked()) ? "Coming soon" : "Start the night"}</button>
        <button class="btn btn-ghost" data-act="open-rules" data-from="setup">Read the rules first</button>
      </div>
      ${afroFooter()}
    </section>`;
  }

  function renderPackTeasers() {
    if (!packCatalog.length) return "<p class='hint'>No packs loaded.</p>";
    const teaserPacks = packCatalog.filter((pack) => pack.group !== "country");
    return teaserPacks.map((pack) => {
      const on = isPackUnlocked(pack);
      const price = packPriceLabel(pack);
      const save = packSaveLabel(pack);
      const lockedMeta = isPriceRevealed(pack.id)
        ? `<small>${esc(price)} · Locked</small>${save ? `<small class="pack-save">${esc(save)}</small>` : ""}`
        : `<small class="lock-teaser" aria-label="Locked">🔐</small>`;
      const status = on ? `<small>Unlocked · included tonight</small>` : lockedMeta;
      return `<button type="button" class="pack-teaser" data-act="open-packs" data-from="setup" data-id="${pack.id}">
        <span><strong>${esc(pack.title)}</strong>${on ? status : status}</span>
        <span class="pill">${on ? "Open" : "🔐"}</span>
      </button>`;
    }).join("");
  }

  function renderPacks() {
    const groups = [
      { id: "featured", title: "Already on the table" },
      { id: "nights", title: "Nights out" },
      { id: "pass", title: "All Africa pass" },
      { id: "country", title: "Home decks" }
    ];
    const sections = groups.map((g) => {
      const packs = packCatalog.filter((p) => (p.group || "featured") === g.id);
      if (!packs.length) return "";
      return `<div class="section-title">${esc(g.title)}</div>` + packs.map((pack) => renderPackDetail(pack)).join("");
    }).join("");
    return `<section class="screen" data-screen="packs">
      <div class="topbar">
        <div class="mini-brand">${brand()}</div>
        <button class="icon-btn" data-act="close-packs">Back</button>
      </div>
      <span class="kicker">Optional extras</span>
      <h1 style="font-family:var(--font-d);font-style:italic;font-weight:500;font-size:2.1rem;color:var(--gold-2);margin:0 0 8px">Packs</h1>
      <p class="tagline" style="text-align:left;margin:0 0 18px;max-width:none">Afro feel, home decks and nights out. Country decks stay separate — never mixed.${isIosBilling() ? "" : " Payments are not live yet."}</p>
      ${sections || "<p class='hint'>No packs loaded.</p>"}
      ${isIosBilling() ? `<div class="mt-lg"><button class="btn btn-ghost" data-act="restore-purchases">Restore Purchases</button></div>` : ""}
      ${afroFooter()}
    </section>`;
  }

  function renderPackDetail(pack) {
    const included = packIncludes(pack);
    const unlocked = isPackUnlocked(pack);
    const enabled = included.length
      ? included.every((id) => window.DOD.isEnabled(id))
      : window.DOD.isEnabled(pack.id);
    const price = packPriceLabel(pack);
    const save = packSaveLabel(pack);
    const revealed = unlocked || isPriceRevealed(pack.id);
    const counts = pack.counts || {};
    const countLine = [counts.truths && `${counts.truths} truths`, counts.dares && `${counts.dares} dares`, counts.kissandtell && `${counts.kissandtell} Kiss and Tell`, counts.never && `${counts.never} Never have I ever`, counts.statements && `${counts.statements} statements`].filter(Boolean).join(", ");
    const previews = previewCards(pack).map((c) => {
      const kind = c.type === "dare" ? "Dare" : c.type === "never" ? "Never have I ever" : (c.mode === "kissandtell" ? "Kiss and Tell" : "Truth");
      return `<li><span class="pill">${esc(kind)}</span><p>${esc(c.text)}</p></li>`;
    }).join("");
    const testHint = isIosBilling()
      ? (included.length ? (pack.id === "allafrica" ? " This pass unlocks all five country decks." : " This bundle unlocks Night Out and Spicy 18+.") : "")
      : ` This is a test unlock. Real payments will use Google Play billing or Stripe later.${included.length ? (pack.id === "allafrica" ? " This pass unlocks all five country decks." : " This bundle unlocks Night Out and Spicy 18+.") : ""}`;
    const actions = unlocked
      ? `<button class="btn ${enabled ? "btn-gold" : "btn-ghost"}" data-act="toggle-pack" data-id="${pack.id}">${enabled ? "Included tonight" : "Off tonight"}</button>
         <p class="hint">${testHint.trim()}</p>`
      : (revealed
        ? `<button class="btn ${isIosBilling() ? "btn-gold" : "btn-soon"}" data-act="buy-pack" data-id="${pack.id}">${buyButtonLabel()}</button>
         <p class="hint">${esc(buyHint(pack, price))}</p>`
        : "");
    const priceOrLock = unlocked
      ? `<span class="price">${esc(price)}</span>`
      : (revealed
        ? `<span class="price">${esc(price)}</span>`
        : `<button type="button" class="lock-only-btn" data-act="reveal-price" data-id="${pack.id}" aria-label="Show price">🔐</button>`);
    return `<article class="pack-card${unlocked ? "" : " locked"}" data-pack="${pack.id}">
      <div class="pack-top">
        <h2>${esc(pack.title)}</h2>
        ${priceOrLock}
      </div>
      ${revealed && save ? `<p class="pack-save">${esc(save)}</p>` : ""}
      ${unlocked
        ? "<div class='unlocked-row'>Unlocked</div>"
        : (revealed
          ? "<div class='lock-row'><span class='padlock' aria-hidden='true'>🔐</span> Locked</div>"
          : "")}
      <p class="blurb">${esc(pack.blurb || "")}${countLine ? " " + esc(countLine) + "." : ""}</p>
      <div class="section-title">Preview</div>
      <ul class="previews">${previews || "<li><p>Preview cards will appear here.</p></li>"}</ul>
      ${actions}
    </article>`;
  }

  function variantHint() {
    if (isKissTell()) return "You get a Kiss and Tell question each turn. Spill, then the table votes. If you refuse, drink or take a dare.";
    if (state.variant === "rapid") return "Each player gets one quick truth. If they reveal a secret, everyone else drinks.";
    if (state.variant === "deck") return "Don’t choose — draw a truth or a dare, like a card from a deck.";
    return "On your turn, pick Truth or Dare. Refuse either and you take the drink.";
  }

  function renderPlay() {
    const rail = state.players.map((p, i) => {
      const cur = i === state.turnIndex ? " current" : "";
      const lim = state.maxDrinks > 0 && p.drinks >= state.maxDrinks ? " limit" : "";
      const pair = p.id === state.partnerId ? " current" : "";
      return `<div class="avatar${cur}${lim}${pair}">
        <div class="orb">${esc(String(p.number))}</div>
        <div class="nm">${esc(p.name)}</div>
        <div class="drinks">${p.drinks}${state.maxDrinks ? "/" + state.maxDrinks : ""}</div>
      </div>`;
    }).join("");
    return `<section class="screen" data-screen="play">
      <div class="topbar">
        <div class="mini-brand">${brand()}</div>
        <div style="display:flex;gap:8px">
          <button class="icon-btn" data-act="open-rules" data-from="play">Rules</button>
          <button class="icon-btn" data-act="confirm-end" aria-label="End game">End</button>
        </div>
      </div>
      <div class="stats"><span>Round ${state.round}${state.maxRounds ? " / " + state.maxRounds : ""} · ${esc(modeLabel(state.mode))}${isNHIE() ? " · " + (state.nhieRound === "spicy" ? "Spicy 18+" : "Mild") : ""}</span><span>${esc(penaltyMeta().label)} ${isNHIE() ? "if you’ve done it" : "if you’re caught"}</span></div>
      <div class="players-rail">${rail}</div>
      ${renderPhase()}
    </section>`;
  }

  function renderPhase() {
    if (state.phase === "partner") return renderPartner();
    if (state.phase === "choose") return renderChoose();
    if (state.phase === "nhie") return renderNHIE();
    if (state.phase === "nhie-pick") return renderNHIEPick();
    if (state.phase === "card") return renderCard();
    if (state.phase === "vote") return renderVote();
    if (state.phase === "dare-check") return renderDareCheck();
    if (state.phase === "rapid-secret") return renderRapid();
    if (state.phase === "refuse-choice") return renderRefuseChoice();
    if (state.phase === "result") return renderResult();
    return "";
  }

  function renderNHIE() {
    const card = state.currentCard;
    if (!card) return `<p class="hint">Drawing a statement…</p>`;
    const p = currentPlayer();
    const roundLabel = card.round === "spicy" ? "Spicy 18+" : "Mild";
    const remaining = nhiePool(true).length;
    const total = nhiePool(false).length;
    const used = Math.max(0, total - remaining);
    return `<div class="turn-head"><h1>${esc(p ? p.name + " reads" : "Never have I ever")}</h1>
      <p>Anyone who has done this takes ${esc(penaltyMeta().short)}. Then continue, or call out someone you think is lying.</p></div>
      <article class="prompt-card" data-nhie="${esc(card.id)}" data-round="${esc(card.round || "")}">
        <div class="meta">
          <span class="pill">Never have I ever · ${esc(roundLabel)}</span>
          <span class="pill">${used} / ${total}</span>
        </div>
        <blockquote>${esc(cardText(card))}</blockquote>
      </article>
      <div class="stack mt">
        <button class="btn btn-gold" data-act="nhie-next">Sips taken · next</button>
        <button class="btn btn-ghost" data-act="nhie-call">Call someone out</button>
      </div>`;
  }

  function renderNHIEPick() {
    const card = state.currentCard;
    const buttons = state.players.map((p) =>
      `<button class="btn btn-ghost" data-act="nhie-accuse" data-id="${p.id}">${esc(p.name)}</button>`
    ).join("");
    return `<div class="vote-stage">
      <span class="kicker">Calling it</span>
      <h1>Who do you think is lying?</h1>
      <p>Pick the player the table wants to call out. Then vote Buying it or Calling it.</p>
      <article class="prompt-card" style="min-height:auto;margin-bottom:16px;text-align:left">
        <blockquote style="font-size:1.15rem">${esc(cardText(card))}</blockquote>
      </article>
      <div class="stack">${buttons}
        <button class="btn btn-ghost" data-act="nhie-cancel-call">Back</button>
      </div>
    </div>`;
  }

  function renderPartner() {
    const p = currentPlayer();
    const others = state.players.filter((x) => x.id !== p.id).map((x) =>
      `<button class="btn btn-soft" data-act="pick-partner" data-id="${x.id}">${esc(x.name)}</button>`
    ).join("");
    return `<div class="turn-head"><h1>${esc(p.name)} picks a partner</h1><p>Couples cards are read to both of you. The table still votes.</p></div>
      <div class="stack">${others}</div>`;
  }

  function renderChoose() {
    const p = currentPlayer();
    return `<div class="turn-head"><h1>${esc(turnTitle())}</h1><p>Pick truth or dare. The table will vote on a truth.</p></div>
      <div class="choice-grid">
        <button class="choice" data-act="pick-type" data-id="truth"><strong>Truth</strong><span>Answer, then they vote</span></button>
        <button class="choice" data-act="pick-type" data-id="dare"><strong>Dare</strong><span>Do it, or take the drink</span></button>
      </div>
      <p class="hint" style="text-align:center;margin-top:16px">${p && p.passedThisRound ? "Your free pass is already used this round." : "You can pass once this round with no drink."}</p>`;
  }

  function renderCard() {
    const card = state.currentCard;
    if (!card) {
      if (isKissTell()) return `<p class="hint">Drawing a question…</p>`;
      state.phase = "choose";
      return renderChoose();
    }
    const kind = state.choice === "dare" ? "Dare" : "Truth";
    const prompt = isKissTell() && state.choice === "truth"
      ? "Spill the story. Talk about you — no names for anyone who isn’t playing. Then the table votes."
      : state.choice === "truth" ? "Answer honestly. Then the table votes." : "Keep it consensual and at the table.";
    const refuseLabel = isKissTell() && state.choice === "truth" ? "Refuse · drink or dare" : "Refuse · take the drink";
    return `<div class="turn-head"><h1>${esc(turnTitle())}</h1><p>${prompt}</p></div>
      <article class="prompt-card" data-pack="${card.pack || ""}">
        <div class="meta">
          <span class="pill">${esc(kind)} · ${esc(card.tone)}</span>
          <span class="pill">${esc(card.pack ? packTitle(card.pack) : modeLabel(card.mode))}${card.pack ? " · " + esc(modeLabel(card.mode)) : ""}</span>
        </div>
        <blockquote>${esc(cardText(card))}</blockquote>
        ${timerSVG()}
      </article>
      <div class="stack mt">
        <button class="btn btn-gold" data-act="answered">${state.choice === "dare" ? "I did it — or I’m ready" : "I answered"}</button>
        <button class="btn btn-ghost" data-act="pass">Pass</button>
        <button class="btn btn-ghost" data-act="refuse">${refuseLabel}</button>
      </div>`;
  }

  function renderRefuseChoice() {
    const p = currentPlayer();
    const card = state.currentCard;
    return `<div class="vote-stage" data-kt-refuse="1">
      <span class="kicker">Kiss and Tell</span>
      <h1>Spill, or choose</h1>
      <p>${esc(p.name)} refused the question. Take ${esc(penaltyMeta().short)}, or take a dare instead.</p>
      ${card ? `<article class="prompt-card" style="min-height:auto;margin-bottom:16px;text-align:left">
        <div class="meta"><span class="pill">Passed on</span></div>
        <blockquote style="font-size:1.15rem">${esc(cardText(card))}</blockquote>
      </article>` : ""}
      <div class="vote-grid">
        <button class="vote-btn vote-call" data-act="kt-drink">
          <strong>I’ll drink</strong>
          <span>Take the agreed drink and the turn ends.</span>
        </button>
        <button class="vote-btn vote-buy" data-act="kt-dare">
          <strong>I’ll take a dare</strong>
          <span>A Kiss and Tell dare, or one from the deck.</span>
        </button>
      </div>
    </div>`;
  }

  function renderVote() {
    const p = voteTarget();
    const card = state.currentCard;
    const kicker = isNHIE() ? "Calling it" : "The hook";
    const lead = isNHIE()
      ? "The table decides whether they told the truth about this one. Then one person taps the result."
      : "The table decides together, then one person taps the result.";
    return `<div class="vote-stage">
      <span class="kicker">${kicker}</span>
      <h1>Did ${esc(p ? p.name : "they")} tell the truth?</h1>
      <p>${lead}</p>
      <article class="prompt-card" style="min-height:auto;margin-bottom:16px;text-align:left">
        <div class="meta"><span class="pill">${isNHIE() ? "Never have I ever" : "Truth"}</span></div>
        <blockquote style="font-size:1.15rem">${esc(cardText(card))}</blockquote>
      </article>
      <div class="vote-grid">
        <button class="vote-btn vote-buy" data-act="vote" data-id="buy">
          <strong>Buying it</strong>
          <span>The table believes them. No drink.</span>
        </button>
        <button class="vote-btn vote-call" data-act="vote" data-id="call">
          <strong>Calling it</strong>
          <span>The table thinks they’re lying. They drink.</span>
        </button>
      </div>
    </div>`;
  }

  function renderDareCheck() {
    const p = currentPlayer();
    return `<div class="vote-stage">
      <h1>Did ${esc(p.name)} do the dare?</h1>
      <p>If they refused, they take ${esc(penaltyMeta().short)}.</p>
      <div class="stack mt">
        <button class="btn btn-gold" data-act="dare-done">They did it</button>
        <button class="btn btn-rose" data-act="dare-no">They refused</button>
      </div>
    </div>`;
  }

  function renderRapid() {
    const p = currentPlayer();
    return `<div class="vote-stage">
      <h1>Did ${esc(p.name)} reveal a secret?</h1>
      <p>If yes, everyone else takes ${esc(penaltyMeta().short)}. The table can still call a thin answer.</p>
      <div class="vote-grid" style="margin-top:10px">
        <button class="vote-btn vote-buy" data-act="rapid" data-id="no"><strong>Keep moving</strong><span>No extra drinks.</span></button>
        <button class="vote-btn vote-call" data-act="rapid" data-id="yes"><strong>A secret</strong><span>The others drink.</span></button>
      </div>
      <div class="stack mt">
        <button class="btn btn-ghost" data-act="vote" data-id="call">Or call it — they were lying</button>
      </div>
    </div>`;
  }

  function renderResult() {
    const r = state.result || { kind: "bought", title: "Next", body: "" };
    return `<div class="result ${r.kind === "called" || r.kind === "penalty" ? "called" : ""}">
      <span class="kicker">${r.kind === "called" ? "The table has spoken" : "Result"}</span>
      <h1>${esc(r.title)}</h1>
      <p>${esc(r.body)}</p>
      <div class="stack mt">
        <button class="btn btn-gold" data-act="next">${isNHIE() ? "Next statement" : "Next player"}</button>
        <button class="btn btn-ghost" data-act="share-afro">Share to Afro Vibe</button>
      </div>
      ${afroFooter()}
    </div>`;
  }

  function renderRules() {
    return `<section class="screen rules" data-screen="rules">
      <div class="topbar">
        <div class="mini-brand">${brand()}</div>
        <button class="icon-btn" data-act="close-rules">Back</button>
      </div>
      <h1>Rules</h1>
      <p>${esc(CFG.tagline)} One phone in the middle of the table. Adults only.</p>

      <h2>Adults only</h2>
      <p>Everyone playing must be 18 or over the legal drinking age where they are. Confirm that before you start. This game has adult, suggestive themes. It is not for anyone under 18.</p>

      <h2>How a turn works</h2>
      <ol>
        <li>Choose how many people are playing, from 2 to 16. They sit in a circle as Player 1, Player 2, and so on. Pick a direction. You can appoint someone to keep an eye on safety.</li>
        <li>Choose a mode: Warm-up, Spicy, Couples, No Filter, Kiss and Tell, or Never Have I Ever. In the first five, you can also thin the deck with a flirty, kinky or cheeky tone filter.</li>
        <li>On your turn, pick <strong>Truth</strong> or <strong>Dare</strong> (or draw a card, in card-draw play). If you refuse either, take the drink penalty you agreed at the start — 1 sip, 2 sips, or a small shot.</li>
        <li>A truth must be answered honestly, out loud, before the timer ends.</li>
        <li><strong>Then the table votes.</strong> This is the game. After a truth, the group decides together: <strong>Buying it</strong> or <strong>Calling it</strong>. If they call it, they think the speaker is lying, and the speaker takes the drink. If they buy it, play moves on.</li>
        <li>A dare must be short, at the table, and only go ahead with a clear yes from anyone involved. Completing it ends the turn. Refusing it costs the drink.</li>
      </ol>

      <h2>Time, passing, and limits</h2>
      <ul>
        <li>You have 30–60 seconds (set in setup) to start your answer or dare. If time runs out, take the drink.</li>
        <li>The safe word is <strong>pass</strong>. Each player may pass once per round with no penalty and draw again. A second skip in the same round costs the drink.</li>
        <li>Agree a maximum number of drinks per person, and a number of rounds, before you start. When someone hits the drink cap, they skip further drinks and the app will warn you.</li>
        <li>Alternate with water. Pace yourselves. A non-alcoholic drink is always fine.</li>
      </ul>

      <h2>Variants</h2>
      <ul>
        <li><strong>Truth or Dare</strong> — the standard game, with the vote after every truth.</li>
        <li><strong>Card draw</strong> — you don’t choose; the deck hands you a truth or a dare.</li>
        <li><strong>Rapid truths</strong> — each player gets one quick truth. If they reveal a secret, everyone else drinks. The table can still call a dishonest answer.</li>
        <li><strong>Couples</strong> — the current player picks a partner. Prompts are for the two of you together. The table still votes.</li>
      </ul>

      <h2>Kiss and Tell</h2>
      <p>Each turn, the player gets one outrageous question about their own past kisses, hookups, exes or dating secrets. They have to spill. Talk about yourself only — do not name or expose anyone who is not playing.</p>
      <ul>
        <li>After they answer, the table still votes <strong>Buying it</strong> or <strong>Calling it</strong>. If they call it, the speaker is judged to be lying and takes the drink.</li>
        <li>If they refuse the question, they choose: take the agreed drink, or take a dare (a Kiss and Tell dare, or another dare from the deck). Completing the dare ends the turn. Refusing the dare costs the drink.</li>
        <li>A free pass still lets you skip once per round and draw a new question, with no drink.</li>
      </ul>

      <h2>Never Have I Ever</h2>
      <p>One statement at a time is read to the table. Anyone who has done it takes the agreed drink — a sip, two sips, or a small shot. There is no timer and no single speaker under pressure.</p>
      <ul>
        <li>Pick a round in setup: <strong>Mild</strong> is free (lighter confessions). <strong>Spicy 18+</strong> is a paid unlock at £2.99 (R59) — more adult, still non-explicit. Three spicy statements are visible as a preview while it is locked. Payments are not live yet; the button says Coming soon.</li>
        <li>Statements are shuffled. You will not see a repeat in that round until every statement has been used; then the app shuffles and starts that round again.</li>
        <li>Players rotate as the reader. After sips are taken, tap <strong>Sips taken · next</strong>.</li>
        <li>The Calling it twist still applies: if the table thinks someone is lying about whether they have done it, tap <strong>Call someone out</strong>, pick that player, and vote <strong>Buying it</strong> or <strong>Calling it</strong>. If they are called, they take the drink.</li>
      </ul>

      <h2>Packs</h2>
      <p>Optional premium packs add extra cards or rounds. <strong>Night Out</strong> and <strong>Spicy 18+</strong> stay £2.99 (R59), or £4.00 (R79) together. New home decks — South Africa, Zimbabwe, Nigeria, Ghana and Rwanda — stay separate, never mixed, at £1.49 (R29) each. An <strong>All Africa</strong> yearly pass is £4.99 (R99). There are also Girls' Trip, Boys' Night, Football and Goduka packs at £1.49 (R29). They follow the same safety rules. Payments are not live yet — the button says Coming soon.</p>

      <h2>Safety, consent, and moderation</h2>
      <div class="safety">
        <ul>
          <li>No pressure. Anyone can say pass once per round. <strong>No means no.</strong> Stop immediately if anyone feels uncomfortable.</li>
          <li>No clothing removal. No sending messages without a clear yes from the person whose phone or contact is involved.</li>
          <li>Do not name or expose people who are not at the table. Stories stay about the player speaking.</li>
          <li>No touching unless both people clearly agree. Nothing illegal, nothing that could harm or humiliate, and no dares involving people who are not playing.</li>
          <li>Don’t combine this game with driving or any other risky activity. If you’ve been drinking, do not drive.</li>
          <li>Check in with each other after the game. Look after anyone who had a hard turn.</li>
        </ul>
      </div>
      <div class="mt">
        <button class="btn btn-gold" data-act="close-rules">Back</button>
      </div>
    </section>`;
  }

  function renderEnd() {
    const rows = state.players.map((p) =>
      `<div class="field"><span>${esc(p.name)}</span><span>${p.drinks} drink${p.drinks === 1 ? "" : "s"}</span></div>`
    ).join("");
    return `<section class="screen" data-screen="end" style="padding-top:8vh;text-align:center">
      <span class="kicker">That’s the night</span>
      <div class="wordmark"><div class="brand">${brand()}</div></div>
      <p class="tagline">${esc(state.endReason || "")} Check in with each other before you head off. Don’t drive if you’ve been drinking.</p>
      <div class="card mt" style="text-align:left">${rows}</div>
      <div class="stack mt-lg">
        <button class="btn btn-gold" data-act="again">Same table, new night</button>
        <button class="btn btn-ghost" data-act="share-afro">Share to Afro Vibe</button>
        <button class="btn btn-ghost" data-act="home">Back to the door</button>
      </div>
      ${afroFooter()}
    </section>`;
  }

  function render() {
    document.title = CFG.name;
    let html = "";
    if (state.screen === "gate") html = renderGate();
    else if (state.screen === "setup") html = renderSetup();
    else if (state.screen === "play") html = renderPlay();
    else if (state.screen === "packs") html = renderPacks();
    else if (state.screen === "rules") html = renderRules();
    else if (state.screen === "end") html = renderEnd();
    if (state.toast) html += `<div class="toast" role="status">${esc(state.toast)}</div>`;
    if (state.overlay) {
      html += `<div class="overlay"><div class="sheet">
        <h2>${esc(state.overlay.title)}</h2>
        <p>${esc(state.overlay.body)}</p>
        <div class="stack">
          <button class="btn btn-rose" data-act="end-now">End the game</button>
          <button class="btn btn-ghost" data-act="cancel-overlay">Keep playing</button>
        </div>
      </div></div>`;
    }
    if (state.loadError) html += `<p class="error">${esc(state.loadError)}</p>`;
    $app.innerHTML = html;
    const sc = $app.querySelector(".screen");
    if (sc && state.screen !== lastScreen) sc.classList.add("enter");
    lastScreen = state.screen;
  }

  function onClick(e) {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const act = btn.getAttribute("data-act");
    const id = btn.getAttribute("data-id");

    if (act === "toggle-self" || act === "toggle-all") {
      if (act === "toggle-self") state.confirmSelf = e.target.checked;
      else state.confirmAll = e.target.checked;
      const btn = document.querySelector('[data-act="enter"]');
      if (btn) btn.disabled = !(state.confirmSelf && state.confirmAll);
      return;
    }
    if (act === "enter") {
      if (state.confirmSelf && state.confirmAll) {
        state.screen = "setup";
        render();
      }
      return;
    }
    if (act === "open-rules") {
      if (state.screen === "play") stopTimer();
      state.rulesFrom = btn.getAttribute("data-from") || state.screen;
      state.pausedLeft = state.timeLeft;
      state.screen = "rules";
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (act === "close-rules") {
      state.screen = state.rulesFrom || "setup";
      if (state.screen === "play" && state.phase === "card" && state.currentCard && state.timeLeft > 0) {
        startTimerFromRemaining();
      }
      render();
      return;
    }
    if (act === "open-packs") {
      state.packsFrom = btn.getAttribute("data-from") || state.screen;
      state.screen = "packs";
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (act === "close-packs") {
      state.screen = state.packsFrom || "setup";
      render();
      return;
    }
    if (act === "reveal-price") {
      if (id) {
        state.priceRevealed = state.priceRevealed || {};
        state.priceRevealed[id] = true;
      }
      render();
      return;
    }
    if (act === "restore-purchases") {
      const billing = window.DOD && window.DOD.billing;
      if (!billing || typeof billing.restore !== "function") {
        toast("Restore isn’t available here.");
        return;
      }
      Promise.resolve(billing.restore()).then((res) => {
        const ids = (res && (res.packIds || res.productIds)) || [];
        if (res && res.ok && ids.length) {
          ids.forEach((pid) => window.DOD.unlock(pid, "restore"));
          rebuildDeck();
          toast(ids.length === 1 ? "Purchase restored." : "Purchases restored.");
          render();
          return;
        }
        toast((res && res.message) || "No previous purchases to restore.");
        render();
      }).catch(() => {
        toast("Couldn’t restore purchases. Try again in a moment.");
      });
      return;
    }
    if (act === "buy-pack") {
      const pack = packById(id);
      if (pack && !isPriceRevealed(pack.id) && !(window.DOD && window.DOD.isUnlocked && window.DOD.isUnlocked(pack.id))) {
        state.priceRevealed = state.priceRevealed || {};
        state.priceRevealed[pack.id] = true;
        render();
        return;
      }
      const result = window.DOD.billing && window.DOD.billing.purchase
        ? window.DOD.billing.purchase(pack || { id })
        : Promise.resolve({ ok: false, reason: "coming_soon" });
      Promise.resolve(result).then((res) => {
        if (res && res.ok && pack) {
          window.DOD.unlock(pack.id, "purchase");
          rebuildDeck();
          toast(`${pack.title} is unlocked.`);
          render();
          return;
        }
        if (res && (res.reason === "cancelled" || res.reason === "user_cancelled")) {
          toast("Purchase cancelled.");
          return;
        }
        const price = packPriceLabel(pack || { price: { label: "£1.49 (R29)" } });
        if (res && res.reason && res.reason !== "coming_soon") {
          toast(res.message || "Couldn’t complete the purchase. Try Restore Purchases if you already bought this.");
          return;
        }
        toast(isIosBilling()
          ? (res && res.message) || "Couldn’t complete the purchase."
          : `Coming soon. This pack will be ${price}. Payments aren’t live yet.`);
        render();
      }).catch(() => {
        toast("Couldn’t complete the purchase. Try again in a moment.");
      });
      return;
    }
    if (act === "toggle-pack") {
      const pack = packById(id);
      const included = packIncludes(pack);
      const ids = included.length ? included : [id];
      if (ids.some((pid) => !window.DOD.isUnlocked(pid))) return;
      const turnOn = !ids.every((pid) => window.DOD.isEnabled(pid));
      ids.forEach((pid) => window.DOD.setEnabled(pid, turnOn));
      rebuildDeck();
      render();
      return;
    }
    if (act === "players-inc") {
      setPlayerCount((state.playerCount || state.players.length || DEFAULT_PLAYERS) + 1, true);
      return;
    }
    if (act === "players-dec") {
      setPlayerCount((state.playerCount || state.players.length || DEFAULT_PLAYERS) - 1, true);
      return;
    }
    if (act === "set-country") {
      state.homeCountry = (state.homeCountry === id) ? "" : id;
      render();
      return;
    }
    if (act === "share-afro") { shareAfroVibe(); return; }
    if (act === "set-mode") { state.mode = id; render(); return; }
    if (act === "toggle-tone") {
      if (state.tones.includes(id)) {
        if (state.tones.length === 1) { toast("Leave at least one tone on."); return; }
        state.tones = state.tones.filter((t) => t !== id);
      } else state.tones = state.tones.concat(id);
      render();
      return;
    }
    if (act === "set-variant") { state.variant = id; render(); return; }
    if (act === "set-nhie-round") { state.nhieRound = id === "spicy" ? "spicy" : "mild"; render(); return; }
    if (act === "nhie-next") { advanceTurn(); return; }
    if (act === "nhie-call") { state.phase = "nhie-pick"; render(); return; }
    if (act === "nhie-cancel-call") { state.phase = "nhie"; render(); return; }
    if (act === "nhie-accuse") {
      state.accuseId = id;
      state.phase = "vote";
      render();
      return;
    }
    if (act === "set-penalty") { state.penalty = id; render(); return; }
    if (act === "set-dir") { state.direction = Number(id); render(); return; }
    if (act === "start") { startGame(); return; }
    if (act === "pick-partner") {
      state.partnerId = id;
      if (state.variant === "deck" || state.variant === "rapid") {
        if (state.variant === "rapid") dealRapid();
        else dealDraw();
      } else {
        state.phase = "choose";
        render();
      }
      return;
    }
    if (act === "pick-type") { beginCard(id); return; }
    if (act === "answered") { onAnswered(); return; }
    if (act === "pass") { onPass(); return; }
    if (act === "refuse") {
      stopTimer();
      if (isKissTell() && state.choice === "truth") {
        state.phase = "refuse-choice";
        render();
        return;
      }
      applyPenalty(currentPlayer(), "refused the prompt", false);
      return;
    }
    if (act === "kt-drink") {
      applyPenalty(currentPlayer(), "refused to spill", false);
      return;
    }
    if (act === "kt-dare") {
      const dare = drawKissDare();
      if (!dare) {
        toast("No dares left to draw. Take the drink, or pass if you still have one.");
        return;
      }
      state.choice = "dare";
      state.currentCard = dare;
      state.phase = "card";
      startTimer();
      render();
      return;
    }
    if (act === "vote") { onVote(id === "call"); return; }
    if (act === "dare-done") { onDareResult(true); return; }
    if (act === "dare-no") { onDareResult(false); return; }
    if (act === "rapid") { onRapidSecret(id === "yes"); return; }
    if (act === "next") { advanceTurn(); return; }
    if (act === "confirm-end") {
      state.overlay = {
        title: "End the game?",
        body: "Check in with each other. Don’t drive if you’ve been drinking."
      };
      render();
      return;
    }
    if (act === "cancel-overlay") { state.overlay = null; render(); return; }
    if (act === "end-now") { state.overlay = null; endGame("You ended the night."); return; }
    if (act === "again") {
      state.screen = "setup";
      state.phase = "choose";
      render();
      return;
    }
    if (act === "home") {
      state.screen = "gate";
      state.confirmSelf = false;
      state.confirmAll = false;
      render();
    }
  }

  function startTimerFromRemaining() {
    stopTimer();
    if (state.timeLeft <= 0) state.timeLeft = state.timerSeconds;
    timerId = setInterval(() => {
      state.timeLeft -= 1;
      if (state.timeLeft <= 0) {
        stopTimer();
        if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
        applyPenalty(currentPlayer(), "time ran out", true);
        return;
      }
      const el = document.querySelector("[data-timer-num]");
      const wrap = document.querySelector(".timer-wrap");
      const circle = document.querySelector(".timer-ring .val");
      if (el) el.textContent = String(state.timeLeft);
      if (wrap) wrap.classList.toggle("low", state.timeLeft <= 8);
      if (circle) {
        const c = 2 * Math.PI * 22;
        circle.style.strokeDasharray = String(c);
        circle.style.strokeDashoffset = String(c * (1 - state.timeLeft / state.timerSeconds));
      }
    }, 1000);
  }

  $app.addEventListener("click", onClick);
  $app.addEventListener("submit", onClick);
  $app.addEventListener("input", (e) => {
    const act = e.target.getAttribute("data-act");
    if (act === "set-timer") {
      state.timerSeconds = Number(e.target.value);
      const label = e.target.previousElementSibling;
      if (label && label.lastElementChild) label.lastElementChild.textContent = state.timerSeconds + "s";
      return;
    }
    if (act === "set-max-drinks") state.maxDrinks = Math.max(0, Number(e.target.value) || 0);
    if (act === "set-max-rounds") state.maxRounds = Math.max(0, Number(e.target.value) || 0);
    if (act === "set-water") state.waterEvery = Math.max(0, Number(e.target.value) || 0);
  });
  $app.addEventListener("change", (e) => {
    const act = e.target.getAttribute("data-act");
    if (act === "toggle-self" || act === "toggle-all") onClick(e);
  });

  const nativeShell = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  if ("serviceWorker" in navigator && !nativeShell) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  setPlayerCount(state.playerCount || DEFAULT_PLAYERS);

  const notices = (window.DOD.consumePackQuery && window.DOD.consumePackQuery()) || [];

  Promise.all([
    fetch("deck.json").then((r) => { if (!r.ok) throw new Error("Could not load the deck."); return r.json(); }),
    fetch("packs/index.json").then((r) => r.ok ? r.json() : { packs: [] }).catch(() => ({ packs: [] }))
  ])
    .then(([data, catalog]) => {
      baseDeck = data;
      packCatalog = (catalog && catalog.packs) || [];
      return Promise.all(packCatalog.map((pack) => {
        if (!pack.file) return Promise.resolve();
        return fetch(pack.file).then((r) => r.ok ? r.json() : null).catch(() => null).then((body) => {
          if (body) {
            packData[pack.id] = body;
            if (body.previewIds && !pack.previewIds) pack.previewIds = body.previewIds;
            if (body.price && !pack.price) pack.price = body.price;
            if (body.blurb && !pack.blurb) pack.blurb = body.blurb;
            if (body.counts && !pack.counts) pack.counts = body.counts;
          }
        });
      }));
    })
    .then(() => {
      rebuildDeck();
      if (notices.length) toast(notices[0]);
      render();
    })
    .catch((err) => {
      state.loadError = err.message || "Could not load the deck.";
      render();
    });
})();
