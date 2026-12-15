/* ==========================================================================
   Navi Wrocławska — Weekly Offers & Shopping List Module
   ========================================================================== */
(function initWeeklyOffers(global) {
  'use strict';

  const SUPERMARKETS = [
    'All', 'Biedronka', 'Lidl', 'Kaufland', 'Auchan',
    'Carrefour', 'ALDI', 'Netto', 'Dino', 'POLOmarket'
  ];

  const PRODUCT_CATEGORIES = [
    'All categories',
    'Fruits and vegetables',
    'Meat and fish',
    'Dairy and eggs',
    'Bread and bakery',
    'Rice and pasta',
    'Drinks',
    'Snacks',
    'Frozen food',
    'Household essentials',
    'Personal care'
  ];

  const LOYALTY_LINKS = {
    'Moja Biedronka': 'https://www.biedronka.pl/pl/moja-biedronka',
    'Lidl Plus': 'https://www.lidl.pl/c/lidl-plus/s10008161',
    'Kaufland Card XTRA': 'https://www.kaufland.pl/kaufland-card.html',
    'Auchan Skarbonka': 'https://www.auchan.pl/pl/skarbonka',
    'Mój Carrefour': 'https://www.carrefour.pl/moj-carrefour',
    'Netto+': 'https://www.netto.pl/netto-plus/',
    'POLOkarta': 'https://www.polomarket.pl/pl/polokarta.html'
  };

  const CATALOGUE_LINKS = {
    Biedronka: 'https://www.biedronka.pl/pl/gazetki',
    Lidl: 'https://www.lidl.pl/c/gazetki-promocyjne/s10008610',
    Kaufland: 'https://www.kaufland.pl/gazeta-promocyjna.html',
    Auchan: 'https://www.auchan.pl/pl/gazetki',
    Carrefour: 'https://www.carrefour.pl/gazetki-promocyjne',
    ALDI: 'https://www.aldi.pl/gazetki.html',
    Netto: 'https://www.netto.pl/gazetki/',
    Dino: 'https://marketdino.pl/gazetka/',
    POLOmarket: 'https://www.polomarket.pl/pl/gazetka.html'
  };

  // Illustrative sample offers (clearly marked is_demo: true) used only when Supabase has no active rows
  const DEMO_OFFERS = [
    {
      id: 'demo-lidl-bananas',
      supermarket_name: 'Lidl',
      supermarket_logo_url: 'https://logo.clearbit.com/lidl.pl',
      product_name: 'Bananas',
      product_category: 'Fruits and vegetables',
      product_image_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Banana-Single.jpg/320px-Banana-Single.jpg',
      quantity: '1 kg',
      unit: 'kg',
      reference_price: 5.99,
      discounted_price: 3.99,
      currency: 'PLN',
      discount_percentage: 33,
      discount_type: 'Price reduction (33% off)',
      loyalty_card_required: true,
      loyalty_programme: 'Lidl Plus',
      coupon_activation_required: true,
      minimum_purchase_quantity: 1,
      maximum_purchase_quantity: 5,
      offer_conditions: 'Sample offer: Activate coupon in Lidl Plus app at checkout.',
      valid_from: '2026-12-07',
      valid_until: '2026-12-13',
      source_url: CATALOGUE_LINKS.Lidl,
      last_updated: new Date().toISOString(),
      is_active: true,
      is_demo: true
    },
    {
      id: 'demo-biedronka-eggs',
      supermarket_name: 'Biedronka',
      supermarket_logo_url: 'https://logo.clearbit.com/biedronka.pl',
      product_name: 'Eggs (10 pcs)',
      product_category: 'Dairy and eggs',
      product_image_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Chicken_eggs_in_carton.jpg/320px-Chicken_eggs_in_carton.jpg',
      quantity: 'Size M',
      unit: 'pack',
      reference_price: 8.49,
      discounted_price: 5.99,
      currency: 'PLN',
      discount_percentage: 29,
      discount_type: 'Loyalty card discount',
      loyalty_card_required: true,
      loyalty_programme: 'Moja Biedronka',
      coupon_activation_required: false,
      minimum_purchase_quantity: 1,
      maximum_purchase_quantity: 4,
      offer_conditions: 'Sample offer: Valid with Moja Biedronka card or app.',
      valid_from: '2026-12-07',
      valid_until: '2026-12-13',
      source_url: CATALOGUE_LINKS.Biedronka,
      last_updated: new Date().toISOString(),
      is_active: true,
      is_demo: true
    },
    {
      id: 'demo-kaufland-milk',
      supermarket_name: 'Kaufland',
      supermarket_logo_url: 'https://logo.clearbit.com/kaufland.pl',
      product_name: 'Milk 2%',
      product_category: 'Dairy and eggs',
      product_image_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Glass_of_Milk_%2833657535532%29.jpg/320px-Glass_of_Milk_%2833657535532%29.jpg',
      quantity: '1 L',
      unit: 'L',
      reference_price: 4.19,
      discounted_price: 2.99,
      currency: 'PLN',
      discount_percentage: 29,
      discount_type: 'Price reduction (29% off)',
      loyalty_card_required: false,
      loyalty_programme: null,
      coupon_activation_required: false,
      minimum_purchase_quantity: 1,
      maximum_purchase_quantity: null,
      offer_conditions: 'Sample offer: Available to all shoppers while stocks last.',
      valid_from: '2026-12-07',
      valid_until: '2026-12-16',
      source_url: CATALOGUE_LINKS.Kaufland,
      last_updated: new Date().toISOString(),
      is_active: true,
      is_demo: true
    },
    {
      id: 'demo-lidl-tomatoes',
      supermarket_name: 'Lidl',
      supermarket_logo_url: 'https://logo.clearbit.com/lidl.pl',
      product_name: 'Tomatoes',
      product_category: 'Fruits and vegetables',
      product_image_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/Tomato_je.jpg/320px-Tomato_je.jpg',
      quantity: '1 kg',
      unit: 'kg',
      reference_price: 9.99,
      discounted_price: 6.89,
      currency: 'PLN',
      discount_percentage: 31,
      discount_type: 'Price reduction (31% off)',
      loyalty_card_required: false,
      loyalty_programme: null,
      coupon_activation_required: false,
      minimum_purchase_quantity: 1,
      maximum_purchase_quantity: null,
      offer_conditions: 'Sample offer: Available to everyone.',
      valid_from: '2026-12-07',
      valid_until: '2026-12-13',
      source_url: CATALOGUE_LINKS.Lidl,
      last_updated: new Date().toISOString(),
      is_active: true,
      is_demo: true
    }
  ];

  const SHOPPING_LIST_KEY = 'navi_wroclawska_shopping_list_v1';
  const SAVED_OFFERS_KEY = 'navi_wroclawska_saved_offers_v1';

  let state = {
    activeTab: 'supermarkets',
    offers: [],
    usingDemo: false,
    loading: false,
    error: '',
    supermarket: 'All',
    category: 'All categories',
    search: '',
    sort: 'discount_desc',
    noLoyaltyOnly: false,
    savedOnly: false,
    savedOfferIds: new Set(),
    shoppingList: [],
    selectedOffer: null
  };

  function getWarsawTodayISO() {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Warsaw',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
      return parts;
    } catch (_) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function calcDiscountPct(offer) {
    if (typeof offer.discount_percentage === 'number' && offer.discount_percentage > 0) {
      return Math.round(offer.discount_percentage);
    }
    if (offer.reference_price && offer.reference_price > offer.discounted_price) {
      return Math.round(((offer.reference_price - offer.discounted_price) / offer.reference_price) * 100);
    }
    return 0;
  }

  function calcSavings(offer) {
    if (offer.reference_price && offer.reference_price > offer.discounted_price) {
      return Number((offer.reference_price - offer.discounted_price).toFixed(2));
    }
    return 0;
  }

  function formatDateShort(iso) {
    if (!iso) return '';
    try {
      const d = new Date(`${iso}T00:00:00`);
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    } catch (_) {
      return iso;
    }
  }

  function loadLocalStorageState() {
    try {
      const rawList = localStorage.getItem(SHOPPING_LIST_KEY);
      if (rawList) state.shoppingList = JSON.parse(rawList) || [];
    } catch (_) {}
    try {
      const rawSaved = localStorage.getItem(SAVED_OFFERS_KEY);
      if (rawSaved) state.savedOfferIds = new Set(JSON.parse(rawSaved) || []);
    } catch (_) {}
  }

  function saveShoppingList() {
    try {
      localStorage.setItem(SHOPPING_LIST_KEY, JSON.stringify(state.shoppingList));
    } catch (_) {}
    updateListBadge();
  }

  function saveSavedOffersLocal() {
    try {
      localStorage.setItem(SAVED_OFFERS_KEY, JSON.stringify([...state.savedOfferIds]));
    } catch (_) {}
  }

  function getSupabaseClient() {
    if (global.supabase && typeof global.supabase.createClient === 'function' && global.NAVI_AUTH_IS_CONFIGURED?.()) {
      return global.supabase.createClient(global.NAVI_SUPABASE_URL, global.NAVI_SUPABASE_ANON_KEY);
    }
    return null;
  }

  async function fetchOffers() {
    state.loading = true;
    state.error = '';
    renderOffersGrid();

    const today = getWarsawTodayISO();
    const client = getSupabaseClient();

    if (client) {
      try {
        const { data, error } = await client
          .from('supermarket_offers')
          .select('*')
          .eq('is_active', true)
          .gte('valid_until', today)
          .order('last_updated', { ascending: false });

        if (!error && Array.isArray(data)) {
          state.offers = deduplicateOffers(data);
          state.usingDemo = state.offers.some((o) => o.is_demo === true);
          state.loading = false;
          renderOffersGrid();
          return;
        }
      } catch (err) {
        console.warn('[WeeklyOffers] Supabase fetch failed:', err);
        state.error = 'Could not load promotions from Supabase.';
      }
    }

    state.offers = [];
    state.usingDemo = false;
    state.loading = false;
    renderOffersGrid();
  }

  function deduplicateOffers(list) {
    const seen = new Set();
    return list.filter((item) => {
      const key = `${item.supermarket_name}|${item.product_name}|${item.quantity}|${item.discounted_price}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function getFilteredOffers() {
    let list = [...state.offers];

    if (state.supermarket !== 'All') {
      list = list.filter((o) => o.supermarket_name === state.supermarket);
    }
    if (state.category !== 'All categories') {
      list = list.filter((o) => o.product_category === state.category);
    }
    if (state.noLoyaltyOnly) {
      list = list.filter((o) => !o.loyalty_card_required);
    }
    if (state.savedOnly) {
      list = list.filter((o) => state.savedOfferIds.has(o.id));
    }
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.product_name.toLowerCase().includes(q) ||
          o.supermarket_name.toLowerCase().includes(q) ||
          o.product_category.toLowerCase().includes(q)
      );
    }

    if (state.sort === 'price_asc') {
      list.sort((a, b) => a.discounted_price - b.discounted_price);
    } else if (state.sort === 'discount_desc') {
      list.sort((a, b) => calcDiscountPct(b) - calcDiscountPct(a));
    } else if (state.sort === 'expiring_soon') {
      list.sort((a, b) => String(a.valid_until).localeCompare(String(b.valid_until)));
    } else if (state.sort === 'recent') {
      list.sort((a, b) => String(b.last_updated).localeCompare(String(a.last_updated)));
    }

    return list;
  }

  function toggleFavouriteOffer(offerId) {
    if (state.savedOfferIds.has(offerId)) {
      state.savedOfferIds.delete(offerId);
    } else {
      state.savedOfferIds.add(offerId);
    }
    saveSavedOffersLocal();
    renderOffersGrid();
  }

  function addToShoppingList(offer) {
    const existing = state.shoppingList.find((item) => item.id === offer.id);
    if (existing) {
      existing.qty += 1;
    } else {
      state.shoppingList.push({
        id: offer.id,
        product_name: offer.product_name,
        supermarket_name: offer.supermarket_name,
        quantity: offer.quantity,
        discounted_price: Number(offer.discounted_price),
        reference_price: offer.reference_price ? Number(offer.reference_price) : null,
        qty: offer.minimum_purchase_quantity || 1
      });
    }
    saveShoppingList();
  }

  function updateListBadge() {
    const badge = document.getElementById('wo-list-count');
    if (badge) {
      const totalItems = state.shoppingList.reduce((acc, i) => acc + i.qty, 0);
      badge.textContent = totalItems > 0 ? `(${totalItems})` : '';
    }
  }

  function renderOffersGrid() {
    const grid = document.getElementById('wo-offers-grid');
    const statusEl = document.getElementById('wo-status-text');
    const demoBadge = document.getElementById('wo-demo-indicator');
    if (!grid) return;

    if (demoBadge) demoBadge.hidden = !state.usingDemo;

    if (state.loading) {
      grid.innerHTML = '<div class="col-span-full py-10 text-center text-slate-500 font-semibold">Loading weekly grocery deals…</div>';
      return;
    }

    const filtered = getFilteredOffers();
    if (statusEl) {
      statusEl.textContent = `Showing ${filtered.length} offer${filtered.length === 1 ? '' : 's'}`;
    }

    if (!filtered.length) {
      grid.innerHTML = '<div class="col-span-full py-10 text-center text-slate-500 font-semibold">No active promotions match your filters.</div>';
      return;
    }

    grid.replaceChildren(...filtered.map(buildOfferCard));
  }

  function buildOfferCard(offer) {
    const pct = calcDiscountPct(offer);
    const isFav = state.savedOfferIds.has(offer.id);

    const card = document.createElement('article');
    card.className = 'wo-offer-card';
    card.addEventListener('click', () => openOfferDetails(offer));

    const top = document.createElement('div');
    top.className = 'wo-offer-card-top';

    const store = document.createElement('div');
    store.className = 'wo-store-badge';
    if (offer.supermarket_logo_url) {
      const logo = document.createElement('img');
      logo.className = 'wo-store-logo';
      logo.src = offer.supermarket_logo_url;
      logo.alt = offer.supermarket_name;
      logo.onerror = () => { logo.style.display = 'none'; };
      store.appendChild(logo);
    }
    const storeName = document.createElement('span');
    storeName.textContent = offer.supermarket_name;
    store.appendChild(storeName);
    top.appendChild(store);

    const right = document.createElement('div');
    right.className = 'wo-offer-badges-right';
    if (pct > 0) {
      const badge = document.createElement('span');
      badge.className = 'wo-discount-badge';
      badge.textContent = `-${pct}%`;
      right.appendChild(badge);
    }
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = 'wo-fav-btn';
    favBtn.setAttribute('aria-pressed', isFav ? 'true' : 'false');
    favBtn.setAttribute('aria-label', isFav ? 'Remove from saved offers' : 'Save offer');
    favBtn.innerHTML = '<span class="material-symbols-outlined text-[18px]">favorite</span>';
    favBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavouriteOffer(offer.id);
    });
    right.appendChild(favBtn);
    top.appendChild(right);
    card.appendChild(top);

    const main = document.createElement('div');
    main.className = 'wo-offer-main';
    const img = document.createElement('img');
    img.className = 'wo-product-img';
    img.src = offer.product_image_url || 'assets/cuisines/vegetarian.jpg';
    img.alt = offer.product_name;
    img.loading = 'lazy';
    img.onerror = () => { img.src = 'assets/cuisines/vegetarian.jpg'; };
    main.appendChild(img);

    const info = document.createElement('div');
    info.className = 'wo-product-info';
    const title = document.createElement('h3');
    title.className = 'wo-product-name';
    title.textContent = offer.product_name;
    info.appendChild(title);

    const qty = document.createElement('div');
    qty.className = 'wo-product-qty';
    qty.textContent = offer.quantity;
    info.appendChild(qty);

    const priceRow = document.createElement('div');
    priceRow.className = 'wo-price-row';
    if (offer.reference_price && offer.reference_price > offer.discounted_price) {
      const ref = document.createElement('span');
      ref.className = 'wo-ref-price';
      ref.textContent = `${Number(offer.reference_price).toFixed(2)} ${offer.currency || 'PLN'}`;
      priceRow.appendChild(ref);
    }
    const disc = document.createElement('span');
    disc.className = 'wo-disc-price';
    disc.textContent = `${Number(offer.discounted_price).toFixed(2)} ${offer.currency || 'PLN'}`;
    priceRow.appendChild(disc);
    info.appendChild(priceRow);

    main.appendChild(info);
    card.appendChild(main);

    const meta = document.createElement('div');
    meta.className = 'wo-offer-meta-row';

    const loyaltyItem = document.createElement('span');
    loyaltyItem.className = 'wo-meta-item';
    loyaltyItem.innerHTML = `<span class="material-symbols-outlined">smartphone</span><span>${
      offer.loyalty_card_required && offer.loyalty_programme
        ? `With ${offer.loyalty_programme}`
        : 'For everyone'
    }</span>`;
    meta.appendChild(loyaltyItem);

    const validItem = document.createElement('span');
    validItem.className = 'wo-meta-item';
    validItem.innerHTML = `<span class="material-symbols-outlined">calendar_today</span><span>Until ${formatDateShort(offer.valid_until)}</span>`;
    meta.appendChild(validItem);

    card.appendChild(meta);
    return card;
  }

  function openOfferDetails(offer) {
    state.selectedOffer = offer;
    const backdrop = document.getElementById('wo-drawer-backdrop');
    const drawer = document.getElementById('wo-offer-drawer');
    const body = document.getElementById('wo-drawer-body');
    if (!backdrop || !drawer || !body) return;

    const pct = calcDiscountPct(offer);
    const saved = calcSavings(offer);
    const catalogueUrl = offer.source_url || CATALOGUE_LINKS[offer.supermarket_name] || '#';
    const loyaltyUrl = offer.loyalty_programme ? LOYALTY_LINKS[offer.loyalty_programme] : '';
    const related = state.offers
      .filter((o) => o.supermarket_name === offer.supermarket_name && o.id !== offer.id)
      .slice(0, 3);

    body.innerHTML = `
      <div class="wo-detail-img-wrap">
        <img class="wo-detail-img" src="${offer.product_image_url || 'assets/cuisines/vegetarian.jpg'}" alt="${offer.product_name}" />
        ${pct > 0 ? `<span class="wo-discount-badge">-${pct}%</span>` : ''}
      </div>
      <div class="wo-detail-price-box">
        <div>
          <div class="wo-store-badge mb-1">
            ${offer.supermarket_logo_url ? `<img class="wo-store-logo" src="${offer.supermarket_logo_url}" alt="${offer.supermarket_name}" />` : ''}
            <span>${offer.supermarket_name}</span>
          </div>
          <h3 class="text-xl font-extrabold text-slate-900 m-0">${offer.product_name}</h3>
          <p class="text-sm text-slate-500 m-0">${offer.quantity}</p>
        </div>
        <div class="text-right">
          ${offer.reference_price ? `<div class="wo-ref-price">${Number(offer.reference_price).toFixed(2)} ${offer.currency || 'PLN'}</div>` : ''}
          <div class="text-2xl font-extrabold text-[#B50032]">${Number(offer.discounted_price).toFixed(2)} ${offer.currency || 'PLN'}</div>
          ${saved > 0 ? `<span class="wo-save-pill">You save ${saved.toFixed(2)} ${offer.currency || 'PLN'}</span>` : ''}
        </div>
      </div>
      <div class="wo-detail-rows">
        <div class="wo-detail-row">
          <span class="material-symbols-outlined">percent</span>
          <span class="wo-detail-row-label">Discount type</span>
          <span class="wo-detail-row-val">${offer.discount_type || 'Price reduction'}</span>
        </div>
        <div class="wo-detail-row">
          <span class="material-symbols-outlined">credit_card</span>
          <span class="wo-detail-row-label">Loyalty</span>
          <span class="wo-detail-row-val">
            ${offer.loyalty_card_required && offer.loyalty_programme
              ? `With ${offer.loyalty_programme} ${loyaltyUrl ? `<a href="${loyaltyUrl}" target="_blank" rel="noopener noreferrer" class="text-[#B50032] underline ml-1">Info</a>` : ''}`
              : 'Available to everyone'}
          </span>
        </div>
        <div class="wo-detail-row">
          <span class="material-symbols-outlined">calendar_month</span>
          <span class="wo-detail-row-label">Offer valid</span>
          <span class="wo-detail-row-val">${formatDateShort(offer.valid_from)} – ${formatDateShort(offer.valid_until)}</span>
        </div>
        <div class="wo-detail-row">
          <span class="material-symbols-outlined">info</span>
          <span class="wo-detail-row-label">Conditions</span>
          <span class="wo-detail-row-val">${offer.offer_conditions || 'Standard store terms apply.'}</span>
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <a href="${catalogueUrl}" target="_blank" rel="noopener noreferrer" class="wo-btn-primary">
          View ${offer.supermarket_name} Catalogue
          <span class="material-symbols-outlined text-[18px]">open_in_new</span>
        </a>
        <button type="button" id="wo-detail-add-list" class="wo-btn-secondary">
          <span class="material-symbols-outlined text-[18px]">add_shopping_cart</span>
          Add to Shopping List
        </button>
        <button type="button" id="wo-detail-find-store" class="wo-btn-secondary">
          <span class="material-symbols-outlined text-[18px]">location_on</span>
          Find Nearest ${offer.supermarket_name}
        </button>
      </div>
      ${related.length ? `
        <div class="wo-related-box">
          <div class="wo-related-header">
            <h4 class="text-sm font-extrabold text-slate-900 m-0">Other offers from ${offer.supermarket_name}</h4>
            <button type="button" id="wo-related-see-all" class="text-xs font-bold text-[#B50032] bg-transparent border-0 cursor-pointer">See all →</button>
          </div>
          <div class="wo-related-grid" id="wo-related-grid"></div>
        </div>
      ` : ''}
    `;

    document.getElementById('wo-detail-add-list')?.addEventListener('click', () => {
      addToShoppingList(offer);
    });

    document.getElementById('wo-detail-find-store')?.addEventListener('click', () => {
      closeOfferDetails();
      switchTab('supermarkets');
      const searchInput = document.getElementById('shopping-search-input');
      const searchSubmit = document.getElementById('shopping-search-submit');
      if (searchInput && searchSubmit) {
        searchInput.value = offer.supermarket_name;
        searchSubmit.click();
      }
    });

    document.getElementById('wo-related-see-all')?.addEventListener('click', () => {
      state.supermarket = offer.supermarket_name;
      closeOfferDetails();
      renderChainFilters();
      renderOffersGrid();
    });

    const relGrid = document.getElementById('wo-related-grid');
    if (relGrid) {
      related.forEach((rel) => {
        const rc = document.createElement('div');
        rc.className = 'wo-related-card';
        rc.innerHTML = `
          <img src="${rel.product_image_url || 'assets/cuisines/vegetarian.jpg'}" alt="${rel.product_name}" />
          <div class="text-xs font-bold text-slate-900 truncate">${rel.product_name}</div>
          <div class="text-[11px] text-slate-500">${rel.quantity}</div>
          <div class="wo-discount-badge mt-1">-${calcDiscountPct(rel)}%</div>
        `;
        rc.addEventListener('click', () => openOfferDetails(rel));
        relGrid.appendChild(rc);
      });
    }

    backdrop.hidden = false;
    drawer.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeOfferDetails() {
    const backdrop = document.getElementById('wo-drawer-backdrop');
    const drawer = document.getElementById('wo-offer-drawer');
    if (backdrop) backdrop.hidden = true;
    if (drawer) drawer.hidden = true;
    document.body.style.overflow = '';
  }

  function openShoppingListDrawer() {
    const backdrop = document.getElementById('wo-drawer-backdrop');
    const drawer = document.getElementById('wo-list-drawer');
    const body = document.getElementById('wo-list-body');
    if (!backdrop || !drawer || !body) return;

    renderShoppingListBody(body);
    backdrop.hidden = false;
    drawer.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeShoppingListDrawer() {
    const backdrop = document.getElementById('wo-drawer-backdrop');
    const drawer = document.getElementById('wo-list-drawer');
    if (backdrop) backdrop.hidden = true;
    if (drawer) drawer.hidden = true;
    document.body.style.overflow = '';
  }

  function renderShoppingListBody(body) {
    if (!state.shoppingList.length) {
      body.innerHTML = '<p class="text-sm text-slate-500 text-center py-8">Your shopping list is empty. Add discounted products from Weekly Offers.</p>';
      return;
    }

    const grouped = {};
    let totalCost = 0;
    let totalSavings = 0;

    state.shoppingList.forEach((item) => {
      if (!grouped[item.supermarket_name]) grouped[item.supermarket_name] = [];
      grouped[item.supermarket_name].push(item);
      totalCost += item.discounted_price * item.qty;
      if (item.reference_price && item.reference_price > item.discounted_price) {
        totalSavings += (item.reference_price - item.discounted_price) * item.qty;
      }
    });

    body.innerHTML = '';
    Object.entries(grouped).forEach(([store, items]) => {
      const groupEl = document.createElement('div');
      groupEl.className = 'mb-4';
      groupEl.innerHTML = `<h4 class="text-sm font-extrabold text-[#B50032] mb-2">${store}</h4>`;
      items.forEach((item) => {
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-2 py-2 border-b border-slate-100';
        row.innerHTML = `
          <div class="min-w-0 flex-1">
            <div class="text-sm font-bold text-slate-900 truncate">${item.product_name}</div>
            <div class="text-xs text-slate-500">${item.quantity} · ${item.discounted_price.toFixed(2)} PLN</div>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" class="wo-qty-dec px-2 py-0.5 border rounded font-bold">-</button>
            <span class="text-sm font-bold">${item.qty}</span>
            <button type="button" class="wo-qty-inc px-2 py-0.5 border rounded font-bold">+</button>
            <button type="button" class="wo-qty-rem text-xs text-slate-400 hover:text-red-600 ml-1">✕</button>
          </div>
        `;
        row.querySelector('.wo-qty-dec').addEventListener('click', () => {
          item.qty = Math.max(1, item.qty - 1);
          saveShoppingList();
          renderShoppingListBody(body);
        });
        row.querySelector('.wo-qty-inc').addEventListener('click', () => {
          item.qty += 1;
          saveShoppingList();
          renderShoppingListBody(body);
        });
        row.querySelector('.wo-qty-rem').addEventListener('click', () => {
          state.shoppingList = state.shoppingList.filter((i) => i.id !== item.id);
          saveShoppingList();
          renderShoppingListBody(body);
        });
        groupEl.appendChild(row);
      });
      body.appendChild(groupEl);
    });

    const summary = document.createElement('div');
    summary.className = 'mt-4 p-3 rounded-xl bg-[#FDF2F4] border border-[#FADCE3]';
    summary.innerHTML = `
      <div class="flex justify-between text-sm font-bold text-slate-900">
        <span>Estimated Total</span>
        <span>${totalCost.toFixed(2)} PLN</span>
      </div>
      ${totalSavings > 0 ? `
        <div class="flex justify-between text-xs font-bold text-[#B50032] mt-1">
          <span>Estimated Savings</span>
          <span>-${totalSavings.toFixed(2)} PLN</span>
        </div>
      ` : ''}
    `;
    body.appendChild(summary);
  }

  function renderChainFilters() {
    const wrap = document.getElementById('wo-supermarket-filters');
    if (!wrap) return;
    wrap.innerHTML = '';
    SUPERMARKETS.forEach((chain) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wo-chain-pill';
      btn.textContent = chain;
      btn.setAttribute('aria-pressed', state.supermarket === chain ? 'true' : 'false');
      btn.addEventListener('click', () => {
        state.supermarket = chain;
        renderChainFilters();
        renderOffersGrid();
      });
      wrap.appendChild(btn);
    });
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    const superTab = document.getElementById('wo-tab-supermarkets');
    const offersTab = document.getElementById('wo-tab-offers');
    const superWrap = document.getElementById('shopping-supermarkets-view');
    const offersWrap = document.getElementById('weekly-offers-view');

    if (superTab) superTab.setAttribute('aria-selected', tabName === 'supermarkets' ? 'true' : 'false');
    if (offersTab) offersTab.setAttribute('aria-selected', tabName === 'offers' ? 'true' : 'false');
    if (superWrap) superWrap.hidden = tabName !== 'supermarkets';
    if (offersWrap) offersWrap.hidden = tabName !== 'offers';

    if (tabName === 'offers' && !state.offers.length && !state.loading) {
      void fetchOffers();
    }
  }

  function bindEvents() {
    document.getElementById('wo-tab-supermarkets')?.addEventListener('click', () => switchTab('supermarkets'));
    document.getElementById('wo-tab-offers')?.addEventListener('click', () => switchTab('offers'));

    document.getElementById('wo-search-input')?.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderOffersGrid();
    });

    const catSelect = document.getElementById('wo-category-select');
    if (catSelect) {
      catSelect.innerHTML = PRODUCT_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('');
      catSelect.addEventListener('change', (e) => {
        state.category = e.target.value;
        renderOffersGrid();
      });
    }

    document.getElementById('wo-sort-select')?.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderOffersGrid();
    });

    const noLoyaltyBtn = document.getElementById('wo-no-loyalty-btn');
    noLoyaltyBtn?.addEventListener('click', () => {
      state.noLoyaltyOnly = !state.noLoyaltyOnly;
      noLoyaltyBtn.setAttribute('aria-pressed', state.noLoyaltyOnly ? 'true' : 'false');
      renderOffersGrid();
    });

    const savedBtn = document.getElementById('wo-saved-offers-btn');
    savedBtn?.addEventListener('click', () => {
      state.savedOnly = !state.savedOnly;
      savedBtn.setAttribute('aria-pressed', state.savedOnly ? 'true' : 'false');
      renderOffersGrid();
    });

    document.getElementById('wo-open-list-btn')?.addEventListener('click', openShoppingListDrawer);
    document.getElementById('wo-drawer-close')?.addEventListener('click', closeOfferDetails);
    document.getElementById('wo-list-close')?.addEventListener('click', closeShoppingListDrawer);
    document.getElementById('wo-drawer-backdrop')?.addEventListener('click', () => {
      closeOfferDetails();
      closeShoppingListDrawer();
    });
  }

  function init() {
    loadLocalStorageState();
    renderChainFilters();
    bindEvents();
    updateListBadge();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
