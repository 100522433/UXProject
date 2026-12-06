(function initializeRestaurantPlaces() {
  "use strict";

  const CAMPUS = Object.freeze({ lat: 51.1073664, lng: 17.061958 });
  const NEARBY_RADIUS_METERS = 2500;
  const RESULT_LIMIT = 15;
  const FAVS_KEY = "navi_wroclawska_restaurant_favs_v1";

  const PRIMARY_FOOD_TYPES = [
    "restaurant",
    "cafe",
    "bakery",
    "pizza_restaurant",
    "fast_food_restaurant",
    "meal_takeaway",
  ];

  const AUTOCOMPLETE_TYPES = [
    "restaurant",
    "cafe",
    "bakery",
    "meal_takeaway",
    "pizza_restaurant",
  ];

  const PLACE_FIELDS = [
    "id",
    "displayName",
    "formattedAddress",
    "location",
    "photos",
    "rating",
    "userRatingCount",
    "primaryType",
    "primaryTypeDisplayName",
    "types",
    "regularOpeningHours",
    "utcOffsetMinutes",
    "priceLevel",
    "businessStatus",
  ];

  const DETAIL_FIELDS = [
    ...PLACE_FIELDS,
    "editorialSummary",
    "nationalPhoneNumber",
    "websiteURI",
    "googleMapsURI",
    "accessibilityOptions",
    "dineIn",
    "takeout",
    "delivery",
    "servesVegetarianFood",
    "reviews",
  ];

  const CUISINES = [
    {
      id: "pizza",
      label: "Pizza",
      icon: "local_pizza",
      image: "assets/cuisines/pizza.jpg",
      query: "pizza restaurants in Wrocław",
    },
    {
      id: "burgers",
      label: "Burgers",
      icon: "lunch_dining",
      image: "assets/cuisines/burgers.jpg",
      query: "burger restaurants in Wrocław",
    },
    {
      id: "polish",
      label: "Polish cuisine",
      icon: "soup_kitchen",
      image: "assets/cuisines/polish.jpg",
      query: "Polish traditional restaurant bar mleczny in Wrocław",
    },
    {
      id: "asian",
      label: "Asian cuisine",
      icon: "ramen_dining",
      image: "assets/cuisines/asian.jpg",
      query: "Asian ramen sushi wok restaurant in Wrocław",
    },
    {
      id: "african",
      label: "African cuisine",
      icon: "kebab_dining",
      image: "assets/cuisines/african.jpg",
      query: "African restaurant in Wrocław",
    },
    {
      id: "indian",
      label: "Indian cuisine",
      icon: "rice_bowl",
      image: "assets/cuisines/indian.jpg",
      query: "Indian restaurant curry in Wrocław",
    },
    {
      id: "vegetarian",
      label: "Vegetarian food",
      icon: "eco",
      image: "assets/cuisines/vegetarian.jpg",
      query: "vegetarian vegan restaurant in Wrocław",
    },
    {
      id: "cafes",
      label: "Cafés",
      icon: "local_cafe",
      image: "assets/cuisines/cafes.jpg",
      query: "coffee shop cafe near Plac Grunwaldzki Wrocław",
    },
    {
      id: "desserts",
      label: "Desserts",
      icon: "icecream",
      image: "assets/cuisines/desserts.jpg",
      query: "bakery pastry dessert ice cream cafe in Wrocław",
    },
    {
      id: "fast-food",
      label: "Fast food",
      icon: "fastfood",
      image: "assets/cuisines/fast-food.jpg",
      query: "fast food kebab takeaway near Politechnika Wrocławska",
    },
  ];

  const FILTERS = [
    { id: "all", label: "All restaurants" },
    { id: "open-now", label: "Open now" },
    { id: "top-rated", label: "Top rated" },
    { id: "near-campus", label: "Near campus" },
    {
      id: "vegetarian",
      label: "Vegetarian",
      query: "vegetarian restaurant in Wrocław",
    },
    { id: "halal", label: "Halal", query: "halal restaurant kebab in Wrocław" },
  ];

  const DRAWER_TABS = [
    { id: "overview", label: "Overview" },
    { id: "menu", label: "Menu & Prices" },
    { id: "reviews", label: "Reviews" },
    { id: "directions", label: "Directions" },
  ];

  const searchSlot = document.getElementById("restaurant-search-input-slot");
  const fallbackInput = document.getElementById("restaurant-search-fallback");
  const clearButton = document.getElementById("restaurant-search-clear");
  const submitButton = document.getElementById("restaurant-search-submit");
  const cuisinesContainer = document.getElementById("restaurant-cuisines");
  const resetCuisineBtn = document.getElementById("rest-reset-cuisine");
  const filtersContainer = document.getElementById("restaurant-filters");
  const loadingGrid = document.getElementById("restaurant-loading");
  const resultsGrid = document.getElementById("restaurant-results-grid");
  const resultsCount = document.getElementById("restaurant-results-count");
  const studentSection = document.getElementById(
    "restaurant-student-highlights",
  );
  const studentGrid = document.getElementById(
    "restaurant-student-highlights-grid",
  );
  const detailsPanel = document.getElementById("restaurant-selected-details");
  const detailsBackdrop = document.getElementById("restaurant-drawer-backdrop");
  const drawerTitle = document.getElementById("restaurant-drawer-title");
  const detailsElement = document.getElementById("restaurant-place-details");
  const directionsLink = document.getElementById("restaurant-directions");
  const detailsClose = document.getElementById("restaurant-details-close");
  const mapsApiKey = String(window.GOOGLE_MAPS_API_KEY || "").trim();

  if (!searchSlot || !loadingGrid || !resultsGrid || !detailsElement) {
    console.error(
      "[RestaurantSearch] Required restaurant page elements are missing.",
    );
    return;
  }

  let placesLibrary = null;
  let autocomplete = null;
  let activeQuery = "";
  let activeCuisineId = "";
  let activeFilterId = "all";
  let selectedPlace = null;
  let activeDrawerTab = "overview";
  const detailsCache = new Map();
  let allLoadedPlaces = [];
  let favouriteIds = loadFavourites();
  let budgetFilter = null;

  function loadFavourites() {
    try {
      const raw = window.localStorage.getItem(FAVS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function saveFavourites() {
    try {
      window.localStorage.setItem(
        FAVS_KEY,
        JSON.stringify(Array.from(favouriteIds)),
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function safeUrl(raw) {
    if (!raw) return "";
    try {
      const parsed = new URL(String(raw), window.location.href);
      return parsed.protocol === "https:" || parsed.protocol === "http:"
        ? parsed.toString()
        : "";
    } catch {
      return "";
    }
  }

  function getDirectionsUrl(place, travelMode) {
    if (!place || !place.id) return "";
    const destination = place.formattedAddress || place.displayName || "";
    if (!destination) return "";
    const params = new URLSearchParams({
      api: "1",
      destination,
      destination_place_id: place.id,
      travelmode: travelMode || "walking",
    });
    return `https://www.google.com/maps/dir/?${params.toString()}`;
  }

  function distanceMeters(place) {
    const loc = place && place.location;
    if (!loc) return Number.POSITIVE_INFINITY;
    const lat = typeof loc.lat === "function" ? loc.lat() : loc.lat;
    const lng = typeof loc.lng === "function" ? loc.lng() : loc.lng;
    if (!Number.isFinite(lat) || !Number.isFinite(lng))
      return Number.POSITIVE_INFINITY;
    const R = 6371000;
    const dLat = (lat - CAMPUS.lat) * (Math.PI / 180);
    const dLng = (lng - CAMPUS.lng) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(CAMPUS.lat * (Math.PI / 180)) *
        Math.cos(lat * (Math.PI / 180)) *
        Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatDistanceLabel(place) {
    const meters = distanceMeters(place);
    if (!Number.isFinite(meters)) return "";
    if (meters < 1000) return `${Math.round(meters)} m from PWr`;
    return `${(meters / 1000).toFixed(1)} km from PWr`;
  }

  function isFoodEstablishment(place) {
    const primary = String(place.primaryType || "").toLowerCase();
    if (
      primary === "lodging" ||
      primary === "hotel" ||
      primary === "motel" ||
      primary === "hostel" ||
      primary === "resort_hotel"
    ) {
      return false;
    }
    const types = Array.isArray(place.types)
      ? place.types.map((t) => String(t).toLowerCase())
      : [];
    if (types.includes("lodging") && !PRIMARY_FOOD_TYPES.includes(primary)) {
      return false;
    }
    return true;
  }

  function formatPrice(priceLevel) {
    const map = {
      PRICE_LEVEL_FREE: "Free",
      PRICE_LEVEL_INEXPENSIVE: "$ (Budget)",
      PRICE_LEVEL_MODERATE: "$$ (Moderate)",
      PRICE_LEVEL_EXPENSIVE: "$$$",
      PRICE_LEVEL_VERY_EXPENSIVE: "$$$$",
    };
    return map[priceLevel] || "";
  }

  function appendPhotoAttribution(container, photo) {
    container.replaceChildren();
    const list =
      photo && Array.isArray(photo.authorAttributions)
        ? photo.authorAttributions
        : [];
    const first = list[0];
    if (first && first.displayName) {
      container.appendChild(document.createTextNode("Photo: "));
      const url = safeUrl(first.uri);
      if (url) {
        const a = makeEl("a", "", first.displayName);
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        container.appendChild(a);
      } else {
        container.appendChild(document.createTextNode(first.displayName));
      }
      container.appendChild(document.createTextNode(" · Google Maps"));
    } else {
      container.textContent = "Google Maps";
    }
  }

  function logPlacesError(operation, error) {
    const name = error instanceof Error ? error.name : "PlacesError";
    let detail = error && error.message ? String(error.message) : "";
    if (mapsApiKey) {
      detail = detail.split(mapsApiKey).join("[redacted]");
      detail = detail.split(encodeURIComponent(mapsApiKey)).join("[redacted]");
    }
    console.error(
      `[RestaurantSearch] ${operation} failed (${name}).`,
      detail || "No extra detail.",
    );
  }

  // --- Mobile Sidebar ---

  function setupSidebarDrawer() {
    const menuBtn = document.getElementById("rest-mobile-menu-btn");
    const sidebar = document.getElementById("rest-sidebar");
    const backdrop = document.getElementById("rest-sidebar-backdrop");
    if (!menuBtn || !sidebar || !backdrop) return;

    const close = () => {
      sidebar.classList.add("-translate-x-full");
      backdrop.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
    };

    menuBtn.addEventListener("click", () => {
      const opening = sidebar.classList.contains("-translate-x-full");
      sidebar.classList.toggle("-translate-x-full", !opening);
      backdrop.hidden = !opening;
      menuBtn.setAttribute("aria-expanded", opening ? "true" : "false");
    });

    backdrop.addEventListener("click", close);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
  }

  // --- Skeletons & Error States ---

  function renderSkeletons(message) {
    loadingGrid.replaceChildren();
    loadingGrid.hidden = false;
    resultsGrid.replaceChildren();
    if (resultsCount) resultsCount.textContent = message;

    for (let i = 0; i < 6; i += 1) {
      const skel = makeEl("div", "discovery-card-skeleton");
      skel.setAttribute("aria-hidden", "true");
      loadingGrid.appendChild(skel);
    }
  }

  function renderError(message, retryFn) {
    loadingGrid.hidden = true;
    resultsGrid.replaceChildren();
    if (resultsCount)
      resultsCount.textContent = "Restaurant listings unavailable";

    const panel = makeEl(
      "div",
      "col-span-full bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
    );
    const copy = makeEl("div");
    copy.appendChild(
      makeEl(
        "h3",
        "text-base font-bold text-[#1F2937]",
        "Unable to load restaurants",
      ),
    );
    copy.appendChild(makeEl("p", "text-sm text-[#64748B] mt-1", message));
    panel.appendChild(copy);
    const retry = makeEl("button", "rest-search-submit shrink-0", "Retry");
    retry.type = "button";
    retry.addEventListener("click", retryFn);
    panel.appendChild(retry);
    resultsGrid.appendChild(panel);
  }

  // --- Restaurant Card Builder (Large Photo + Clean White Info Section) ---

  function buildRestaurantCard(place) {
    const directionsUrl = getDirectionsUrl(place, "walking");
    const card = makeEl("article", "discovery-card");
    const distKm = distanceMeters(place) / 1000;
    const dataApi = window.NaviStudentData;
    const enrichment = dataApi
      ? dataApi.getRestaurantEnrichment(place.displayName)
      : null;
    const reasons = dataApi
      ? dataApi.getRecommendationReasons(place, distKm)
      : [];

    // 1. Photographic Top Section
    const media = makeEl("div", "discovery-card-media");
    const photo = Array.isArray(place.photos) ? place.photos[0] : null;
    const photoUrl =
      photo && typeof photo.getURI === "function"
        ? photo.getURI({ maxWidth: 720, maxHeight: 450 })
        : "";

    const mediaLink = document.createElement(directionsUrl ? "a" : "div");
    mediaLink.className = "discovery-card-media-link";
    if (directionsUrl) {
      mediaLink.href = directionsUrl;
      mediaLink.target = "_blank";
      mediaLink.rel = "noopener noreferrer";
      mediaLink.setAttribute(
        "aria-label",
        `Get walking directions to ${place.displayName || "restaurant"}`,
      );
    }

    if (photoUrl) {
      const img = makeEl("img", "discovery-card-image");
      img.src = photoUrl;
      img.alt = place.displayName || "Restaurant in Wrocław";
      img.loading = "lazy";
      mediaLink.appendChild(img);
    } else {
      const fallback = makeEl("div", "discovery-card-fallback");
      const icon = makeEl(
        "span",
        "material-symbols-outlined text-[40px]",
        "restaurant",
      );
      icon.setAttribute("aria-hidden", "true");
      fallback.appendChild(icon);
      mediaLink.appendChild(fallback);
    }
    media.appendChild(mediaLink);

    const topBar = makeEl("div", "discovery-card-top-bar");
    topBar.appendChild(
      makeEl(
        "span",
        "discovery-card-category",
        place.primaryTypeDisplayName || "Restaurant",
      ),
    );

    const isFav = favouriteIds.has(place.id);
    const favBtn = makeEl("button", "discovery-card-favourite");
    favBtn.type = "button";
    favBtn.setAttribute("aria-pressed", isFav ? "true" : "false");
    favBtn.setAttribute(
      "aria-label",
      isFav ? "Remove from saved places" : "Save place",
    );
    favBtn.appendChild(
      makeEl("span", "material-symbols-outlined text-[18px]", "favorite"),
    );
    favBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      if (favouriteIds.has(place.id)) {
        favouriteIds.delete(place.id);
        favBtn.setAttribute("aria-pressed", "false");
        favBtn.setAttribute("aria-label", "Save place");
      } else {
        favouriteIds.add(place.id);
        favBtn.setAttribute("aria-pressed", "true");
        favBtn.setAttribute("aria-label", "Remove from saved places");
      }
      saveFavourites();
    });
    topBar.appendChild(favBtn);
    media.appendChild(topBar);

    if (photoUrl) {
      const credit = makeEl("span", "discovery-card-credit");
      appendPhotoAttribution(credit, photo);
      media.appendChild(credit);
    }
    card.appendChild(media);

    // 2. Clean White Info Section Below
    const body = makeEl("div", "discovery-card-body");
    const top = makeEl("div", "space-y-2");

    const nameBtn = makeEl(
      "button",
      "discovery-card-title",
      place.displayName || "Unnamed restaurant",
    );
    nameBtn.type = "button";
    nameBtn.addEventListener("click", () => void showPlaceDetails(place));
    top.appendChild(nameBtn);

    const meta = makeEl("div", "discovery-card-meta");
    if (typeof place.rating === "number") {
      const ratingEl = makeEl("span", "discovery-card-rating");
      const star = makeEl("span", "material-symbols-outlined", "star");
      star.setAttribute("aria-hidden", "true");
      ratingEl.appendChild(star);
      const countText =
        typeof place.userRatingCount === "number"
          ? ` (${place.userRatingCount.toLocaleString()})`
          : "";
      ratingEl.appendChild(
        document.createTextNode(`${place.rating.toFixed(1)}${countText}`),
      );
      meta.appendChild(ratingEl);
    }

    if (typeof place.isOpen === "function") {
      const openNow = place.isOpen();
      if (openNow === true) {
        meta.appendChild(
          makeEl("span", "discovery-card-status is-open", "Open now"),
        );
      } else if (openNow === false) {
        meta.appendChild(
          makeEl("span", "discovery-card-status is-closed", "Closed"),
        );
      }
    }

    const priceStr = formatPrice(place.priceLevel);
    if (priceStr) {
      meta.appendChild(makeEl("span", "font-bold text-[#1F2937]", priceStr));
    }
    if (meta.childNodes.length) top.appendChild(meta);

    // Badges derived strictly from real data / verified reference
    const badges = makeEl("div", "discovery-card-badges");
    if (window.NaviBudgetFilter && budgetFilter) {
      const priceInfo = window.NaviBudgetFilter.resolvePlaceBudget(
        place,
        enrichment,
      );
      const bState = budgetFilter.getState();
      const bConf = budgetFilter.getConfig();
      if (
        priceInfo.known &&
        bState.maxBudget < bConf.max &&
        priceInfo.valuePln <= bState.maxBudget
      ) {
        badges.appendChild(
          makeEl(
            "span",
            "discovery-badge is-budget-match",
            `Within ${bState.maxBudget} PLN`,
          ),
        );
      }
      if (priceInfo.known) {
        badges.appendChild(
          makeEl(
            "span",
            "discovery-badge bg-slate-100 text-[#1F2937]",
            priceInfo.label,
          ),
        );
      }
    }
    if (reasons.length) {
      badges.appendChild(
        makeEl("span", "discovery-badge is-student", "Student Recommended"),
      );
    }
    if (
      enrichment &&
      Array.isArray(enrichment.discounts) &&
      enrichment.discounts.length
    ) {
      badges.appendChild(
        makeEl(
          "span",
          "discovery-badge is-discount",
          enrichment.discounts[0].title,
        ),
      );
    }
    if (
      enrichment &&
      Array.isArray(enrichment.dietary) &&
      enrichment.dietary.length
    ) {
      badges.appendChild(
        makeEl("span", "discovery-badge is-dietary", enrichment.dietary[0]),
      );
    }
    if (badges.childNodes.length) top.appendChild(badges);

    const distLabel = formatDistanceLabel(place);
    const addrText = [distLabel, place.formattedAddress]
      .filter(Boolean)
      .join(" · ");
    if (addrText) {
      top.appendChild(makeEl("p", "discovery-card-address", addrText));
    }
    body.appendChild(top);

    // Actions: View Details, Save Place, Get Directions
    const actions = makeEl("div", "discovery-card-actions");
    const viewBtn = makeEl(
      "button",
      "discovery-card-btn-secondary",
      "View Details",
    );
    viewBtn.type = "button";
    viewBtn.addEventListener("click", () => void showPlaceDetails(place));
    actions.appendChild(viewBtn);

    if (directionsUrl) {
      const dirLink = makeEl(
        "a",
        "discovery-card-btn-primary",
        "Get Directions",
      );
      dirLink.href = directionsUrl;
      dirLink.target = "_blank";
      dirLink.rel = "noopener noreferrer";
      actions.appendChild(dirLink);
    }
    body.appendChild(actions);
    card.appendChild(body);
    return card;
  }

  // --- Filtering & Rendering ---

  function applyCurrentFilterAndRender() {
    loadingGrid.hidden = true;
    let filtered = allLoadedPlaces.slice();

    if (activeFilterId === "open-now") {
      filtered = filtered.filter(
        (p) => typeof p.isOpen === "function" && p.isOpen() === true,
      );
    } else if (activeFilterId === "budget") {
      filtered = filtered.filter(
        (p) =>
          p.priceLevel === "PRICE_LEVEL_INEXPENSIVE" ||
          p.priceLevel === "PRICE_LEVEL_FREE",
      );
    } else if (activeFilterId === "top-rated") {
      filtered = filtered
        .filter((p) => typeof p.rating === "number" && p.rating >= 4.3)
        .sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (activeFilterId === "near-campus") {
      filtered = filtered
        .filter((p) => distanceMeters(p) <= 1200)
        .sort((a, b) => distanceMeters(a) - distanceMeters(b));
    }

    if (window.NaviBudgetFilter && budgetFilter) {
      const bState = budgetFilter.getState();
      const bConfig = budgetFilter.getConfig();
      const dataApi = window.NaviStudentData;
      filtered = filtered.filter((p) => {
        const enrichment = dataApi
          ? dataApi.getRestaurantEnrichment(p.displayName)
          : null;
        const pInfo = window.NaviBudgetFilter.resolvePlaceBudget(p, enrichment);
        return window.NaviBudgetFilter.matchesBudget(pInfo, bState, bConfig);
      });
      if (bState.sortLowestFirst) {
        filtered.sort((a, b) => {
          const ea = dataApi
            ? dataApi.getRestaurantEnrichment(a.displayName)
            : null;
          const eb = dataApi
            ? dataApi.getRestaurantEnrichment(b.displayName)
            : null;
          const pa = window.NaviBudgetFilter.resolvePlaceBudget(a, ea).valuePln;
          const pb = window.NaviBudgetFilter.resolvePlaceBudget(b, eb).valuePln;
          return pa - pb;
        });
      }
    }

    if (resultsCount) {
      resultsCount.textContent = `Showing ${filtered.length} restaurant${filtered.length === 1 ? "" : "s"}`;
    }

    if (!filtered.length) {
      const empty = makeEl(
        "div",
        "col-span-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2",
      );
      empty.appendChild(
        makeEl(
          "p",
          "text-base font-bold text-[#1F2937]",
          "No restaurants matched this filter",
        ),
      );
      empty.appendChild(
        makeEl(
          "p",
          "text-sm text-[#64748B]",
          "Try resetting the filter or searching for another dish or neighbourhood.",
        ),
      );
      const resetBtn = makeEl(
        "button",
        "rest-search-submit mx-auto mt-2",
        "Show all restaurants",
      );
      resetBtn.type = "button";
      resetBtn.addEventListener("click", () => {
        activeFilterId = "all";
        activeCuisineId = "";
        if (budgetFilter) budgetFilter.reset();
        updateCuisineButtons();
        updateFilterButtons();
        if (activeQuery) {
          clearSearch();
        } else {
          applyCurrentFilterAndRender();
        }
      });
      empty.appendChild(resetBtn);
      resultsGrid.replaceChildren(empty);
    } else {
      resultsGrid.replaceChildren(...filtered.map(buildRestaurantCard));
    }

    renderStudentHighlights();
  }

  function renderStudentHighlights() {
    if (!studentSection || !studentGrid) return;
    const highlights = allLoadedPlaces
      .filter(
        (p) =>
          p.priceLevel === "PRICE_LEVEL_INEXPENSIVE" ||
          p.priceLevel === "PRICE_LEVEL_FREE" ||
          (typeof p.rating === "number" && p.rating >= 4.5),
      )
      .slice(0, 3);

    if (!highlights.length) {
      studentSection.hidden = true;
      return;
    }

    studentGrid.replaceChildren(...highlights.map(buildRestaurantCard));
    studentSection.hidden = false;
  }

  // --- Cuisines & Filters UI ---

  function updateCuisineButtons() {
    if (!cuisinesContainer) return;
    cuisinesContainer
      .querySelectorAll("button[data-cuisine]")
      .forEach((btn) => {
        btn.setAttribute(
          "aria-pressed",
          btn.dataset.cuisine === activeCuisineId ? "true" : "false",
        );
      });
    if (resetCuisineBtn) resetCuisineBtn.hidden = !activeCuisineId;
  }

  function updateFilterButtons() {
    if (!filtersContainer) return;
    filtersContainer.querySelectorAll("button[data-filter]").forEach((btn) => {
      btn.setAttribute(
        "aria-pressed",
        btn.dataset.filter === activeFilterId ? "true" : "false",
      );
    });
  }

  function renderCuisinesAndFilters() {
    if (cuisinesContainer) {
      cuisinesContainer.replaceChildren();
      CUISINES.forEach((cuisine) => {
        const btn = makeEl("button", "rest-cuisine-btn");
        btn.type = "button";
        btn.dataset.cuisine = cuisine.id;
        btn.setAttribute("aria-pressed", "false");
        const circle = makeEl("span", "rest-cuisine-circle");
        if (cuisine.image) {
          const img = makeEl("img");
          img.src = cuisine.image;
          img.alt = cuisine.label;
          img.loading = "lazy";
          circle.appendChild(img);
        } else {
          const icon = makeEl(
            "span",
            "material-symbols-outlined text-[24px]",
            cuisine.icon,
          );
          icon.setAttribute("aria-hidden", "true");
          circle.appendChild(icon);
        }
        btn.appendChild(circle);
        btn.appendChild(makeEl("span", "rest-cuisine-label", cuisine.label));
        btn.addEventListener("click", () => {
          if (activeCuisineId === cuisine.id) {
            activeCuisineId = "";
            updateCuisineButtons();
            clearSearch();
            return;
          }
          activeCuisineId = cuisine.id;
          activeFilterId = "all";
          updateCuisineButtons();
          updateFilterButtons();
          if (autocomplete) autocomplete.value = cuisine.label;
          void startTextSearch(cuisine.query);
        });
        cuisinesContainer.appendChild(btn);
      });
    }

    if (resetCuisineBtn) {
      resetCuisineBtn.addEventListener("click", () => {
        activeCuisineId = "";
        updateCuisineButtons();
        clearSearch();
      });
    }

    if (filtersContainer) {
      filtersContainer.replaceChildren();
      FILTERS.forEach((filter) => {
        const btn = makeEl("button", "rest-filter-chip", filter.label);
        btn.type = "button";
        btn.dataset.filter = filter.id;
        btn.setAttribute(
          "aria-pressed",
          filter.id === activeFilterId ? "true" : "false",
        );
        btn.addEventListener("click", () => {
          activeFilterId = filter.id;
          updateFilterButtons();
          if (filter.query) {
            activeCuisineId = "";
            updateCuisineButtons();
            void startTextSearch(filter.query);
          } else {
            applyCurrentFilterAndRender();
          }
        });
        filtersContainer.appendChild(btn);
      });
    }
  }

  // --- 5-Tab Restaurant Details Drawer ---

  function ensureDrawerTabsBar() {
    let tabsBar = document.getElementById("rest-drawer-tabs");
    if (tabsBar) return tabsBar;
    tabsBar = makeEl("div", "rest-drawer-tabs");
    tabsBar.id = "rest-drawer-tabs";
    tabsBar.setAttribute("role", "tablist");
    DRAWER_TABS.forEach((tab) => {
      const btn = makeEl("button", "rest-drawer-tab", tab.label);
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.dataset.tab = tab.id;
      btn.setAttribute(
        "aria-selected",
        tab.id === activeDrawerTab ? "true" : "false",
      );
      btn.addEventListener("click", () => {
        activeDrawerTab = tab.id;
        renderActiveDrawerTab();
      });
      tabsBar.appendChild(btn);
    });
    const drawerHeader = detailsPanel.querySelector(".rest-drawer-header");
    if (drawerHeader) drawerHeader.after(tabsBar);
    return tabsBar;
  }

  function renderActiveDrawerTab() {
    const place = selectedPlace;
    if (!place) return;

    const tabsBar = ensureDrawerTabsBar();
    tabsBar.querySelectorAll('[role="tab"]').forEach((btn) => {
      btn.setAttribute(
        "aria-selected",
        btn.dataset.tab === activeDrawerTab ? "true" : "false",
      );
    });

    detailsElement.replaceChildren();
    const dataApi = window.NaviStudentData;
    const enrichment = dataApi
      ? dataApi.getRestaurantEnrichment(place.displayName)
      : null;
    const distKm = distanceMeters(place) / 1000;

    if (activeDrawerTab === "overview") {
      const wrap = makeEl("div", "space-y-4 text-sm text-[#1F2937]");
      const photo = Array.isArray(place.photos) ? place.photos[0] : null;
      if (photo && typeof photo.getURI === "function") {
        const img = makeEl("img", "w-full h-44 object-cover rounded-xl");
        img.src = photo.getURI({ maxWidth: 900, maxHeight: 500 });
        img.alt = place.displayName || "Restaurant photo";
        wrap.appendChild(img);
      }

      if (place.editorialSummary) {
        wrap.appendChild(
          makeEl(
            "p",
            "text-sm text-[#475569] leading-relaxed",
            place.editorialSummary,
          ),
        );
      }

      const reasons = dataApi
        ? dataApi.getRecommendationReasons(place, distKm)
        : [];
      if (reasons.length) {
        const recBox = makeEl(
          "div",
          "p-3.5 rounded-xl bg-[#FDE8E8]/60 border border-[#AC002B]/15 space-y-1.5",
        );
        recBox.appendChild(
          makeEl(
            "p",
            "text-xs font-extrabold uppercase tracking-wider text-[#AC002B]",
            "Why students pick this place",
          ),
        );
        const ul = makeEl(
          "ul",
          "list-disc pl-4 space-y-1 text-xs text-[#1F2937]",
        );
        reasons.forEach((r) => ul.appendChild(makeEl("li", "", r)));
        recBox.appendChild(ul);
        wrap.appendChild(recBox);
      }

      const infoList = makeEl(
        "div",
        "space-y-2 rounded-xl border border-slate-200 p-3.5",
      );
      infoList.appendChild(
        makeEl(
          "p",
          "text-xs text-[#64748B]",
          `Address: ${place.formattedAddress || "Unavailable"}`,
        ),
      );
      if (place.nationalPhoneNumber) {
        infoList.appendChild(
          makeEl(
            "p",
            "text-xs text-[#64748B]",
            `Phone: ${place.nationalPhoneNumber}`,
          ),
        );
      }
      const priceText = formatPrice(place.priceLevel);
      if (priceText) {
        infoList.appendChild(
          makeEl("p", "text-xs text-[#64748B]", `Price tier: ${priceText}`),
        );
      }
      const webUrl = safeUrl(place.websiteURI);
      if (webUrl) {
        const site = makeEl(
          "a",
          "inline-flex items-center gap-1 text-xs font-bold text-[#AC002B] hover:underline",
          "Visit official website",
        );
        site.href = webUrl;
        site.target = "_blank";
        site.rel = "noopener noreferrer";
        infoList.appendChild(site);
      }
      wrap.appendChild(infoList);

      const facilities = [];
      if (place.dineIn) facilities.push("Dine-in");
      if (place.takeout) facilities.push("Takeaway");
      if (place.delivery) facilities.push("Delivery");
      if (place.servesVegetarianFood) facilities.push("Vegetarian options");
      if (
        place.accessibilityOptions &&
        place.accessibilityOptions.wheelchairAccessibleEntrance
      ) {
        facilities.push("Step-free entrance");
      }
      if (facilities.length) {
        const facBox = makeEl("div", "flex flex-wrap gap-1.5");
        facilities.forEach((f) =>
          facBox.appendChild(
            makeEl(
              "span",
              "px-2.5 py-1 rounded-full bg-slate-100 text-xs font-semibold text-[#1F2937]",
              f,
            ),
          ),
        );
        wrap.appendChild(facBox);
      }

      const hours =
        place.regularOpeningHours &&
        Array.isArray(place.regularOpeningHours.weekdayDescriptions)
          ? place.regularOpeningHours.weekdayDescriptions
          : [];
      const hoursBox = makeEl(
        "div",
        "rounded-xl border border-slate-200 p-3.5 space-y-1",
      );
      hoursBox.appendChild(
        makeEl(
          "p",
          "text-xs font-bold text-[#1F2937]",
          "Opening Hours (Google Maps)",
        ),
      );
      if (hours.length) {
        hours.forEach((line) =>
          hoursBox.appendChild(makeEl("p", "text-xs text-[#64748B]", line)),
        );
      } else {
        hoursBox.appendChild(
          makeEl(
            "p",
            "text-xs text-[#64748B]",
            "Opening hours unavailable from Google Places.",
          ),
        );
      }
      wrap.appendChild(hoursBox);
      detailsElement.appendChild(wrap);
      return;
    }

    if (activeDrawerTab === "menu") {
      const wrap = makeEl("div", "space-y-3");
      if (
        enrichment &&
        Array.isArray(enrichment.menu) &&
        enrichment.menu.length
      ) {
        wrap.appendChild(
          makeEl(
            "p",
            "text-[11px] font-semibold text-[#64748B] bg-slate-100 px-3 py-1.5 rounded-lg",
            `${dataApi.DATA_META.label} · Last updated ${dataApi.DATA_META.lastUpdated}`,
          ),
        );
        enrichment.menu.forEach((item) => {
          const card = makeEl(
            "div",
            "p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-3",
          );
          const left = makeEl("div", "space-y-1");
          left.appendChild(
            makeEl("p", "text-sm font-bold text-[#1F2937]", item.name),
          );
          left.appendChild(
            makeEl("p", "text-xs text-[#64748B]", item.description),
          );
          if (item.dietary)
            left.appendChild(
              makeEl(
                "span",
                "inline-block text-[11px] font-bold text-[#047857] bg-[#ECFDF5] px-2 py-0.5 rounded-full",
                item.dietary,
              ),
            );
          card.appendChild(left);
          card.appendChild(
            makeEl(
              "span",
              "text-sm font-extrabold text-[#AC002B] shrink-0",
              item.price,
            ),
          );
          wrap.appendChild(card);
        });
      } else {
        const empty = makeEl(
          "div",
          "p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2",
        );
        empty.appendChild(
          makeEl(
            "p",
            "text-sm font-bold text-[#1F2937]",
            "Verified menu & prices unavailable",
          ),
        );
        empty.appendChild(
          makeEl(
            "p",
            "text-xs text-[#64748B]",
            "Google Places does not provide item-level restaurant menus. Check the restaurant website or Google Maps listing for current dishes and prices.",
          ),
        );
        const webUrl = safeUrl(place.websiteURI || place.googleMapsURI);
        if (webUrl) {
          const link = makeEl(
            "a",
            "discovery-card-btn-primary mt-2",
            "Check Official Website",
          );
          link.href = webUrl;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          empty.appendChild(link);
        }
        wrap.appendChild(empty);
      }
      detailsElement.appendChild(wrap);
      return;
    }

    if (activeDrawerTab === "reviews") {
      const wrap = makeEl("div", "space-y-5");

      // Google Reviews section
      const googleSection = makeEl("div", "space-y-2.5");
      googleSection.appendChild(
        makeEl(
          "h4",
          "text-xs font-extrabold uppercase tracking-wider text-[#64748B]",
          "Google Maps Reviews",
        ),
      );
      const gReviews = Array.isArray(place.reviews)
        ? place.reviews.slice(0, 4)
        : [];
      if (gReviews.length) {
        gReviews.forEach((rev) => {
          const item = makeEl(
            "div",
            "p-3 rounded-xl border border-slate-200 space-y-1",
          );
          const author =
            rev.authorAttribution && rev.authorAttribution.displayName
              ? rev.authorAttribution.displayName
              : "Google User";
          const rating =
            typeof rev.rating === "number" ? `★ ${rev.rating.toFixed(1)}` : "";
          item.appendChild(
            makeEl(
              "p",
              "text-xs font-bold text-[#1F2937]",
              `${author} ${rating ? `· ${rating}` : ""}`,
            ),
          );
          if (rev.text)
            item.appendChild(
              makeEl("p", "text-xs text-[#475569] leading-relaxed", rev.text),
            );
          googleSection.appendChild(item);
        });
      } else {
        googleSection.appendChild(
          makeEl(
            "p",
            "text-xs text-[#64748B]",
            "No individual Google review snippets returned for this restaurant.",
          ),
        );
      }
      wrap.appendChild(googleSection);

      // Student Reviews section + Submit Form
      const studentSectionBox = makeEl(
        "div",
        "space-y-3 pt-3 border-t border-slate-200",
      );
      studentSectionBox.appendChild(
        makeEl(
          "h4",
          "text-xs font-extrabold uppercase tracking-wider text-[#AC002B]",
          "PWr Student Reviews",
        ),
      );
      const summary = dataApi ? dataApi.computeStudentSummary(place.id) : null;
      if (summary) {
        const sumCard = makeEl(
          "div",
          "p-3 rounded-xl bg-[#FDE8E8]/50 border border-[#AC002B]/15 text-xs grid grid-cols-2 gap-1.5",
        );
        sumCard.appendChild(
          makeEl(
            "span",
            "font-bold text-[#1F2937]",
            `Overall: ${summary.overall.toFixed(1)}/5 (${summary.count})`,
          ),
        );
        sumCard.appendChild(
          makeEl(
            "span",
            "text-[#475569]",
            `Affordability: ${summary.affordability.toFixed(1)}/5`,
          ),
        );
        sumCard.appendChild(
          makeEl(
            "span",
            "text-[#475569]",
            `Quality: ${summary.quality.toFixed(1)}/5`,
          ),
        );
        sumCard.appendChild(
          makeEl(
            "span",
            "text-[#475569]",
            `English-friendly: ${summary.englishFriendly.toFixed(1)}/5`,
          ),
        );
        studentSectionBox.appendChild(sumCard);
      }

      const sReviews = dataApi ? dataApi.getStudentReviews(place.id) : [];
      if (sReviews.length) {
        sReviews.forEach((r) => {
          const card = makeEl(
            "div",
            "p-3 rounded-xl border border-slate-200 space-y-1",
          );
          card.appendChild(
            makeEl(
              "p",
              "text-xs font-bold text-[#1F2937]",
              `${r.author} · Overall ${r.overall}/5`,
            ),
          );
          if (r.comment)
            card.appendChild(makeEl("p", "text-xs text-[#475569]", r.comment));
          studentSectionBox.appendChild(card);
        });
      } else {
        studentSectionBox.appendChild(
          makeEl(
            "p",
            "text-xs text-[#64748B]",
            "No student reviews yet. Be the first PWr student to review this spot!",
          ),
        );
      }

      if (dataApi) {
        const form = makeEl(
          "form",
          "p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5",
        );
        form.appendChild(
          makeEl(
            "p",
            "text-xs font-bold text-[#1F2937]",
            "Add a Student Review",
          ),
        );

        const makeSelect = (labelText, name) => {
          const row = makeEl(
            "label",
            "flex items-center justify-between gap-2 text-xs text-[#475569]",
          );
          row.appendChild(document.createTextNode(labelText));
          const sel = makeEl(
            "select",
            "rounded-lg border-slate-300 text-xs py-1 px-2",
          );
          sel.name = name;
          [5, 4, 3, 2, 1].forEach((n) => {
            const opt = makeEl("option", "", `${n} ★`);
            opt.value = String(n);
            sel.appendChild(opt);
          });
          row.appendChild(sel);
          return row;
        };

        form.appendChild(makeSelect("Overall experience", "overall"));
        form.appendChild(makeSelect("Affordability", "affordability"));
        form.appendChild(makeSelect("Quality", "quality"));
        form.appendChild(makeSelect("Accessibility", "accessibility"));
        form.appendChild(
          makeSelect("English-friendly service", "englishFriendly"),
        );

        const commentInput = makeEl(
          "textarea",
          "w-full rounded-lg border-slate-300 text-xs p-2",
        );
        commentInput.name = "comment";
        commentInput.rows = 2;
        commentInput.placeholder =
          "Share tips for fellow students (portions, queue time, English menu)...";
        form.appendChild(commentInput);

        const submitBtn = makeEl(
          "button",
          "discovery-card-btn-primary",
          "Submit Student Review",
        );
        submitBtn.type = "submit";
        form.appendChild(submitBtn);

        form.addEventListener("submit", async (event) => {
          event.preventDefault();
          const fd = new FormData(form);
          await dataApi.addStudentReview(place.id, {
            overall: fd.get("overall"),
            affordability: fd.get("affordability"),
            quality: fd.get("quality"),
            accessibility: fd.get("accessibility"),
            englishFriendly: fd.get("englishFriendly"),
            comment: fd.get("comment"),
          });
          renderActiveDrawerTab();
        });
        studentSectionBox.appendChild(form);
      }

      wrap.appendChild(studentSectionBox);
      detailsElement.appendChild(wrap);
      return;
    }

    if (activeDrawerTab === "discounts") {
      const wrap = makeEl("div", "space-y-3");
      if (
        enrichment &&
        Array.isArray(enrichment.discounts) &&
        enrichment.discounts.length
      ) {
        enrichment.discounts.forEach((d) => {
          const card = makeEl(
            "div",
            "p-4 rounded-xl border border-[#AC002B]/20 bg-[#FDE8E8]/40 space-y-1.5",
          );
          card.appendChild(
            makeEl("p", "text-sm font-bold text-[#AC002B]", d.title),
          );
          card.appendChild(
            makeEl("p", "text-xs text-[#1F2937]", d.description),
          );
          card.appendChild(
            makeEl(
              "p",
              "text-xs text-[#64748B]",
              `Eligibility: ${d.eligibility} · Valid: ${d.expires}`,
            ),
          );
          card.appendChild(
            makeEl(
              "p",
              "text-xs font-semibold text-[#1F2937]",
              `How to redeem: ${d.howToRedeem}`,
            ),
          );
          wrap.appendChild(card);
        });
      } else {
        const empty = makeEl(
          "div",
          "p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2",
        );
        empty.appendChild(
          makeEl(
            "p",
            "text-sm font-bold text-[#1F2937]",
            "No verified student discount on record",
          ),
        );
        empty.appendChild(
          makeEl(
            "p",
            "text-xs text-[#64748B]",
            "Ask at the counter with your PWr Legitymacja or browse verified offers in Student Deals.",
          ),
        );
        const dealsLink = makeEl(
          "a",
          "discovery-card-btn-primary mt-1",
          "Browse Student Deals",
        );
        dealsLink.href = "deals%20screen.html";
        empty.appendChild(dealsLink);
        wrap.appendChild(empty);
      }
      detailsElement.appendChild(wrap);
      return;
    }

    if (activeDrawerTab === "directions") {
      const wrap = makeEl("div", "space-y-3");
      const distLabel = formatDistanceLabel(place);
      if (distLabel) {
        wrap.appendChild(
          makeEl("p", "text-sm font-bold text-[#1F2937]", distLabel),
        );
      }
      wrap.appendChild(
        makeEl(
          "p",
          "text-xs text-[#64748B]",
          place.formattedAddress || "Wrocław, Poland",
        ),
      );

      const modes = [
        {
          mode: "walking",
          label: "Walking Directions",
          icon: "directions_walk",
        },
        {
          mode: "transit",
          label: "Public Transit (MPK Tram / Bus)",
          icon: "directions_transit",
        },
        { mode: "bicycling", label: "Cycling Route", icon: "directions_bike" },
        {
          mode: "driving",
          label: "Driving Directions",
          icon: "directions_car",
        },
      ];
      modes.forEach((m) => {
        const a = makeEl(
          "a",
          "flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:bg-[#FDE8E8] hover:border-[#AC002B]/30 no-underline text-[#1F2937] transition-colors",
        );
        a.href = getDirectionsUrl(place, m.mode);
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        const left = makeEl(
          "span",
          "flex items-center gap-2.5 text-sm font-bold",
        );
        left.appendChild(
          makeEl(
            "span",
            "material-symbols-outlined text-[20px] text-[#AC002B]",
            m.icon,
          ),
        );
        left.appendChild(document.createTextNode(m.label));
        a.appendChild(left);
        a.appendChild(
          makeEl(
            "span",
            "material-symbols-outlined text-[18px] text-[#64748B]",
            "north_east",
          ),
        );
        wrap.appendChild(a);
      });
      detailsElement.appendChild(wrap);
    }
  }

  async function showPlaceDetails(place) {
    if (!place || !place.id) return;
    selectedPlace = detailsCache.get(place.id) || place;
    activeDrawerTab = "overview";
    if (drawerTitle)
      drawerTitle.textContent =
        selectedPlace.displayName || "Restaurant details";
    if (detailsBackdrop) detailsBackdrop.hidden = false;
    detailsPanel.hidden = false;
    document.body.style.overflow = "hidden";

    const dirUrl = getDirectionsUrl(selectedPlace, "walking");
    if (directionsLink) {
      if (dirUrl) {
        directionsLink.href = dirUrl;
        directionsLink.hidden = false;
      } else {
        directionsLink.hidden = true;
      }
    }

    renderActiveDrawerTab();

    if (
      !detailsCache.has(place.id) &&
      placesLibrary &&
      typeof placesLibrary.Place === "function"
    ) {
      try {
        const target =
          typeof place.fetchFields === "function"
            ? place
            : new placesLibrary.Place({ id: place.id });
        await target.fetchFields({ fields: DETAIL_FIELDS });
        detailsCache.set(place.id, target);
        if (selectedPlace && selectedPlace.id === place.id) {
          selectedPlace = target;
          renderActiveDrawerTab();
        }
      } catch (error) {
        logPlacesError("Extended restaurant details", error);
      }
    }
  }

  function closePlaceDetails() {
    detailsPanel.hidden = true;
    if (detailsBackdrop) detailsBackdrop.hidden = true;
    document.body.style.overflow = "";
    selectedPlace = null;
  }

  // --- Google Places API Searches ---

  async function startNearbySearch() {
    activeQuery = "";
    if (clearButton) clearButton.hidden = true;
    renderSkeletons("Loading nearby restaurants…");

    try {
      const lib =
        placesLibrary || (await window.NaviMapsLoader.loadPlacesLibrary());
      placesLibrary = lib;
      const { places } = await lib.Place.searchNearby({
        fields: PLACE_FIELDS,
        includedPrimaryTypes: PRIMARY_FOOD_TYPES,
        locationRestriction: { center: CAMPUS, radius: NEARBY_RADIUS_METERS },
        maxResultCount: RESULT_LIMIT,
        rankPreference: "POPULARITY",
      });

      allLoadedPlaces = (Array.isArray(places) ? places : []).filter(
        isFoodEstablishment,
      );
      applyCurrentFilterAndRender();
    } catch (error) {
      logPlacesError("Nearby restaurant search", error);
      renderError(
        "Nearby restaurant listings could not be loaded. Check Maps API enablement and retry.",
        () => void startNearbySearch(),
      );
    }
  }

  function buildTextQuery(query) {
    return /wroc(?:ław|law)/i.test(query) ? query : `${query}, Wrocław, Poland`;
  }

  async function startTextSearch(query) {
    const cleaned = String(query || "").trim();
    if (!cleaned) return;
    activeQuery = cleaned;
    if (clearButton) clearButton.hidden = false;
    renderSkeletons("Searching Google Maps…");

    try {
      const lib =
        placesLibrary || (await window.NaviMapsLoader.loadPlacesLibrary());
      placesLibrary = lib;
      const { places } = await lib.Place.searchByText({
        fields: PLACE_FIELDS,
        textQuery: buildTextQuery(cleaned),
        locationBias: { center: CAMPUS, radius: 7000 },
        maxResultCount: RESULT_LIMIT,
      });

      allLoadedPlaces = (Array.isArray(places) ? places : []).filter(
        isFoodEstablishment,
      );
      applyCurrentFilterAndRender();
    } catch (error) {
      logPlacesError("Restaurant text search", error);
      renderError(
        "Google Places could not complete this search. Please retry.",
        () => void startTextSearch(cleaned),
      );
    }
  }

  function clearSearch() {
    if (autocomplete) autocomplete.value = "";
    activeQuery = "";
    activeCuisineId = "";
    activeFilterId = "all";
    updateCuisineButtons();
    updateFilterButtons();
    if (clearButton) clearButton.hidden = true;
    void startNearbySearch();
  }

  function createSearchControls(lib) {
    if (typeof lib.PlaceAutocompleteElement !== "function") {
      throw new Error(
        "Places library did not expose PlaceAutocompleteElement.",
      );
    }

    autocomplete = new lib.PlaceAutocompleteElement({
      placeholder: "Search restaurants, dishes or locations...",
      includedPrimaryTypes: AUTOCOMPLETE_TYPES,
      includedRegionCodes: ["pl"],
      locationBias: { center: CAMPUS, radius: 8000 },
      noClearButton: true,
      noInputIcon: true,
      requestedLanguage: "en",
      requestedRegion: "PL",
    });
    autocomplete.id = "placeSearchInput";
    autocomplete.className = "restaurant-place-autocomplete";
    autocomplete.setAttribute(
      "aria-label",
      "Search restaurants, dishes or locations",
    );

    if (fallbackInput) {
      fallbackInput.replaceWith(autocomplete);
    } else {
      searchSlot.replaceChildren(autocomplete);
    }

    if (clearButton) clearButton.addEventListener("click", clearSearch);
    if (submitButton) {
      submitButton.addEventListener("click", () => {
        const query = String(autocomplete.value || "").trim();
        if (query) void startTextSearch(query);
      });
    }

    autocomplete.addEventListener("gmp-select", (event) => {
      const query =
        event.placePrediction && event.placePrediction.text
          ? event.placePrediction.text.toString().trim()
          : "";
      if (query) {
        autocomplete.value = query;
        void startTextSearch(query);
      }
    });

    autocomplete.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      window.setTimeout(() => {
        const query = String(autocomplete.value || "").trim();
        if (query && query !== activeQuery) void startTextSearch(query);
      }, 0);
    });

    autocomplete.addEventListener("gmp-error", (event) => {
      logPlacesError("Autocomplete suggestions", event);
    });
  }

  // --- Event Listeners & Bootstrap ---

  if (detailsClose) detailsClose.addEventListener("click", closePlaceDetails);
  if (detailsBackdrop)
    detailsBackdrop.addEventListener("click", closePlaceDetails);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !detailsPanel.hidden) closePlaceDetails();
  });

  window.addEventListener("navi-restaurant-select", (event) => {
    const place = event.detail && event.detail.place;
    if (place && place.id) void showPlaceDetails(place);
  });

  window.addEventListener("navi-maps-auth-failure", () => {
    renderError(
      "Google Maps could not authenticate this request. Check API enablement and key restrictions.",
      () =>
        activeQuery
          ? void startTextSearch(activeQuery)
          : void startNearbySearch(),
    );
  });

  setupSidebarDrawer();
  renderCuisinesAndFilters();
  if (window.NaviBudgetFilter) {
    budgetFilter = window.NaviBudgetFilter.create({
      screen: "restaurants",
      container: "restaurant-budget-filter",
      onChange: () => applyCurrentFilterAndRender(),
    });
  }
  renderSkeletons("Loading nearby restaurants…");

  void (async () => {
    try {
      placesLibrary = await window.NaviMapsLoader.loadPlacesLibrary();
      await customElements.whenDefined("gmp-place-autocomplete");
      createSearchControls(placesLibrary);

      const initialQuery = (
        new URLSearchParams(window.location.search).get("q") || ""
      ).trim();
      if (initialQuery) {
        if (autocomplete) autocomplete.value = initialQuery;
        await startTextSearch(initialQuery);
      } else {
        await startNearbySearch();
      }
    } catch (error) {
      logPlacesError("Places initialization", error);
      renderError(
        "Restaurant listings could not be initialized. Check Maps JavaScript API and Places API settings, then retry.",
        () => void startNearbySearch(),
      );
    }
  })();
})();
