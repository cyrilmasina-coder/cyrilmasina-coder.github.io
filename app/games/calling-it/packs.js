/* Pack catalog, unlocks, and a billing hook.
   To take payments later: set DOD.billing.provider to "play" or "stripe"
   and implement DOD.billing.purchase(pack). Do not add keys or accounts here. */
(() => {
  const DOD = (window.DOD = window.DOD || {});
  const STORAGE_KEY = "callingit.packs.v1";
  const DEAL_KEY = "callingit.dealPack";
  const ALIASES = { mzansi: "nightout", za: "southafrica" };
  const BUNDLE_UNLOCKS = {
    bundle: ["nightout", "nhiespicy"],
    allafrica: ["southafrica", "zimbabwe", "nigeria", "ghana", "rwanda"]
  };


  DOD.billing = {
    provider: "none",
    async purchase(_pack) {
      return { ok: false, reason: "coming_soon" };
    }
  };

  DOD.canonical = (id) => {
    if (!id) return "";
    return ALIASES[id] || id;
  };

  function migrate(s) {
    const canonList = (arr) => {
      const out = [];
      (arr || []).forEach((id) => {
        const c = DOD.canonical(id);
        if (c && !out.includes(c)) out.push(c);
      });
      return out;
    };
    const canonMap = (obj) => {
      const out = {};
      Object.keys(obj || {}).forEach((k) => {
        out[DOD.canonical(k) || k] = obj[k];
      });
      return out;
    };
    s.unlocked = canonList(s.unlocked);
    if (s.enabled) s.enabled = canonMap(s.enabled);
    if (s.source) s.source = canonMap(s.source);
    return s;
  }

  function readState() {
    try {
      return migrate(JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {});
    } catch {
      return { unlocked: [], enabled: {} };
    }
  }
  function writeState(s) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrate(s)));
    } catch (_) {}
  }

  DOD.isUnlocked = (id) => {
    const c = DOD.canonical(id);
    const s = readState();
    return Array.isArray(s.unlocked) && s.unlocked.includes(c);
  };

  DOD.unlockIds = (id) => {
    const c = DOD.canonical(id);
    if (!c) return [];
    const extra = BUNDLE_UNLOCKS[c] || [];
    return [c].concat(extra.filter((x) => x && x !== c));
  };

  DOD.unlock = (id, source) => {
    const ids = DOD.unlockIds(id);
    if (!ids.length) return false;
    const s = readState();
    s.unlocked = Array.isArray(s.unlocked) ? s.unlocked : [];
    s.enabled = s.enabled || {};
    s.source = s.source || {};
    ids.forEach((c) => {
      if (!s.unlocked.includes(c)) s.unlocked.push(c);
      if (s.enabled[c] === undefined) s.enabled[c] = true;
      s.source[c] = source || s.source[c] || "test";
    });
    writeState(s);
    return true;
  };

  DOD.lock = (id) => {
    const c = DOD.canonical(id);
    const s = readState();
    s.unlocked = (s.unlocked || []).filter((x) => x !== c);
    if (s.enabled) delete s.enabled[c];
    writeState(s);
  };

  DOD.isEnabled = (id) => {
    const c = DOD.canonical(id);
    if (!DOD.isUnlocked(c)) return false;
    const s = readState();
    if (!s.enabled || s.enabled[c] === undefined) return true;
    return !!s.enabled[c];
  };

  DOD.setEnabled = (id, on) => {
    const c = DOD.canonical(id);
    const s = readState();
    s.enabled = s.enabled || {};
    s.enabled[c] = !!on;
    writeState(s);
  };

  DOD.preferDeal = (id) => {
    const c = DOD.canonical(id);
    if (c) sessionStorage.setItem(DEAL_KEY, c);
    else sessionStorage.removeItem(DEAL_KEY);
  };

  DOD.takePreferredDeal = () => {
    const id = sessionStorage.getItem(DEAL_KEY);
    if (id) sessionStorage.removeItem(DEAL_KEY);
    return id ? DOD.canonical(id) : "";
  };

  DOD.peekPreferredDeal = () => {
    const id = sessionStorage.getItem(DEAL_KEY);
    return id ? DOD.canonical(id) : "";
  };

  DOD.packTitle = (id) => {
    const c = DOD.canonical(id);
    const titles = {
      nightout: "Night Out",
      nhiespicy: "Spicy 18+",
      bundle: "Night Out + Spicy 18+",
      girlstrip: "Girls' Trip",
      boysnight: "Boys' Night",
      football: "Football",
      goduka: "Goduka",
      southafrica: "South Africa",
      zimbabwe: "Zimbabwe",
      nigeria: "Nigeria",
      ghana: "Ghana",
      rwanda: "Rwanda",
      allafrica: "All Africa"
    };
    return titles[c] || id || "";
  };

  DOD.consumePackQuery = () => {
    const params = new URLSearchParams(location.search);
    const notice = [];
    const raw = (params.get("unlock") || "").trim();
    if (raw === "clear") {
      writeState({ unlocked: [], enabled: {} });
      notice.push("Test pack unlocks have been cleared.");
    } else if (raw) {
      raw.split(",").map((s) => s.trim()).filter(Boolean).forEach((id) => {
        const c = DOD.canonical(id);
        DOD.unlock(c, "test");
        const titles = { nightout: "Night Out", nhiespicy: "Spicy 18+", bundle: "Night Out + Spicy 18+", girlstrip: "Girls' Trip", boysnight: "Boys' Night", football: "Football", goduka: "Goduka", southafrica: "South Africa", zimbabwe: "Zimbabwe", nigeria: "Nigeria", ghana: "Ghana", rwanda: "Rwanda", allafrica: "All Africa" };
        notice.push(titles[c]
          ? `${titles[c]} is unlocked for testing. Payments are not live yet.`
          : `${c} is unlocked for testing.`);
      });
    }
    const deal = (params.get("deal") || "").trim();
    if (deal) DOD.preferDeal(deal);
    return notice;
  };
})();
