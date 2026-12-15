(function initializeShoppingScreen(global) {
  "use strict";

  const CAMPUS_COORDS = Object.freeze({ lat: 51.1073664, lng: 17.061958 });
  const WROCLAW_CENTER = Object.freeze({ lat: 51.1078852, lng: 17.0385376 });
  const FAVOURITES_STORAGE_KEY = "navi_wroclawska_shopping_favourites_v1";
  const HERO_INTERVAL_MS = 60000;

  const AREA_RADII = Object.freeze({
    campus: 2500,
    central: 6000,
    city: 12000,
  });

  const LIST_FIELDS = [
    "id",
    "displayName",
    "formattedAddress",
    "location",
    "photos",
    "rating",
    "userRatingCount",
    "primaryTypeDisplayName",
    "types",
    "businessStatus",
    "currentOpeningHours",
    "regularOpeningHours",
    "priceLevel",
  ];

  const DETAIL_FIELDS = [
    ...LIST_FIELDS,
    "editorialSummary",
    "nationalPhoneNumber",
    "internationalPhoneNumber",
    "websiteURI",
    "googleMapsURI",
    "accessibilityOptions",
  ];

  const CATEGORY_DEFINITIONS = [
    {
      id: "all",
      label: "All Stores",
      mode: "nearby",
      includedTypes: [
        "supermarket",
        "grocery_store",
        "discount_store",
        "shopping_mall",
        "convenience_store",
        "department_store",
        "market",
      ],
    },
    {
      id: "supermarkets",
      label: "Supermarkets",
      mode: "nearby",
      includedTypes: ["supermarket", "grocery_store"],
    },
    {
      id: "discount",
      label: "Discount Stores",
      mode: "text",
      textQuery:
        "discount supermarkets Biedronka Lidl ALDI Netto Dino in Wrocław, Poland",
    },
    {
      id: "malls",
      label: "Shopping Malls",
      mode: "nearby",
      includedTypes: ["shopping_mall", "department_store"],
    },
    {
      id: "convenience",
      label: "Convenience Stores",
      mode: "nearby",
      includedTypes: ["convenience_store"],
    },
    {
      id: "international",
      label: "International Food Stores",
      mode: "text",
      textQuery:
        "international Asian Indian African Turkish Middle Eastern grocery store in Wrocław, Poland",
    },
    {
      id: "markets",
      label: "Fresh Food Markets",
      mode: "text",
      textQuery:
        "fresh food market farmers market Hala Targowa in Wrocław, Poland",
    },
    {
      id: "open-now",
      label: "Open Now",
      mode: "open-now",
    },
  ];

  const INTERNATIONAL_SUBFILTERS = [
    {
      id: "all-intl",
      label: "All International",
      query:
        "international specialty grocery store Asian Indian African Middle Eastern in Wrocław, Poland",
    },
    {
      id: "african",
      label: "African Groceries",
      query: "African grocery store food market in Wrocław, Poland",
    },
    {
      id: "asian",
      label: "Asian Supermarkets",
      query: "Asian supermarket grocery store in Wrocław, Poland",
    },
    {
      id: "indian",
      label: "Indian Groceries",
      query: "Indian grocery store spices food in Wrocław, Poland",
    },
    {
      id: "turkish-me",
      label: "Turkish & Middle Eastern",
      query: "Turkish Middle Eastern halal grocery store in Wrocław, Poland",
    },
  ];

  const OFFICIAL_RETAILER_OFFERS = [
    {
      name: "Biedronka",
      note: "Weekly promotional leaflets and student-friendly everyday staples.",
      url: "https://www.biedronka.pl/pl/gazetki",
    },
    {
      name: "Lidl Polska",
      note: "Official Lidl weekly offers, bakery deals, and Lidl Plus coupons.",
      url: "https://www.lidl.pl/c/gazetki-promocyjne/s10008568",
    },
    {
      name: "Kaufland",
      note: "Large hypermarket weekly flyers and bulk household offers.",
      url: "https://www.kaufland.pl/gazeta-reklamowa.html",
    },
    {
      name: "Carrefour",
      note: "Supermarket & Express promotions across Wrocław.",
      url: "https://www.carrefour.pl/gazetka-promocyjna",
    },
    {
      name: "ALDI Polska",
      note: "Official ALDI weekly specials and fresh produce promotions.",
      url: "https://www.aldi.pl/gazetki.html",
    },
    {
      name: "Netto",
      note: "Weekly discount leaflets and seasonal grocery offers.",
      url: "https://www.netto.pl/gazetka-promocyjna/",
    },
  ];

  const state = {
    placesLibrary: null,
    activeCategoryId: "all",
    activeIntlId: "all-intl",
    areaKey: "campus",
    sortBy: "campus",
    travelMode: "walking",
    openNowOnly: false,
    sundayOnly: false,
    userLocation: null,
    activeQuery: "",
    supermarketPlaces: [],
    mallPlaces: [],
    internationalPlaces: [],
    searchPlaces: [],
    categoryCounts: {},
    heroSlides: [],
    heroIndex: 0,
    heroTimer: null,
    heroPaused: false,
    heroHovered: false,
    heroFocused: false,
    selectedPlace: null,
    requestTokens: {
      supermarkets: 0,
      malls: 0,
      international: 0,
      search: 0,
      hero: 0,
      details: 0,
    },
    placeDetailsCache: new Map(),
    favourites: loadFavourites(),
  };

  let autocompleteControl = null;
  let searchDebounceTimer = null;
  const reducedMotionQuery = global.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );

  // --- Utility helpers ---

  function makeElement(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function sanitizeErrorMessage(error) {
    const apiKey = String(global.GOOGLE_MAPS_API_KEY || "").trim();
    let msg =
      error instanceof Error ? error.message : String(error || "Unknown error");
    if (apiKey) {
      msg = msg.split(apiKey).join("[redacted]");
      msg = msg.split(encodeURIComponent(apiKey)).join("[redacted]");
    }
    return msg;
  }

  function logPlacesError(context, error) {
    console.error(`[Shopping] ${context} failed:`, sanitizeErrorMessage(error));
  }

  function extractLatLng(location) {
    if (!location) return null;
    const lat =
      typeof location.lat === "function"
        ? location.lat()
        : Number(location.lat);
    const lng =
      typeof location.lng === "function"
        ? location.lng()
        : Number(location.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  }

  function haversineDistanceKm(a, b) {
    if (!a || !b) return Infinity;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const earthKm = 6371;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const lat1 = toRad(a.lat);
    const lat2 = toRad(b.lat);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return 2 * earthKm * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function formatDistanceLabel(place) {
    const coords = extractLatLng(place.location);
    if (!coords) return "";
    const { coords: ref, label: refLabel } = getReferencePoint();
    const km = haversineDistanceKm(ref, coords);
    if (!Number.isFinite(km)) return "";
    if (km < 1) return `${Math.round(km * 1000)} m ${refLabel}`;
    return `${km.toFixed(1)} km ${refLabel}`;
  }

  function safeHttpUrl(url) {
    if (!url) return "";
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" || parsed.protocol === "http:"
        ? parsed.toString()
        : "";
    } catch {
      return "";
    }
  }

  function getDirectionsUrl(place, overrideMode) {
    if (!place) return "";
    const id = place.id || place.placeId || "";
    const address = place.formattedAddress || place.address || "";
    const name = place.displayName || place.name || "";
    const destination = address || name;
    if (!destination) return "";
    const params = new URLSearchParams({
      api: "1",
      destination,
      travelmode: overrideMode || state.travelMode || "walking",
    });
    if (id) params.set("destination_place_id", id);
    return `https://www.google.com/maps/dir/?${params.toString()}`;
  }

  function getWarsawWeekdayName() {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Warsaw",
      weekday: "long",
    }).format(new Date());
  }

  function getOpenNowState(place) {
    if (
      place.currentOpeningHours &&
      typeof place.currentOpeningHours.openNow === "boolean"
    ) {
      return place.currentOpeningHours.openNow;
    }
    return null;
  }

  function hasVerifiedSundayHours(place) {
    const periods =
      (place.regularOpeningHours && place.regularOpeningHours.periods) ||
      (place.currentOpeningHours && place.currentOpeningHours.periods);
    if (Array.isArray(periods) && periods.length) {
      return periods.some(
        (period) => period && period.open && period.open.day === 0,
      );
    }
    const descriptions =
      (place.regularOpeningHours &&
        place.regularOpeningHours.weekdayDescriptions) ||
      (place.currentOpeningHours &&
        place.currentOpeningHours.weekdayDescriptions) ||
      [];
    const sundayLine = descriptions.find((line) => /^sunday/i.test(line));
    if (!sundayLine) return false;
    return !/closed/i.test(sundayLine);
  }

  function formatCategoryLabel(place) {
    if (place.primaryTypeDisplayName) return place.primaryTypeDisplayName;
    const types = Array.isArray(place.types) ? place.types : [];
    const map = {
      supermarket: "Supermarket",
      grocery_store: "Grocery Store",
      shopping_mall: "Shopping Mall",
      discount_store: "Discount Store",
      convenience_store: "Convenience Store",
      department_store: "Department Store",
      asian_grocery_store: "Asian Supermarket",
      market: "Market",
    };
    const found = types.find((t) => map[t]);
    return found ? map[found] : "Shopping";
  }

  // --- Price tier & travel time (estimates) ---

  const TRAVEL_MODES = Object.freeze({
    walking: { label: "walk", kmh: 5, extraMin: 0 },
    transit: { label: "transit", kmh: 18, extraMin: 5 },
    driving: { label: "drive", kmh: 25, extraMin: 2 },
  });
  const ROUTE_DETOUR_FACTOR = 1.3; // straight-line distance -> street distance

  const PRICE_TIER_LABELS = Object.freeze({
    low: "Low price",
    medium: "Medium price",
    high: "High price",
  });
  const GOOGLE_PRICE_TIERS = Object.freeze({
    PRICE_LEVEL_FREE: "low",
    PRICE_LEVEL_INEXPENSIVE: "low",
    PRICE_LEVEL_MODERATE: "medium",
    PRICE_LEVEL_EXPENSIVE: "high",
    PRICE_LEVEL_VERY_EXPENSIVE: "high",
  });
  const CHAIN_PRICE_TIERS = [
    {
      tier: "low",
      names: ["biedronka", "lidl", "aldi", "netto", "dino", "stokrotka"],
    },
    {
      tier: "medium",
      names: ["kaufland", "carrefour", "auchan", "intermarch", "polomarket"],
    },
    {
      tier: "high",
      names: [
        "żabka",
        "zabka",
        "piotr i paweł",
        "piotr i pawel",
        "freshmarket",
      ],
    },
  ];

  // Distance/time reference: the user's location when "Nearest to Me" is active, otherwise campus.
  function getReferencePoint() {
    return state.sortBy === "me" && state.userLocation
      ? { coords: state.userLocation, label: "from you" }
      : { coords: CAMPUS_COORDS, label: "from campus" };
  }

  function getPriceTier(place) {
    const googleTier = GOOGLE_PRICE_TIERS[place.priceLevel];
    if (googleTier) return { tier: googleTier, source: "Google Maps" };
    const name = String(place.displayName || "").toLowerCase();
    const chain = CHAIN_PRICE_TIERS.find(({ names }) =>
      names.some((n) => name.includes(n)),
    );
    if (chain) return { tier: chain.tier, source: "chain estimate" };
    if (
      Array.isArray(place.types) &&
      place.types.includes("convenience_store")
    ) {
      return { tier: "high", source: "store-type estimate" };
    }
    return null;
  }

  function describePriceTier(place) {
    const price = getPriceTier(place);
    return price
      ? `${PRICE_TIER_LABELS[price.tier]} (${price.source})`
      : "Price information unavailable";
  }

  function formatTravelTime(place, mode = state.travelMode) {
    const coords = extractLatLng(place.location);
    const cfg = TRAVEL_MODES[mode];
    if (!coords || !cfg) return "";
    const km =
      haversineDistanceKm(getReferencePoint().coords, coords) *
      ROUTE_DETOUR_FACTOR;
    if (!Number.isFinite(km)) return "";
    return `~${Math.max(1, Math.round((km / cfg.kmh) * 60 + cfg.extraMin))} min ${cfg.label}`;
  }

  function describeTravelTimes(place) {
    const times = Object.keys(TRAVEL_MODES)
      .map((mode) => formatTravelTime(place, mode))
      .filter(Boolean);
    return times.length
      ? `${times.join(" · ")} ${getReferencePoint().label}`
      : "Unavailable";
  }

  function renderPhotoAttributions(container, photo) {
    container.replaceChildren();
    const attributions =
      photo && Array.isArray(photo.authorAttributions)
        ? photo.authorAttributions
        : [];
    attributions.slice(0, 2).forEach((attr) => {
      if (!attr || !attr.displayName) return;
      const uri = safeHttpUrl(attr.uri);
      const node = uri
        ? document.createElement("a")
        : document.createElement("span");
      node.textContent = attr.displayName;
      if (uri) {
        node.href = uri;
        node.target = "_blank";
        node.rel = "noopener noreferrer";
      }
      container.appendChild(node);
    });
    container.appendChild(makeElement("span", "font-bold", "Google Maps"));
  }

  // --- Favourites (localStorage: Place ID + user preference metadata only) ---

  function loadFavourites() {
    try {
      const raw = global.localStorage.getItem(FAVOURITES_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((item) => item && item.placeId)
        : [];
    } catch {
      return [];
    }
  }

  function saveFavourites() {
    try {
      global.localStorage.setItem(
        FAVOURITES_STORAGE_KEY,
        JSON.stringify(state.favourites),
      );
    } catch {
      // Ignore storage quota or private mode failures cleanly.
    }
  }

  function isFavourite(placeId) {
    return state.favourites.some((item) => item.placeId === placeId);
  }

  function toggleFavourite(place) {
    const placeId = place && (place.id || place.placeId);
    if (!placeId) return;
    if (isFavourite(placeId)) {
      state.favourites = state.favourites.filter(
        (item) => item.placeId !== placeId,
      );
    } else {
      const coords = extractLatLng(place.location);
      state.favourites.unshift({
        placeId,
        name: place.displayName || place.name || "Saved shopping location",
        address: place.formattedAddress || place.address || "",
        lat: coords ? coords.lat : null,
        lng: coords ? coords.lng : null,
        savedAt: new Date().toISOString(),
      });
    }
    saveFavourites();
    renderFavouritesSection();
    syncFavouriteButtons(placeId);
  }

  function syncFavouriteButtons(placeId) {
    const saved = isFavourite(placeId);
    document
      .querySelectorAll(`[data-fav-place-id="${CSS.escape(placeId)}"]`)
      .forEach((btn) => {
        btn.setAttribute("aria-pressed", saved ? "true" : "false");
        const label = btn.querySelector("[data-fav-label]");
        const icon = btn.querySelector(".material-symbols-outlined");
        if (label) label.textContent = saved ? "Saved" : "Save";
        if (icon) icon.textContent = saved ? "bookmark" : "bookmark_border";
      });
    if (state.selectedPlace && state.selectedPlace.id === placeId) {
      updateDetailsFavouriteButton(placeId);
    }
  }

  function renderFavouritesSection() {
    const grid = document.getElementById("shopping-favourites-grid");
    const count = document.getElementById("shopping-favourites-count");
    if (!grid || !count) return;
    count.textContent = `${state.favourites.length} saved`;
    grid.replaceChildren();

    if (!state.favourites.length) {
      grid.appendChild(
        makeElement(
          "div",
          "shopping-empty-state",
          "No saved shopping locations yet. Click Save on any supermarket or shopping mall card to keep it handy here.",
        ),
      );
      return;
    }

    state.favourites.forEach((item) => {
      const card = makeElement("article", "shopping-fav-card");
      const header = makeElement("div");
      header.appendChild(makeElement("h3", "", item.name));
      if (item.address) header.appendChild(makeElement("p", "", item.address));
      card.appendChild(header);

      const actions = makeElement("div", "shopping-card-actions");
      const detailsBtn = makeElement(
        "button",
        "shopping-btn-outline",
        "View Details",
      );
      detailsBtn.type = "button";
      detailsBtn.addEventListener(
        "click",
        () =>
          void openStoreDetails({ id: item.placeId, displayName: item.name }),
      );
      actions.appendChild(detailsBtn);

      const dirLink = makeElement(
        "a",
        "shopping-btn-primary",
        "Get Directions",
      );
      dirLink.href = getDirectionsUrl(item);
      dirLink.target = "_blank";
      dirLink.rel = "noopener noreferrer";
      actions.appendChild(dirLink);

      const removeBtn = makeElement("button", "shopping-btn-outline", "Remove");
      removeBtn.type = "button";
      removeBtn.addEventListener("click", () =>
        toggleFavourite({ id: item.placeId }),
      );
      actions.appendChild(removeBtn);

      card.appendChild(actions);
      grid.appendChild(card);
    });
  }

  // --- Skeleton, Empty, and Error States ---

  function renderSkeletons(containerId, count) {
    const grid = document.getElementById(containerId);
    if (!grid) return;
    grid.replaceChildren();
    for (let i = 0; i < count; i += 1) {
      const card = makeElement("div", "discovery-card-skeleton");
      card.setAttribute("aria-hidden", "true");
      grid.appendChild(card);
    }
  }

  function classifyPlacesError(error) {
    const msg = sanitizeErrorMessage(error).toLowerCase();
    if (
      msg.includes("quota") ||
      msg.includes("over_query_limit") ||
      msg.includes("429")
    ) {
      return "Google Places quota limit reached. Please wait a moment and retry, or open the search directly in Google Maps.";
    }
    if (msg.includes("billing")) {
      return "Google Maps billing must be enabled on the project to load live shopping places.";
    }
    if (
      msg.includes("auth") ||
      msg.includes("api key") ||
      msg.includes("referer") ||
      msg.includes("403") ||
      msg.includes("401")
    ) {
      return "Google Places could not authenticate this request. Verify Maps JavaScript API, Places API (New), and key referrer restrictions.";
    }
    return "Unable to load live shopping locations from Google Maps right now. Check your connection and retry.";
  }

  function renderSectionError(containerId, error, onRetry, fallbackQuery) {
    const grid = document.getElementById(containerId);
    if (!grid) return;
    grid.replaceChildren();
    const panel = makeElement("div", "shopping-error-state");
    panel.setAttribute("role", "alert");
    panel.appendChild(makeElement("p", "", classifyPlacesError(error)));
    const actions = makeElement("div", "flex flex-wrap gap-2");
    const retryBtn = makeElement("button", "shopping-btn-primary", "Retry");
    retryBtn.type = "button";
    retryBtn.addEventListener("click", onRetry);
    actions.appendChild(retryBtn);

    const mapsLink = makeElement(
      "a",
      "shopping-btn-outline",
      "Search on Google Maps",
    );
    mapsLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallbackQuery || "supermarkets in Wrocław, Poland")}`;
    mapsLink.target = "_blank";
    mapsLink.rel = "noopener noreferrer";
    actions.appendChild(mapsLink);

    panel.appendChild(actions);
    grid.appendChild(panel);
  }

  // --- Filtering & Sorting ---

  let supermarketBudgetFilter = null;
  let mallsBudgetFilter = null;

  function resolveStoreBudgetInfo(place) {
    if (!global.NaviBudgetFilter)
      return {
        known: false,
        valuePln: Number.POSITIVE_INFINITY,
        kind: "unknown",
        label: "Price unavailable",
      };
    const dataApi = global.NaviStudentData;
    if (
      dataApi &&
      Array.isArray(dataApi.SUPERMARKET_BASKET_PRICES) &&
      place &&
      place.displayName
    ) {
      const lower = place.displayName.toLowerCase();
      const matched = dataApi.SUPERMARKET_BASKET_PRICES.find((r) =>
        lower.includes(r.retailer.toLowerCase()),
      );
      if (matched) {
        const defaultTotal = dataApi.BASKET_PRODUCTS.filter(
          (p) => p.defaultSelected,
        ).reduce((sum, p) => sum + Number(matched.prices[p.id] || 0), 0);
        return {
          known: true,
          valuePln: defaultTotal,
          kind: "reference",
          label: `Est. basket ~${defaultTotal.toFixed(0)} PLN (Reference)`,
        };
      }
    }
    return global.NaviBudgetFilter.resolvePlaceBudget(place, null);
  }

  function applyStudentFilters(places, activeBudget) {
    let list = Array.isArray(places) ? [...places] : [];

    if (state.openNowOnly || state.activeCategoryId === "open-now") {
      list = list.filter((place) => getOpenNowState(place) === true);
    }

    if (state.sundayOnly) {
      list = list.filter((place) => hasVerifiedSundayHours(place));
    }

    const bf = activeBudget || supermarketBudgetFilter;
    if (bf && global.NaviBudgetFilter) {
      const bState = bf.getState();
      const bConf = bf.getConfig();
      list = list.filter((place) =>
        global.NaviBudgetFilter.matchesBudget(
          resolveStoreBudgetInfo(place),
          bState,
          bConf,
        ),
      );
      if (bState.sortLowestFirst) {
        list.sort(
          (a, b) =>
            resolveStoreBudgetInfo(a).valuePln -
            resolveStoreBudgetInfo(b).valuePln,
        );
        return list;
      }
    }

    if (state.sortBy === "rating") {
      list.sort((a, b) => {
        const diff = (b.rating || 0) - (a.rating || 0);
        if (Math.abs(diff) > 0.05) return diff;
        return (b.userRatingCount || 0) - (a.userRatingCount || 0);
      });
    } else {
      const ref = getReferencePoint().coords;
      list.sort(
        (a, b) =>
          haversineDistanceKm(ref, extractLatLng(a.location)) -
          haversineDistanceKm(ref, extractLatLng(b.location)),
      );
    }

    return list;
  }

  // --- Card Rendering ---

  function createStoreCard(place) {
    const directionsUrl = getDirectionsUrl(place);
    const groceryBasketInfo = resolveStoreBudgetInfo(place);
    const transportInfo = {
      walkingDuration: formatTravelTime(place, "walking"),
      walkingDistance: formatDistanceLabel(place),
      transitDuration: formatTravelTime(place, "transit"),
    };

    if (window.NaviPlaceCard && typeof window.NaviPlaceCard.buildPlaceCard === "function") {
      return window.NaviPlaceCard.buildPlaceCard(place, {
        categoryFallback: "Store",
        fallbackIcon: "storefront",
        directionsUrl,
        isFavourite: isFavourite(place.id),
        onToggleFavourite: (p) => {
          toggleFavourite(p);
          return isFavourite(p.id);
        },
        onViewDetails: (p) => void openStoreDetails(p),
        appendAttribution: null,
        contextType: "shopping",
        lazyEnrich: true,
        groceryBasketInfo,
        transportInfo,
      });
    }

    const card = makeElement("article", "discovery-card");
    const photo = place.photos && place.photos.length ? place.photos[0] : null;
    const photoUrl =
      photo && typeof photo.getURI === "function"
        ? photo.getURI({ maxWidth: 800, maxHeight: 500 })
        : "";

    // 1. Photographic Top Section
    const media = makeElement("div", "discovery-card-media");
    const mediaLink = document.createElement(directionsUrl ? "a" : "div");
    mediaLink.className = "discovery-card-media-link";
    if (directionsUrl) {
      mediaLink.href = directionsUrl;
      mediaLink.target = "_blank";
      mediaLink.rel = "noopener noreferrer";
      mediaLink.setAttribute(
        "aria-label",
        `Open Google Maps directions to ${place.displayName || "this store"}`,
      );
    }

    if (photoUrl) {
      const img = document.createElement("img");
      img.className = "discovery-card-image";
      img.src = photoUrl;
      img.alt = `Photo of ${place.displayName || "shopping location"}`;
      img.loading = "lazy";
      mediaLink.appendChild(img);
    } else {
      const placeholder = makeElement("div", "discovery-card-fallback");
      placeholder.appendChild(
        makeElement(
          "span",
          "material-symbols-outlined text-[40px]",
          "storefront",
        ),
      );
      mediaLink.appendChild(placeholder);
    }
    media.appendChild(mediaLink);

    const topBar = makeElement("div", "discovery-card-top-bar");
    topBar.appendChild(
      makeElement(
        "span",
        "discovery-card-category",
        formatCategoryLabel(place),
      ),
    );

    const saved = isFavourite(place.id);
    const favBtn = makeElement("button", "discovery-card-favourite");
    favBtn.type = "button";
    favBtn.dataset.favPlaceId = place.id || "";
    favBtn.setAttribute("aria-pressed", saved ? "true" : "false");
    favBtn.setAttribute(
      "aria-label",
      saved ? "Remove from saved places" : "Save place",
    );
    favBtn.appendChild(
      makeElement(
        "span",
        "material-symbols-outlined text-[18px]",
        saved ? "bookmark" : "bookmark_border",
      ),
    );
    favBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleFavourite(place);
    });
    topBar.appendChild(favBtn);
    media.appendChild(topBar);

    if (photoUrl) {
      const credit = makeElement("span", "discovery-card-credit");
      renderPhotoAttributions(credit, photo);
      media.appendChild(credit);
    }
    card.appendChild(media);

    // 2. Clean White Info Section Below
    const body = makeElement("div", "discovery-card-body");
    const top = makeElement("div", "space-y-2");

    const titleBtn = makeElement(
      "button",
      "discovery-card-title",
      place.displayName || "Store name unavailable",
    );
    titleBtn.type = "button";
    titleBtn.addEventListener("click", () => void openStoreDetails(place));
    top.appendChild(titleBtn);

    const meta = makeElement("div", "discovery-card-meta");
    if (typeof place.rating === "number") {
      const ratingEl = makeElement("span", "discovery-card-rating");
      const star = makeElSpan("star");
      ratingEl.appendChild(star);
      const countText = Number.isFinite(place.userRatingCount)
        ? ` (${place.userRatingCount.toLocaleString()})`
        : "";
      ratingEl.appendChild(
        document.createTextNode(`${place.rating.toFixed(1)}${countText}`),
      );
      meta.appendChild(ratingEl);
    }

    const openState = getOpenNowState(place);
    if (openState !== null) {
      meta.appendChild(
        makeElement(
          "span",
          `discovery-card-status ${openState ? "is-open" : "is-closed"}`,
          openState ? "Open now" : "Closed now",
        ),
      );
    }

    const distance = formatDistanceLabel(place);
    if (distance)
      meta.appendChild(
        makeElement("span", "text-xs font-semibold text-[#64748B]", distance),
      );
    const travel = formatTravelTime(place);
    if (travel)
      meta.appendChild(
        makeElement("span", "text-xs font-semibold text-[#64748B]", travel),
      );
    if (meta.childNodes.length) top.appendChild(meta);

    const price = getPriceTier(place);
    if (price) {
      const priceBadges = makeElement("div", "discovery-card-badges");
      const chip = makeElement(
        "span",
        `discovery-badge shopping-price-chip is-${price.tier}`,
        PRICE_TIER_LABELS[price.tier],
      );
      chip.title = `Source: ${price.source}`;
      priceBadges.appendChild(chip);
      top.appendChild(priceBadges);
    }

    if (global.NaviBudgetFilter) {
      const pInfo = resolveStoreBudgetInfo(place);
      const isMall =
        Array.isArray(place.types) &&
        (place.types.includes("shopping_mall") ||
          place.types.includes("department_store"));
      const bf = isMall ? mallsBudgetFilter : supermarketBudgetFilter;
      if (pInfo.known && bf) {
        const bState = bf.getState();
        const bConf = bf.getConfig();
        const badges = makeElement("div", "discovery-card-badges");
        if (
          bState.maxBudget < bConf.max &&
          pInfo.valuePln <= bState.maxBudget
        ) {
          badges.appendChild(
            makeElement(
              "span",
              "discovery-badge is-budget-match",
              `Within ${bState.maxBudget} PLN`,
            ),
          );
        }
        badges.appendChild(
          makeElement(
            "span",
            "discovery-badge bg-slate-100 text-[#1F2937]",
            pInfo.label,
          ),
        );
        top.appendChild(badges);
      }
    }

    const dataApi = global.NaviStudentData;
    const chainInfo = dataApi
      ? dataApi.getSupermarketEnrichment(place.displayName)
      : null;
    const mallInfo = dataApi
      ? dataApi.getMallEnrichment(place.displayName)
      : null;
    if (chainInfo && chainInfo.loyalty) {
      const badges = makeElement("div", "discovery-card-badges");
      badges.appendChild(
        makeElement("span", "discovery-badge is-student", chainInfo.loyalty),
      );
      top.appendChild(badges);
    } else if (mallInfo && mallInfo.foodCourt) {
      const badges = makeElement("div", "discovery-card-badges");
      badges.appendChild(
        makeElement(
          "span",
          "discovery-badge is-student",
          "Food Court & Facilities",
        ),
      );
      top.appendChild(badges);
    }

    if (place.formattedAddress) {
      top.appendChild(
        makeElement("p", "discovery-card-address", place.formattedAddress),
      );
    }
    body.appendChild(top);

    const actions = makeElement("div", "discovery-card-actions");
    const viewBtn = makeElement(
      "button",
      "discovery-card-btn-secondary",
      "View Details",
    );
    viewBtn.type = "button";
    viewBtn.addEventListener("click", () => void openStoreDetails(place));
    actions.appendChild(viewBtn);

    if (directionsUrl) {
      const dirBtn = makeElement(
        "a",
        "discovery-card-btn-primary",
        "Get Directions",
      );
      dirBtn.href = directionsUrl;
      dirBtn.target = "_blank";
      dirBtn.rel = "noopener noreferrer";
      dirBtn.dataset.directionPlaceId = place.id || "";
      actions.appendChild(dirBtn);
    }
    body.appendChild(actions);
    card.appendChild(body);
    return card;
  }

  function makeElSpan(iconName) {
    const s = document.createElement("span");
    s.className = "material-symbols-outlined";
    s.setAttribute("aria-hidden", "true");
    s.textContent = iconName;
    return s;
  }

  function renderStoreGrid(containerId, places, emptyMessage) {
    const grid = document.getElementById(containerId);
    if (!grid) return;
    grid.replaceChildren();
    if (!places.length) {
      grid.appendChild(
        makeElement("div", "shopping-empty-state", emptyMessage),
      );
      return;
    }
    places.forEach((place) => grid.appendChild(createStoreCard(place)));
  }

  // --- Hero Slideshow ---

  function stopHeroTimer() {
    if (state.heroTimer !== null) {
      global.clearInterval(state.heroTimer);
      state.heroTimer = null;
    }
  }

  function updateHeroTimer() {
    stopHeroTimer();
    if (
      state.heroSlides.length < 2 ||
      state.heroPaused ||
      state.heroHovered ||
      state.heroFocused ||
      document.hidden ||
      reducedMotionQuery.matches
    ) {
      return;
    }
    state.heroTimer = global.setInterval(() => {
      showHeroSlide(state.heroIndex + 1, false);
    }, HERO_INTERVAL_MS);
  }

  function buildHeroFacts(place) {
    const facts = [];
    if (place.primaryTypeDisplayName) facts.push(place.primaryTypeDisplayName);
    if (typeof place.rating === "number") {
      const reviews = Number.isFinite(place.userRatingCount)
        ? ` (${place.userRatingCount.toLocaleString()} reviews)`
        : "";
      facts.push(`★ ${place.rating.toFixed(1)}${reviews}`);
    }
    const open = getOpenNowState(place);
    if (open !== null) facts.push(open ? "Open now" : "Closed now");
    const dist = formatDistanceLabel(place);
    if (dist) facts.push(dist);
    const travel = formatTravelTime(place);
    if (travel) facts.push(travel);
    const price = getPriceTier(place);
    if (price) facts.push(PRICE_TIER_LABELS[price.tier]);
    return facts;
  }

  function showHeroSlide(index, resetTimer) {
    if (!state.heroSlides.length) return;
    state.heroIndex =
      (index + state.heroSlides.length) % state.heroSlides.length;
    const slide = state.heroSlides[state.heroIndex];
    const place = slide.place;

    const titleEl = document.getElementById("shopping-hero-title");
    const summaryEl = document.getElementById("shopping-hero-summary");
    const kickerEl = document.getElementById("shopping-hero-kicker");
    const factsEl = document.getElementById("shopping-hero-facts");
    const dirLink = document.getElementById("shopping-hero-directions");
    const viewBtn = document.getElementById("shopping-hero-view");
    const photoLink = document.getElementById("shopping-hero-photo-link");
    const imgEl = document.getElementById("shopping-hero-img");
    const placeholderEl = document.getElementById("shopping-hero-placeholder");
    const attrEl = document.getElementById("shopping-hero-attribution");
    const locPillEl = document.getElementById("shopping-hero-location-pill");

    kickerEl.textContent = formatCategoryLabel(place).toUpperCase();
    titleEl.textContent = place.displayName || "Shop smarter in Wrocław";
    summaryEl.textContent = place.formattedAddress
      ? `Featured shopping location in Wrocław · ${place.formattedAddress}`
      : "Discover supermarkets, affordable groceries, international food stores and shopping centres near your university.";

    factsEl.replaceChildren(
      ...buildHeroFacts(place).map((f) =>
        makeElement("span", "shopping-hero-fact", f),
      ),
    );

    const directionsUrl = getDirectionsUrl(place);
    if (directionsUrl) {
      dirLink.href = directionsUrl;
      dirLink.hidden = false;
      photoLink.href = directionsUrl;
      photoLink.setAttribute(
        "aria-label",
        `Open Google Maps directions to ${place.displayName || "store"}`,
      );
      photoLink.hidden = false;
    } else {
      dirLink.hidden = true;
      photoLink.hidden = true;
    }

    const photoUrl =
      slide.photo && typeof slide.photo.getURI === "function"
        ? slide.photo.getURI({ maxWidth: 1600, maxHeight: 1000 })
        : "";

    if (photoUrl) {
      imgEl.src = photoUrl;
      imgEl.alt = `Photograph of ${place.displayName || "shopping location"}`;
      imgEl.loading = state.heroIndex === 0 ? "eager" : "lazy";
      placeholderEl.hidden = true;
      renderPhotoAttributions(attrEl, slide.photo);
    } else {
      imgEl.removeAttribute("src");
      photoLink.hidden = true;
      placeholderEl.textContent = "Store photograph unavailable.";
      placeholderEl.hidden = false;
      attrEl.replaceChildren(makeElement("span", "font-bold", "Google Maps"));
    }

    if (locPillEl) {
      const span = locPillEl.querySelector("span:last-child");
      if (span) span.textContent = place.displayName || "WROCŁAW SHOPPING";
    }

    viewBtn.disabled = false;
    document.getElementById("shopping-hero-prev").disabled =
      state.heroSlides.length < 2;
    document.getElementById("shopping-hero-next").disabled =
      state.heroSlides.length < 2;
    document.getElementById("shopping-hero-toggle").disabled =
      state.heroSlides.length < 2 || reducedMotionQuery.matches;

    document
      .querySelectorAll("#shopping-hero-dots button")
      .forEach((dot, idx) => {
        dot.setAttribute(
          "aria-current",
          idx === state.heroIndex ? "true" : "false",
        );
      });

    // Preload next slide photograph without additional API calls.
    if (state.heroSlides.length > 1) {
      const next =
        state.heroSlides[(state.heroIndex + 1) % state.heroSlides.length];
      if (next.photo && typeof next.photo.getURI === "function") {
        const preload = new Image();
        preload.src = next.photo.getURI({ maxWidth: 1600, maxHeight: 1000 });
      }
    }

    if (resetTimer) updateHeroTimer();
  }

  function renderHeroDots() {
    const dots = document.getElementById("shopping-hero-dots");
    dots.replaceChildren();
    state.heroSlides.forEach((slide, idx) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute(
        "aria-label",
        `Show ${slide.place.displayName || `slide ${idx + 1}`}`,
      );
      dot.setAttribute(
        "aria-current",
        idx === state.heroIndex ? "true" : "false",
      );
      dot.addEventListener("click", () => showHeroSlide(idx, true));
      dots.appendChild(dot);
    });
  }

  async function loadHeroSlides() {
    const token = ++state.requestTokens.hero;
    const retryBtn = document.getElementById("shopping-hero-retry");
    retryBtn.hidden = true;

    try {
      const placesLib =
        state.placesLibrary ||
        (await global.NaviMapsLoader.loadPlacesLibrary());
      state.placesLibrary = placesLib;

      const { places } = await placesLib.Place.searchNearby({
        fields: LIST_FIELDS,
        includedTypes: [
          "supermarket",
          "grocery_store",
          "shopping_mall",
          "department_store",
        ],
        locationRestriction: { center: CAMPUS_COORDS, radius: 5000 },
        maxResultCount: 12,
        rankPreference: "POPULARITY",
      });

      if (token !== state.requestTokens.hero) return;

      const withPhotos = (Array.isArray(places) ? places : []).filter(
        (p) => p && Array.isArray(p.photos) && p.photos.length > 0,
      );
      const selected = (
        withPhotos.length >= 5 ? withPhotos : places || []
      ).slice(0, 8);

      state.heroSlides = selected.map((place) => ({
        place,
        photo: place.photos && place.photos.length ? place.photos[0] : null,
      }));

      if (!state.heroSlides.length) {
        document.getElementById("shopping-hero-title").textContent =
          "Shop smarter in Wrocław";
        document.getElementById("shopping-hero-summary").textContent =
          "Discover supermarkets, affordable groceries, international food stores and shopping centres near your university.";
        document.getElementById("shopping-hero-placeholder").textContent =
          "No featured store photographs returned right now.";
        return;
      }

      renderHeroDots();
      showHeroSlide(0, false);
      updateHeroTimer();
    } catch (error) {
      if (token !== state.requestTokens.hero) return;
      logPlacesError("Hero banner load", error);
      document.getElementById("shopping-hero-title").textContent =
        "Shop smarter in Wrocław";
      document.getElementById("shopping-hero-summary").textContent =
        "Discover supermarkets, affordable groceries, international food stores and shopping centres near your university.";
      document.getElementById("shopping-hero-placeholder").textContent =
        "Featured store photos could not be loaded.";
      retryBtn.hidden = false;
    }
  }

  // --- Data Queries ---

  async function ensurePlacesLibrary() {
    if (state.placesLibrary) return state.placesLibrary;
    if (
      !global.NaviMapsLoader ||
      typeof global.NaviMapsLoader.loadPlacesLibrary !== "function"
    ) {
      throw new Error("The shared Google Maps loader is unavailable.");
    }
    state.placesLibrary = await global.NaviMapsLoader.loadPlacesLibrary();
    return state.placesLibrary;
  }

  function getSearchCenterAndRadius() {
    const radius = AREA_RADII[state.areaKey] || AREA_RADII.campus;
    if (state.sortBy === "me" && state.userLocation) {
      return { center: state.userLocation, radius };
    }
    const center = state.areaKey === "city" ? WROCLAW_CENTER : CAMPUS_COORDS;
    return { center, radius };
  }

  async function loadMainCategoryStores() {
    const token = ++state.requestTokens.supermarkets;
    const category =
      CATEGORY_DEFINITIONS.find((c) => c.id === state.activeCategoryId) ||
      CATEGORY_DEFINITIONS[0];
    const countEl = document.getElementById("shopping-supermarkets-count");
    const titleEl = document.getElementById("shopping-supermarkets-title");
    const fallbackEl = document.getElementById("shopping-maps-fallback-link");

    titleEl.textContent =
      category.id === "all"
        ? "Supermarkets near campus"
        : `${category.label} in Wrocław`;
    if (countEl) countEl.textContent = "Loading…";
    if (fallbackEl) {
      fallbackEl.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${category.label} in Wrocław, Poland`)}`;
    }
    renderSkeletons("shopping-supermarkets-grid", 6);

    try {
      const placesLib = await ensurePlacesLibrary();
      const { center, radius } = getSearchCenterAndRadius();
      let places = [];

      if (category.mode === "text") {
        const res = await placesLib.Place.searchByText({
          fields: LIST_FIELDS,
          textQuery: category.textQuery,
          locationBias: { center, radius },
          maxResultCount: 18,
          region: "PL",
          language: "en",
        });
        places = Array.isArray(res.places) ? res.places : [];
      } else if (category.mode === "open-now") {
        const res = await placesLib.Place.searchByText({
          fields: LIST_FIELDS,
          textQuery: "supermarkets and grocery stores in Wrocław, Poland",
          locationBias: { center, radius },
          isOpenNow: true,
          maxResultCount: 18,
          region: "PL",
          language: "en",
        });
        places = Array.isArray(res.places) ? res.places : [];
      } else {
        const res = await placesLib.Place.searchNearby({
          fields: LIST_FIELDS,
          includedTypes: category.includedTypes,
          locationRestriction: { center, radius },
          maxResultCount: 18,
          rankPreference: "DISTANCE",
        });
        places = Array.isArray(res.places) ? res.places : [];
      }

      if (token !== state.requestTokens.supermarkets) return;
      state.supermarketPlaces = places;
      renderVisibleSupermarkets();
    } catch (error) {
      if (token !== state.requestTokens.supermarkets) return;
      logPlacesError("Supermarkets query", error);
      if (countEl) countEl.textContent = "Unavailable";
      renderSectionError(
        "shopping-supermarkets-grid",
        error,
        () => void loadMainCategoryStores(),
        `${category.label} near Plac Grunwaldzki Wrocław`,
      );
    }
  }

  function renderVisibleSupermarkets() {
    const filtered = applyStudentFilters(state.supermarketPlaces);
    state.categoryCounts[state.activeCategoryId] = filtered.length;
    updateCategoryChipLabels();

    const countEl = document.getElementById("shopping-supermarkets-count");
    if (countEl) {
      countEl.textContent = `${filtered.length} store${filtered.length === 1 ? "" : "s"}`;
    }
    const disclosure = document.getElementById("shopping-prototype-disclosure");
    if (disclosure) {
      const dataApi = global.NaviStudentData;
      const hasReferenceData = filtered.some((place) => {
        const basket = resolveStoreBudgetInfo(place);
        const chain =
          dataApi && dataApi.getSupermarketEnrichment
            ? dataApi.getSupermarketEnrichment(place.displayName)
            : null;
        return (
          (basket && basket.kind === "reference") ||
          Boolean(chain && chain.loyalty) ||
          Boolean(
            formatTravelTime(place, "walking") ||
              formatTravelTime(place, "transit"),
          )
        );
      });
      disclosure.hidden = !hasReferenceData;
    }

    const emptyMsg = state.sundayOnly
      ? "No stores in this list reported Sunday opening hours. Expand your search area or confirm Sunday trading hours directly with the store."
      : "No stores matched the selected filters. Try expanding the search area or clearing Open Now.";
    renderStoreGrid("shopping-supermarkets-grid", filtered, emptyMsg);
    updateStatusBar();
  }

  async function loadShoppingMalls() {
    const token = ++state.requestTokens.malls;
    const countEl = document.getElementById("shopping-malls-count");
    if (countEl) countEl.textContent = "Loading…";
    renderSkeletons("shopping-malls-grid", 3);

    try {
      const placesLib = await ensurePlacesLibrary();
      const { places } = await placesLib.Place.searchByText({
        fields: LIST_FIELDS,
        textQuery: "shopping mall galeria handlowa in Wrocław, Poland",
        includedType: "shopping_mall",
        locationBias: { center: WROCLAW_CENTER, radius: 12000 },
        maxResultCount: 12,
        region: "PL",
        language: "en",
      });

      if (token !== state.requestTokens.malls) return;
      state.mallPlaces = Array.isArray(places) ? places : [];
      renderVisibleMalls();
    } catch (error) {
      if (token !== state.requestTokens.malls) return;
      logPlacesError("Shopping malls query", error);
      if (countEl) countEl.textContent = "Unavailable";
      renderSectionError(
        "shopping-malls-grid",
        error,
        () => void loadShoppingMalls(),
        "shopping malls in Wrocław, Poland",
      );
    }
  }

  function renderVisibleMalls() {
    const filtered = applyStudentFilters(state.mallPlaces, mallsBudgetFilter);
    const countEl = document.getElementById("shopping-malls-count");
    if (countEl)
      countEl.textContent = `${filtered.length} mall${filtered.length === 1 ? "" : "s"}`;
    renderStoreGrid(
      "shopping-malls-grid",
      filtered,
      "No shopping malls matched the active filters.",
    );
  }

  async function loadInternationalStores() {
    const token = ++state.requestTokens.international;
    const countEl = document.getElementById("shopping-international-count");
    const subfilter =
      INTERNATIONAL_SUBFILTERS.find((item) => item.id === state.activeIntlId) ||
      INTERNATIONAL_SUBFILTERS[0];
    if (countEl) countEl.textContent = "Loading…";
    renderSkeletons("shopping-international-grid", 3);

    try {
      const placesLib = await ensurePlacesLibrary();
      const { places } = await placesLib.Place.searchByText({
        fields: LIST_FIELDS,
        textQuery: subfilter.query,
        locationBias: { center: WROCLAW_CENTER, radius: 12000 },
        maxResultCount: 12,
        region: "PL",
        language: "en",
      });

      if (token !== state.requestTokens.international) return;
      state.internationalPlaces = Array.isArray(places) ? places : [];
      renderVisibleInternational();
    } catch (error) {
      if (token !== state.requestTokens.international) return;
      logPlacesError("International groceries query", error);
      if (countEl) countEl.textContent = "Unavailable";
      renderSectionError(
        "shopping-international-grid",
        error,
        () => void loadInternationalStores(),
        subfilter.query,
      );
    }
  }

  function renderVisibleInternational() {
    const filtered = applyStudentFilters(state.internationalPlaces);
    const countEl = document.getElementById("shopping-international-count");
    if (countEl)
      countEl.textContent = `${filtered.length} store${filtered.length === 1 ? "" : "s"}`;
    renderStoreGrid(
      "shopping-international-grid",
      filtered,
      "No international grocery stores matched the active filters. Try another category or clear filters.",
    );
  }

  async function runSearch(query) {
    const cleaned = String(query || "").trim();
    state.activeQuery = cleaned;
    const clearBtn = document.getElementById("shopping-search-clear");
    const searchSection = document.getElementById("shopping-search-section");
    if (clearBtn) clearBtn.hidden = !cleaned;

    if (!cleaned) {
      searchSection.hidden = true;
      state.searchPlaces = [];
      updateStatusBar();
      return;
    }

    const token = ++state.requestTokens.search;
    searchSection.hidden = false;
    document.getElementById("shopping-search-title").textContent =
      `Results for "${cleaned}"`;
    document.getElementById("shopping-search-subtitle").textContent =
      "Searching Google Maps across Wrocław…";
    renderSkeletons("shopping-search-grid", 3);

    try {
      const placesLib = await ensurePlacesLibrary();
      const { center, radius } = getSearchCenterAndRadius();
      const textQuery = /wroc(?:ław|law)/i.test(cleaned)
        ? cleaned
        : `${cleaned}, Wrocław, Poland`;
      const { places } = await placesLib.Place.searchByText({
        fields: LIST_FIELDS,
        textQuery,
        locationBias: { center, radius },
        maxResultCount: 15,
        region: "PL",
        language: "en",
      });

      if (token !== state.requestTokens.search) return;
      state.searchPlaces = Array.isArray(places) ? places : [];
      renderVisibleSearchResults();
    } catch (error) {
      if (token !== state.requestTokens.search) return;
      logPlacesError("Shopping text search", error);
      renderSectionError(
        "shopping-search-grid",
        error,
        () => void runSearch(cleaned),
        `${cleaned} Wrocław, Poland`,
      );
    }
  }

  function renderVisibleSearchResults() {
    const searchSection = document.getElementById("shopping-search-section");
    if (!state.activeQuery) {
      searchSection.hidden = true;
      return;
    }
    const filtered = applyStudentFilters(state.searchPlaces);
    document.getElementById("shopping-search-subtitle").textContent =
      `${filtered.length} result${filtered.length === 1 ? "" : "s"} found in Google Maps.`;
    renderStoreGrid(
      "shopping-search-grid",
      filtered,
      `No shopping locations matched "${state.activeQuery}". Try searching for "Biedronka", "Lidl", "Wroclavia", or "Asian supermarket".`,
    );
  }

  function clearSearch() {
    global.clearTimeout(searchDebounceTimer);
    if (autocompleteControl) autocompleteControl.value = "";
    const rawInput = document.getElementById("shopping-search-input");
    if (rawInput) rawInput.value = "";
    void runSearch("");
  }

  // --- Store Details Panel ---

  function updateDetailsFavouriteButton(placeId) {
    const btn = document.getElementById("shopping-details-fav");
    if (!btn) return;
    const saved = isFavourite(placeId);
    btn.setAttribute("aria-pressed", saved ? "true" : "false");
    btn.querySelector(".material-symbols-outlined").textContent = saved
      ? "bookmark"
      : "bookmark_border";
    btn.querySelector("span:last-child").textContent = saved
      ? "Saved to Favourites"
      : "Save to Favourites";
  }

  function renderDetailsContent(place) {
    state.selectedPlace = place;
    document.getElementById("shopping-details-category").textContent =
      formatCategoryLabel(place);
    document.getElementById("shopping-details-name").textContent =
      place.displayName || "Store details";
    updateDetailsFavouriteButton(place.id);

    const statusEl = document.getElementById("shopping-details-status");
    const statusParts = [];
    const openState = getOpenNowState(place);
    if (openState !== null)
      statusParts.push(openState ? "Open now" : "Closed now");
    if (typeof place.rating === "number") {
      const reviews = Number.isFinite(place.userRatingCount)
        ? ` (${place.userRatingCount.toLocaleString()} reviews)`
        : "";
      statusParts.push(`★ ${place.rating.toFixed(1)}${reviews}`);
    }
    const dist = formatDistanceLabel(place);
    if (dist) statusParts.push(dist);
    statusEl.textContent =
      statusParts.join(" · ") || "Details loaded from Google Maps.";

    // Photo gallery
    const galleryEl = document.getElementById("shopping-details-gallery");
    galleryEl.replaceChildren();
    const photos = Array.isArray(place.photos) ? place.photos.slice(0, 4) : [];
    if (photos.length) {
      photos.forEach((photo, idx) => {
        const uri =
          typeof photo.getURI === "function"
            ? photo.getURI({ maxWidth: 900, maxHeight: 600 })
            : "";
        if (!uri) return;
        const item = makeElement("div", "shopping-gallery-item");
        const img = document.createElement("img");
        img.src = uri;
        img.alt = `${place.displayName || "Store"} photo ${idx + 1}`;
        img.loading = "lazy";
        item.appendChild(img);
        const credit = makeElement("div", "shopping-gallery-credit");
        renderPhotoAttributions(credit, photo);
        item.appendChild(credit);
        galleryEl.appendChild(item);
      });
    }

    // Metadata list
    const metaEl = document.getElementById("shopping-details-meta");
    metaEl.replaceChildren();
    const rows = [
      ["Address", place.formattedAddress || "Address unavailable"],
      ["Category", formatCategoryLabel(place)],
      ["Price level", describePriceTier(place)],
      ["Travel time", describeTravelTimes(place)],
      [
        "Phone",
        place.nationalPhoneNumber ||
          place.internationalPhoneNumber ||
          "Not provided",
      ],
      [
        "Website",
        safeHttpUrl(place.websiteURI) ? place.websiteURI : "Not provided",
      ],
    ];
    rows.forEach(([label, value]) => {
      const wrapper = document.createElement("div");
      wrapper.appendChild(makeElement("dt", "", label));
      const dd = document.createElement("dd");
      if (label === "Website" && safeHttpUrl(value)) {
        const a = makeElement(
          "a",
          "text-[#AC002B] font-bold hover:underline",
          value,
        );
        a.href = safeHttpUrl(value);
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        dd.appendChild(a);
      } else if (label === "Phone" && value !== "Not provided") {
        const a = makeElement(
          "a",
          "text-[#AC002B] font-bold hover:underline",
          value,
        );
        a.href = `tel:${value.replace(/\s+/g, "")}`;
        dd.appendChild(a);
      } else {
        dd.textContent = value;
      }
      wrapper.appendChild(dd);
      metaEl.appendChild(wrapper);
    });

    // Weekly opening hours
    const hoursEl = document.getElementById("shopping-details-hours");
    hoursEl.replaceChildren();
    const weekdayDescriptions =
      (place.regularOpeningHours &&
        place.regularOpeningHours.weekdayDescriptions) ||
      (place.currentOpeningHours &&
        place.currentOpeningHours.weekdayDescriptions) ||
      [];
    if (weekdayDescriptions.length) {
      const ul = document.createElement("ul");
      weekdayDescriptions.forEach((line) =>
        ul.appendChild(makeElement("li", "", line)),
      );
      hoursEl.appendChild(ul);
    } else {
      hoursEl.appendChild(makeElement("p", "", "Opening hours unavailable."));
    }

    // Accessibility
    const accEl = document.getElementById("shopping-details-accessibility");
    accEl.replaceChildren();
    const acc = place.accessibilityOptions;
    const accFeatures = [];
    if (acc && acc.hasWheelchairAccessibleEntrance === true)
      accFeatures.push("Wheelchair-accessible entrance");
    if (acc && acc.hasWheelchairAccessibleParking === true)
      accFeatures.push("Accessible parking");
    if (acc && acc.hasWheelchairAccessibleRestroom === true)
      accFeatures.push("Accessible restroom");
    accEl.textContent = accFeatures.length
      ? `Accessibility: ${accFeatures.join(" · ")}`
      : "Accessibility information unavailable.";

    // Action buttons
    const actionsEl = document.getElementById("shopping-details-actions");
    actionsEl.replaceChildren();
    [
      ["walking", "Walking Directions", "shopping-btn-primary"],
      ["transit", "Public Transport Directions", "shopping-btn-outline"],
      ["driving", "Driving Directions", "shopping-btn-outline"],
    ].forEach(([mode, label, cls]) => {
      const url = getDirectionsUrl(place, mode);
      if (!url) return;
      const a = makeElement("a", cls, label);
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      actionsEl.appendChild(a);
    });

    const gmapsUrl = safeHttpUrl(place.googleMapsURI);
    if (gmapsUrl) {
      const gmapsLink = makeElement(
        "a",
        "shopping-btn-outline",
        "Open on Google Maps",
      );
      gmapsLink.href = gmapsUrl;
      gmapsLink.target = "_blank";
      gmapsLink.rel = "noopener noreferrer";
      actionsEl.appendChild(gmapsLink);
    }

    // Extended Supermarket / Mall / Student Decision-Support Panel
    let extraSlot = document.getElementById("shopping-details-extra");
    if (!extraSlot) {
      extraSlot = makeElement(
        "div",
        "mt-5 pt-5 border-t border-slate-200 space-y-4",
      );
      extraSlot.id = "shopping-details-extra";
      actionsEl.after(extraSlot);
    }
    extraSlot.replaceChildren();

    const dataApi = global.NaviStudentData;
    const productSlot = document.getElementById("shopping-details-products");
    const reviewSlot = document.getElementById("shopping-details-reviews");
    const offerSlot = document.getElementById("shopping-details-offers");
    if (productSlot) productSlot.replaceChildren();
    if (reviewSlot) reviewSlot.replaceChildren();
    if (offerSlot) offerSlot.replaceChildren();
    if (dataApi) {
      const mallInfo = dataApi.getMallEnrichment(place.displayName);
      const chainInfo = dataApi.getSupermarketEnrichment(place.displayName);

      if (mallInfo) {
        const mallBox = makeElement(
          "div",
          "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2",
        );
        mallBox.appendChild(
          makeElement(
            "h3",
            "text-sm font-bold text-[#1F2937]",
            "Shopping Mall Directory & Facilities",
          ),
        );
        mallBox.appendChild(
          makeElement(
            "p",
            "text-[11px] font-semibold text-[#64748B]",
            `${dataApi.DATA_META.label} · Last updated ${dataApi.DATA_META.lastUpdated}`,
          ),
        );
        mallBox.appendChild(
          makeElement(
            "p",
            "text-xs text-[#475569]",
            `Store categories: ${mallInfo.categories.join(", ")}`,
          ),
        );
        mallBox.appendChild(
          makeElement(
            "p",
            "text-xs text-[#475569]",
            `Food court: ${mallInfo.foodCourt}`,
          ),
        );
        mallBox.appendChild(
          makeElement(
            "p",
            "text-xs text-[#475569]",
            `Entertainment: ${mallInfo.entertainment.join(", ")}`,
          ),
        );
        mallBox.appendChild(
          makeElement(
            "p",
            "text-xs text-[#475569]",
            `Facilities: ${mallInfo.facilities.join(", ")}`,
          ),
        );
        mallBox.appendChild(
          makeElement(
            "p",
            "text-xs text-[#475569]",
            `Accessibility: ${mallInfo.accessibility}`,
          ),
        );
        if (mallInfo.promoUrl) {
          const promoA = makeElement(
            "a",
            "shopping-btn-outline inline-flex mt-1",
            "Official Mall Directory & Promotions",
          );
          promoA.href = mallInfo.promoUrl;
          promoA.target = "_blank";
          promoA.rel = "noopener noreferrer";
          mallBox.appendChild(promoA);
        }
        extraSlot.appendChild(mallBox);
        if (productSlot) {
          productSlot.appendChild(
            makeElement(
              "p",
              "text-sm text-[#475569]",
              `Product and retail categories: ${mallInfo.categories.join(", ")}`,
            ),
          );
        }
        if (offerSlot && mallInfo.promoUrl) {
          const mallOffer = makeElement(
            "p",
            "text-sm text-[#475569]",
            "Official mall promotions may be available through the mall website.",
          );
          offerSlot.appendChild(mallOffer);
        }
      } else if (chainInfo) {
        const storeBox = makeElement(
          "div",
          "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2",
        );
        storeBox.appendChild(
          makeElement(
            "h3",
            "text-sm font-bold text-[#1F2937]",
            "Supermarket Info, Loyalty & Payments",
          ),
        );
        storeBox.appendChild(
          makeElement(
            "p",
            "text-[11px] font-semibold text-[#64748B]",
            `${dataApi.DATA_META.label} · Last updated ${dataApi.DATA_META.lastUpdated}`,
          ),
        );
        storeBox.appendChild(
          makeElement(
            "p",
            "text-xs text-[#475569]",
            `Product categories: ${chainInfo.categories.join(", ")}`,
          ),
        );
        storeBox.appendChild(
          makeElement(
            "p",
            "text-xs text-[#475569]",
            `Loyalty programme: ${chainInfo.loyalty}`,
          ),
        );
        storeBox.appendChild(
          makeElement(
            "p",
            "text-xs text-[#475569]",
            `Payment methods: ${chainInfo.payments.join(", ")}`,
          ),
        );
        if (chainInfo.promoUrl) {
          const promoA = makeElement(
            "a",
            "shopping-btn-outline inline-flex mt-1",
            "View Current Weekly Leaflet",
          );
          promoA.href = chainInfo.promoUrl;
          promoA.target = "_blank";
          promoA.rel = "noopener noreferrer";
          storeBox.appendChild(promoA);
        }
        extraSlot.appendChild(storeBox);
        if (productSlot) {
          productSlot.appendChild(
            makeElement(
              "p",
              "text-sm text-[#475569]",
              `Product categories: ${chainInfo.categories.join(", ")}`,
            ),
          );
        }
        if (offerSlot) {
          if (chainInfo.loyalty) {
            offerSlot.appendChild(
              makeElement("p", "text-sm text-[#475569]", `Loyalty programme: ${chainInfo.loyalty}`),
            );
          }
          if (chainInfo.promoUrl) {
            const promoLink = makeElement("a", "shopping-btn-outline inline-flex", "View Current Promotions");
            promoLink.href = chainInfo.promoUrl;
            promoLink.target = "_blank";
            promoLink.rel = "noopener noreferrer";
            offerSlot.appendChild(promoLink);
          }
        }
      }

      // Student Reviews & Submission Form
      const revBox = makeElement(
        "div",
        "p-4 rounded-xl border border-slate-200 space-y-3",
      );
      revBox.appendChild(
        makeElement(
          "h3",
          "text-sm font-bold text-[#AC002B]",
          "PWr Student Reviews & Recommendations",
        ),
      );
      const summary = dataApi.computeStudentSummary(place.id);
      if (summary) {
        revBox.appendChild(
          makeElement(
            "p",
            "text-xs font-bold text-[#1F2937]",
            `Student Overall: ${summary.overall.toFixed(1)}/5 · Affordability: ${summary.affordability.toFixed(1)}/5 · English-friendly: ${summary.englishFriendly.toFixed(1)}/5 (${summary.count} review${summary.count === 1 ? "" : "s"})`,
          ),
        );
      }
      const list = dataApi.getStudentReviews(place.id);
      if (list.length) {
        list.slice(0, 3).forEach((r) => {
          const item = makeElement(
            "div",
            "p-2.5 rounded-lg bg-slate-50 text-xs space-y-0.5",
          );
          item.appendChild(
            makeElement(
              "p",
              "font-bold text-[#1F2937]",
              `${r.author} · ${r.overall}/5`,
            ),
          );
          if (r.comment)
            item.appendChild(makeElement("p", "text-[#475569]", r.comment));
          revBox.appendChild(item);
        });
      } else {
        revBox.appendChild(
          makeElement(
            "p",
            "text-xs text-[#64748B]",
            "No student reviews yet for this location.",
          ),
        );
      }

      const form = makeElement("form", "flex flex-col sm:flex-row gap-2 pt-1");
      const ratingSelect = makeElSelect("overall", [5, 4, 3, 2, 1]);
      const commentInput = makeElement(
        "input",
        "flex-1 rounded-lg border-slate-300 text-xs px-3 py-1.5",
      );
      commentInput.type = "text";
      commentInput.name = "comment";
      commentInput.placeholder =
        "Add student review (prices, queues, self-checkout)...";
      const subBtn = makeElement(
        "button",
        "shopping-btn-primary shrink-0",
        "Post Review",
      );
      subBtn.type = "submit";
      form.append(ratingSelect, commentInput, subBtn);
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        await dataApi.addStudentReview(place.id, {
          overall: ratingSelect.value,
          affordability: ratingSelect.value,
          quality: ratingSelect.value,
          accessibility: 5,
          englishFriendly: 4,
          comment: commentInput.value,
        });
        renderDetailsContent(place);
      });
      revBox.appendChild(form);
      extraSlot.appendChild(revBox);
      if (reviewSlot) reviewSlot.appendChild(revBox);
    }
  }

  function makeElSelect(name, options) {
    const sel = document.createElement("select");
    sel.name = name;
    sel.className = "rounded-lg border-slate-300 text-xs px-2 py-1.5";
    options.forEach((n) => {
      const opt = document.createElement("option");
      opt.value = String(n);
      opt.textContent = `${n} ★`;
      sel.appendChild(opt);
    });
    return sel;
  }

  async function openStoreDetails(place) {
    if (!place || !place.id) return;
    const panel = document.getElementById("shopping-details-panel");
    panel.hidden = false;
    document.querySelectorAll("[data-shopping-detail-tab]").forEach((tab) => {
      tab.setAttribute("aria-selected", tab.dataset.shoppingDetailTab === "overview" ? "true" : "false");
    });
    document.querySelectorAll("[data-shopping-detail-panel]").forEach((detailPanel) => {
      detailPanel.hidden = detailPanel.dataset.shoppingDetailPanel !== "overview";
    });
    panel.scrollIntoView({
      behavior: reducedMotionQuery.matches ? "auto" : "smooth",
      block: "nearest",
    });

    if (state.placeDetailsCache.has(place.id)) {
      renderDetailsContent(state.placeDetailsCache.get(place.id));
      return;
    }

    renderDetailsContent(place);
    document.getElementById("shopping-details-status").textContent =
      "Loading full store details…";

    const token = ++state.requestTokens.details;
    try {
      const placesLib = await ensurePlacesLibrary();
      let target = place;
      if (typeof target.fetchFields !== "function") {
        target = new placesLib.Place({ id: place.id });
      }
      await target.fetchFields({ fields: DETAIL_FIELDS });
      if (token !== state.requestTokens.details) return;
      state.placeDetailsCache.set(place.id, target);
      renderDetailsContent(target);
    } catch (error) {
      if (token !== state.requestTokens.details) return;
      logPlacesError("Store details fetch", error);
      document.getElementById("shopping-details-status").textContent =
        "Some extended details could not be loaded.";
    }
  }

  // --- Student Savings & Reusable Price Comparison Adapter ---

  function renderSavingsSection() {
    const grid = document.getElementById("shopping-savings-grid");
    if (grid) {
      grid.replaceChildren();
      OFFICIAL_RETAILER_OFFERS.forEach((offer) => {
        const card = makeElement("article", "shopping-savings-card");
        const info = makeElement("div");
        info.appendChild(makeElement("h3", "", offer.name));
        info.appendChild(makeElement("p", "", offer.note));
        card.appendChild(info);

        const link = makeElement(
          "a",
          "shopping-btn-outline w-fit",
          "View Official Offers",
        );
        link.href = offer.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        card.appendChild(link);
        grid.appendChild(card);
      });
    }

    // Reusable slot & adapter for future authorized retailer price comparison integration.
    global.NaviGroceryPriceComparison = Object.freeze({
      isAvailable: () => false,
      render: renderPriceComparisonSlot,
    });
    renderPriceComparisonSlot(null);
  }

  function renderPriceComparisonSlot(authorizedPriceFeed) {
    const slot = document.getElementById("shopping-price-compare-slot");
    if (!slot) return;
    slot.replaceChildren();

    const dataApi = global.NaviStudentData;
    const products = (dataApi && dataApi.BASKET_PRODUCTS) || [];
    const retailers = (dataApi && dataApi.SUPERMARKET_BASKET_PRICES) || [];

    if (!products.length || !retailers.length) {
      const title = makeElement(
        "strong",
        "block text-[#202733] mb-1",
        "Grocery Price Comparison",
      );
      slot.appendChild(title);
      slot.appendChild(
        document.createTextNode(
          "Comparable product pricing data is currently unavailable.",
        ),
      );
      return;
    }

    const header = makeElement(
      "div",
      "flex flex-wrap items-center justify-between gap-2 mb-3",
    );
    const titleWrap = makeElement("div");
    titleWrap.appendChild(
      makeElement(
        "h3",
        "text-base font-bold text-[#1F2937]",
        "Student Grocery Basket Comparison",
      ),
    );
    titleWrap.appendChild(
      makeElement(
        "p",
        "text-xs text-[#64748B]",
        `${dataApi.DATA_META.label} · Last updated ${dataApi.DATA_META.lastUpdated}. Select essentials to compare estimated total basket cost (PLN).`,
      ),
    );
    header.appendChild(titleWrap);
    slot.appendChild(header);

    const selectedIds = new Set(
      products.filter((p) => p.defaultSelected).map((p) => p.id),
    );

    const checksWrap = makeElement("div", "flex flex-wrap gap-2 mb-4");
    const resultsWrap = makeElement(
      "div",
      "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",
    );

    const updateTotals = () => {
      resultsWrap.replaceChildren();
      if (!selectedIds.size) {
        resultsWrap.appendChild(
          makeElement(
            "p",
            "col-span-full text-xs text-[#64748B]",
            "Select at least one product above to compare basket totals.",
          ),
        );
        return;
      }

      const totals = retailers
        .map((r) => {
          let sum = 0;
          selectedIds.forEach((id) => {
            sum += Number(r.prices[id] || 0);
          });
          return { ...r, total: sum };
        })
        .sort((a, b) => a.total - b.total);

      const lowest = totals[0].total;
      totals.forEach((r) => {
        const isBest = Math.abs(r.total - lowest) < 0.01;
        const card = makeElement(
          "div",
          `p-3.5 rounded-xl border ${isBest ? "border-[#AC002B] bg-[#FDE8E8]/40" : "border-slate-200 bg-white"} space-y-1`,
        );
        const top = makeElement(
          "div",
          "flex items-center justify-between gap-2",
        );
        top.appendChild(
          makeElement("span", "text-sm font-bold text-[#1F2937]", r.retailer),
        );
        if (isBest)
          top.appendChild(
            makeElement(
              "span",
              "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#AC002B] text-white",
              "Lowest",
            ),
          );
        card.appendChild(top);
        card.appendChild(
          makeElement(
            "p",
            "text-lg font-extrabold text-[#AC002B]",
            `${r.total.toFixed(2)} PLN`,
          ),
        );
        card.appendChild(
          makeElement(
            "p",
            "text-[11px] text-[#64748B]",
            `${selectedIds.size} item${selectedIds.size === 1 ? "" : "s"} selected`,
          ),
        );
        const link = makeElement(
          "a",
          "inline-block text-[11px] font-bold text-[#AC002B] hover:underline mt-1",
          "Official leaflet →",
        );
        link.href = r.sourceUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        card.appendChild(link);
        resultsWrap.appendChild(card);
      });
    };

    products.forEach((prod) => {
      const label = makeElement(
        "label",
        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-semibold text-[#1F2937] cursor-pointer",
      );
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = selectedIds.has(prod.id);
      cb.className = "rounded text-[#AC002B] focus:ring-[#AC002B]";
      cb.addEventListener("change", () => {
        if (cb.checked) selectedIds.add(prod.id);
        else selectedIds.delete(prod.id);
        updateTotals();
      });
      label.append(cb, document.createTextNode(prod.name));
      checksWrap.appendChild(label);
    });

    slot.append(checksWrap, resultsWrap);
    updateTotals();
  }

  // --- Category & Subfilter Rendering ---

  function updateCategoryChipLabels() {
    document
      .querySelectorAll("#shopping-category-filters button")
      .forEach((btn) => {
        const id = btn.dataset.categoryId;
        const def = CATEGORY_DEFINITIONS.find((c) => c.id === id);
        if (!def) return;
        const count = state.categoryCounts[id];
        btn.textContent = Number.isFinite(count)
          ? `${def.label} (${count})`
          : def.label;
      });
  }

  function renderCategoryChips() {
    const container = document.getElementById("shopping-category-filters");
    if (!container) return;
    container.replaceChildren();
    CATEGORY_DEFINITIONS.forEach((cat) => {
      const btn = makeElement("button", "shopping-filter-chip", cat.label);
      btn.type = "button";
      btn.dataset.categoryId = cat.id;
      btn.setAttribute(
        "aria-pressed",
        cat.id === state.activeCategoryId ? "true" : "false",
      );
      btn.addEventListener("click", () => {
        state.activeCategoryId = cat.id;
        container.querySelectorAll("button").forEach((item) => {
          item.setAttribute(
            "aria-pressed",
            item.dataset.categoryId === cat.id ? "true" : "false",
          );
        });
        void loadMainCategoryStores();
      });
      container.appendChild(btn);
    });
  }

  function renderInternationalSubfilters() {
    const container = document.getElementById("shopping-international-filters");
    if (!container) return;
    container.replaceChildren();
    INTERNATIONAL_SUBFILTERS.forEach((sub) => {
      const btn = makeElement("button", "shopping-filter-chip", sub.label);
      btn.type = "button";
      btn.dataset.intlId = sub.id;
      btn.setAttribute(
        "aria-pressed",
        sub.id === state.activeIntlId ? "true" : "false",
      );
      btn.addEventListener("click", () => {
        state.activeIntlId = sub.id;
        container.querySelectorAll("button").forEach((item) => {
          item.setAttribute(
            "aria-pressed",
            item.dataset.intlId === sub.id ? "true" : "false",
          );
        });
        void loadInternationalStores();
      });
      container.appendChild(btn);
    });
  }

  // --- Geolocation & Controls ---

  function updateStatusBar() {
    const statusEl = document.getElementById("shopping-filter-status");
    const refEl = document.getElementById("shopping-reference-status");
    if (refEl) {
      refEl.textContent =
        state.sortBy === "me" && state.userLocation
          ? "Reference: Your current location"
          : "Reference: Politechnika Wrocławska (Campus)";
    }
    if (statusEl) {
      const areaLabel =
        state.areaKey === "city"
          ? "Entire Wrocław"
          : state.areaKey === "central"
            ? "Central Wrocław"
            : "Near Campus";
      const count = state.supermarketPlaces.length;
      statusEl.textContent = state.activeQuery
        ? `Showing search results for "${state.activeQuery}" (${areaLabel}).`
        : `Showing live Google Maps places · Area: ${areaLabel} (${count} loaded).`;
    }
  }

  function requestUserLocationForNearest() {
    const refEl = document.getElementById("shopping-reference-status");
    if (!navigator.geolocation || !global.isSecureContext) {
      state.sortBy = "campus";
      document.getElementById("shopping-sort-select").value = "campus";
      if (refEl)
        refEl.textContent = "Location unavailable — using Campus reference";
      rerenderAllGrids();
      return;
    }
    if (refEl) refEl.textContent = "Requesting your location…";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.userLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        state.sortBy = "me";
        document.getElementById("shopping-sort-select").value = "me";
        void loadMainCategoryStores();
        rerenderAllGrids();
      },
      () => {
        state.userLocation = null;
        state.sortBy = "campus";
        document.getElementById("shopping-sort-select").value = "campus";
        if (refEl)
          refEl.textContent =
            "Location permission denied — using Campus reference";
        rerenderAllGrids();
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  function rerenderAllGrids() {
    renderVisibleSupermarkets();
    renderVisibleMalls();
    renderVisibleInternational();
    if (state.activeQuery) renderVisibleSearchResults();
    updateStatusBar();
  }

  // --- Search Bar Configuration ---

  async function installAutocompleteSearch() {
    const wrapper = document.getElementById("shopping-search-wrapper");
    const rawInput = document.getElementById("shopping-search-input");
    const clearBtn = document.getElementById("shopping-search-clear");
    const submitBtn = document.getElementById("shopping-search-submit");
    if (!wrapper || !rawInput) return;

    const triggerSearch = () => {
      const value = autocompleteControl
        ? autocompleteControl.value
        : rawInput.value;
      void runSearch(value);
    };

    if (clearBtn) clearBtn.addEventListener("click", clearSearch);
    if (submitBtn) submitBtn.addEventListener("click", triggerSearch);
    document
      .getElementById("shopping-search-section-clear")
      ?.addEventListener("click", clearSearch);

    rawInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        triggerSearch();
      }
    });
    rawInput.addEventListener("input", () => {
      const val = rawInput.value.trim();
      if (clearBtn) clearBtn.hidden = !val;
      global.clearTimeout(searchDebounceTimer);
      if (!val) {
        searchDebounceTimer = global.setTimeout(() => void runSearch(""), 350);
      }
    });

    try {
      const placesLib = await ensurePlacesLibrary();
      await customElements.whenDefined("gmp-place-autocomplete");
      if (typeof placesLib.PlaceAutocompleteElement !== "function") return;

      const control = new placesLib.PlaceAutocompleteElement({
        placeholder:
          "Search supermarkets, malls, groceries or neighbourhoods...",
        includedRegionCodes: ["pl"],
        locationBias: { center: CAMPUS_COORDS, radius: 12000 },
        noClearButton: true,
        noInputIcon: true,
        requestedLanguage: "en",
        requestedRegion: "PL",
      });
      control.className = "shopping-place-autocomplete";
      control.style.width = "100%";
      control.style.height = "44px";
      control.setAttribute(
        "aria-label",
        "Search supermarkets, malls, groceries or neighbourhoods",
      );
      rawInput.replaceWith(control);
      autocompleteControl = control;

      control.addEventListener("gmp-select", (event) => {
        const text =
          event.placePrediction && event.placePrediction.text
            ? event.placePrediction.text.toString().trim()
            : "";
        if (text) {
          control.value = text;
          void runSearch(text);
        }
      });
      control.addEventListener("input", () => {
        const val = String(control.value || "").trim();
        if (clearBtn) clearBtn.hidden = !val;
        global.clearTimeout(searchDebounceTimer);
        if (!val) {
          searchDebounceTimer = global.setTimeout(
            () => void runSearch(""),
            350,
          );
        } else if (val.length >= 3) {
          searchDebounceTimer = global.setTimeout(
            () => void runSearch(val),
            450,
          );
        }
      });
      control.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          void runSearch(control.value);
        }
      });
      control.addEventListener("gmp-error", (event) => {
        logPlacesError("Autocomplete suggestions", event);
      });
    } catch (error) {
      logPlacesError("Autocomplete initialization", error);
    }
  }

  // --- Mobile Drawer & Event Wiring ---

  function setupMobileNavigation() {
    const openBtn = document.getElementById("shopping-mobile-menu-btn");
    const closeBtn = document.getElementById("shopping-mobile-close");
    const backdrop = document.getElementById("shopping-mobile-backdrop");
    const drawer = document.getElementById("shopping-mobile-drawer");
    const mobileNav = document.getElementById("shopping-mobile-nav");
    const desktopNav = document.querySelector("#shopping-sidebar nav");
    if (!openBtn || !drawer || !mobileNav || !desktopNav) return;

    mobileNav.innerHTML = desktopNav.innerHTML;
    const setOpen = (open) => {
      drawer.hidden = !open;
      openBtn.setAttribute("aria-expanded", String(open));
    };
    openBtn.addEventListener("click", () => setOpen(true));
    closeBtn?.addEventListener("click", () => setOpen(false));
    backdrop?.addEventListener("click", () => setOpen(false));
  }

  function setupControls() {
    document
      .getElementById("shopping-area-select")
      ?.addEventListener("change", (e) => {
        state.areaKey = e.target.value;
        void loadMainCategoryStores();
        if (state.activeQuery) void runSearch(state.activeQuery);
      });

    document
      .getElementById("shopping-sort-select")
      ?.addEventListener("change", (e) => {
        const value = e.target.value;
        if (value === "me" && !state.userLocation) {
          requestUserLocationForNearest();
          return;
        }
        state.sortBy = value;
        rerenderAllGrids();
      });

    document
      .getElementById("shopping-travel-mode")
      ?.addEventListener("change", (e) => {
        state.travelMode = e.target.value;
        if (state.heroSlides.length) showHeroSlide(state.heroIndex, false);
        if (state.selectedPlace) renderDetailsContent(state.selectedPlace);
        rerenderAllGrids();
        renderFavouritesSection();
      });

    document
      .getElementById("shopping-open-now-btn")
      ?.addEventListener("click", (e) => {
        state.openNowOnly = !state.openNowOnly;
        e.currentTarget.setAttribute("aria-pressed", String(state.openNowOnly));
        rerenderAllGrids();
      });

    document
      .getElementById("shopping-sunday-btn")
      ?.addEventListener("click", (e) => {
        state.sundayOnly = !state.sundayOnly;
        e.currentTarget.setAttribute("aria-pressed", String(state.sundayOnly));
        document.getElementById("shopping-sunday-notice").hidden =
          !state.sundayOnly;
        rerenderAllGrids();
      });

    document
      .getElementById("shopping-locate-btn")
      ?.addEventListener("click", () => {
        requestUserLocationForNearest();
      });

    document
      .getElementById("shopping-hero-prev")
      ?.addEventListener("click", () =>
        showHeroSlide(state.heroIndex - 1, true),
      );
    document
      .getElementById("shopping-hero-next")
      ?.addEventListener("click", () =>
        showHeroSlide(state.heroIndex + 1, true),
      );
    document
      .getElementById("shopping-hero-toggle")
      ?.addEventListener("click", (e) => {
        state.heroPaused = !state.heroPaused;
        const btn = e.currentTarget;
        btn.setAttribute(
          "aria-label",
          state.heroPaused ? "Play slideshow" : "Pause slideshow",
        );
        btn.querySelector(".material-symbols-outlined").textContent =
          state.heroPaused ? "play_arrow" : "pause";
        updateHeroTimer();
      });
    document
      .getElementById("shopping-hero-view")
      ?.addEventListener("click", () => {
        const slide = state.heroSlides[state.heroIndex];
        if (slide) void openStoreDetails(slide.place);
      });
    document
      .getElementById("shopping-hero-retry")
      ?.addEventListener("click", () => void loadHeroSlides());

    const hero = document.getElementById("shopping-hero");
    hero?.addEventListener("pointerenter", () => {
      state.heroHovered = true;
      updateHeroTimer();
    });
    hero?.addEventListener("pointerleave", () => {
      state.heroHovered = false;
      updateHeroTimer();
    });
    hero?.addEventListener("focusin", () => {
      state.heroFocused = true;
      updateHeroTimer();
    });
    hero?.addEventListener("focusout", (e) => {
      if (!hero.contains(e.relatedTarget)) {
        state.heroFocused = false;
        updateHeroTimer();
      }
    });
    document.addEventListener("visibilitychange", updateHeroTimer);
    reducedMotionQuery.addEventListener("change", updateHeroTimer);

    document
      .getElementById("shopping-details-close")
      ?.addEventListener("click", () => {
        document.getElementById("shopping-details-panel").hidden = true;
        state.selectedPlace = null;
      });
    document.querySelectorAll("[data-shopping-detail-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        const selected = tab.dataset.shoppingDetailTab;
        document.querySelectorAll("[data-shopping-detail-tab]").forEach((item) => {
          item.setAttribute("aria-selected", item === tab ? "true" : "false");
        });
        document.querySelectorAll("[data-shopping-detail-panel]").forEach((panel) => {
          panel.hidden = panel.dataset.shoppingDetailPanel !== selected;
        });
      });
    });
    document
      .getElementById("shopping-details-fav")
      ?.addEventListener("click", () => {
        if (state.selectedPlace) toggleFavourite(state.selectedPlace);
      });

    global.addEventListener("navi-maps-auth-failure", () => {
      const err = new Error("Google Maps authentication failed.");
      logPlacesError("Maps auth failure", err);
      renderSectionError(
        "shopping-supermarkets-grid",
        err,
        () => void loadMainCategoryStores(),
        "supermarkets in Wrocław",
      );
      renderSectionError(
        "shopping-malls-grid",
        err,
        () => void loadShoppingMalls(),
        "shopping malls in Wrocław",
      );
      renderSectionError(
        "shopping-international-grid",
        err,
        () => void loadInternationalStores(),
        "international grocery stores in Wrocław",
      );
    });
  }

  // --- Initialization ---

  function init() {
    setupMobileNavigation();
    renderCategoryChips();
    renderInternationalSubfilters();
    renderSavingsSection();
    renderFavouritesSection();
    if (global.NaviBudgetFilter) {
      supermarketBudgetFilter = global.NaviBudgetFilter.create({
        screen: "supermarkets",
        container: "shopping-budget-filter",
        onChange: () => {
          renderVisibleSupermarkets();
          renderVisibleInternational();
          if (state.activeQuery) renderVisibleSearchResults();
        },
      });
      mallsBudgetFilter = global.NaviBudgetFilter.create({
        screen: "malls",
        container: "shopping-malls-budget-filter",
        onChange: () => renderVisibleMalls(),
      });
    }
    setupControls();
    void installAutocompleteSearch();
    void loadHeroSlides();
    const initialQuery = (
      new URLSearchParams(global.location.search).get("q") || ""
    ).trim();
    if (initialQuery) {
      const searchInput = document.getElementById("shopping-search-input");
      if (searchInput) searchInput.value = initialQuery;
      void runSearch(initialQuery);
    } else {
      void loadMainCategoryStores();
    }
    void loadShoppingMalls();
    void loadInternationalStores();
  }

  init();
})(window);
