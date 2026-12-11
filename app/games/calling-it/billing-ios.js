/* StoreKit bridge. Loaded only in the native iOS shell. No keys here. */
(() => {
  const DOD = (window.DOD = window.DOD || {});

  const PRODUCT_IDS = {
    southafrica: "app.callingit.pack.southafrica",
    zimbabwe: "app.callingit.pack.zimbabwe",
    nigeria: "app.callingit.pack.nigeria",
    ghana: "app.callingit.pack.ghana",
    rwanda: "app.callingit.pack.rwanda",
    girlstrip: "app.callingit.pack.girlstrip",
    boysnight: "app.callingit.pack.boysnight",
    football: "app.callingit.pack.football",
    goduka: "app.callingit.pack.goduka",
    nightout: "app.callingit.pack.nightout",
    nhiespicy: "app.callingit.pack.nhiespicy",
    bundle: "app.callingit.pack.bundle",
    allafrica: "app.callingit.pass.allafrica"
  };

  const PACK_BY_PRODUCT = Object.fromEntries(
    Object.entries(PRODUCT_IDS).map(([packId, productId]) => [productId, packId])
  );

  const ALL_PRODUCT_IDS = Object.values(PRODUCT_IDS);
  const prices = {};

  function isNative() {
    return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  }

  function plugin() {
    return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CallingItBilling;
  }

  function packIdsFromProducts(productIds) {
    const packs = [];
    (productIds || []).forEach((productId) => {
      const packId = PACK_BY_PRODUCT[productId];
      if (packId && packs.indexOf(packId) === -1) packs.push(packId);
    });
    return packs;
  }

  async function loadPrices() {
    const billing = plugin();
    if (!billing || typeof billing.getProducts !== "function") return;
    try {
      const res = await billing.getProducts({ productIds: ALL_PRODUCT_IDS });
      (res && res.products ? res.products : []).forEach((p) => {
        if (p && p.productId && p.price) prices[p.productId] = p.price;
      });
    } catch (err) {
      /* Products are created later in App Store Connect. Fall back to catalogue labels. */
    }
  }

  function wire() {
    if (!isNative()) return;
    const billing = plugin();
    if (!billing) return;

    DOD.billing = {
      provider: "ios",
      priceLabel(packId) {
        const productId = PRODUCT_IDS[packId];
        return (productId && prices[productId]) || "";
      },
      async purchase(pack) {
        const packId = pack && pack.id;
        const productId = PRODUCT_IDS[packId];
        if (!productId) {
          return { ok: false, reason: "unknown_pack", message: "This pack cannot be bought here." };
        }
        try {
          const res = await billing.purchase({ productId });
          if (res && res.ok) return { ok: true, productId: res.productId || productId, packId };
          return res || { ok: false, reason: "failed" };
        } catch (err) {
          return { ok: false, reason: "failed", message: "Couldn’t complete the purchase." };
        }
      },
      async restore() {
        try {
          const res = await billing.restore();
          const productIds = (res && res.productIds) || [];
          const packIds = packIdsFromProducts(productIds);
          return { ok: packIds.length > 0, productIds, packIds };
        } catch (err) {
          return { ok: false, productIds: [], packIds: [], message: "Couldn’t restore purchases." };
        }
      }
    };

    loadPrices();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wire);
  } else {
    wire();
  }
  window.addEventListener("load", wire);
})();
