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
    "currentOpeningHours",
    "regularOpeningHours",
    "utcOffsetMinutes",
    "priceLevel",
    "priceRange",
    "businessStatus",
    "servesVegetarianFood",
  ];

  const DETAIL_FIELDS = [
    ...PLACE_FIELDS,
    "editorialSummary",
    "nationalPhoneNumber",
    "websiteURI",
    "googleMapsURI",
    "accessibilityOptions",
    "paymentOptions",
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
  const mainContent = document.getElementById("restaurant-main-content");
  const detailsPage = document.getElementById("restaurant-details-page");
  const detailsLoading = document.getElementById("restaurant-details-loading");
  const detailsNotFound = document.getElementById(
    "restaurant-details-not-found",
  );
  const detailsErrorMessage = document.getElementById(
    "restaurant-details-error-message",
  );
  const detailsContent = document.getElementById("restaurant-details-content");
  const detailsElement = document.getElementById("restaurant-place-details");
  const detailsBack = document.getElementById("restaurant-details-back");
  const detailsTabs = document.getElementById("rest-details-tabs");
  const detailsPhoto = document.getElementById("rest-details-photo");
  const detailsPhotoPlaceholder = document.getElementById(
    "rest-details-photo-placeholder",
  );
  const detailsPhotoAttributions = document.getElementById(
    "rest-details-photo-attributions",
  );
  const detailsFavouriteButton = document.getElementById(
    "rest-details-favorite",
  );
  const detailsDirections = document.getElementById("rest-details-directions");
  const mapsApiKey = String(window.GOOGLE_MAPS_API_KEY || "").trim();

  if (
    !searchSlot ||
    !loadingGrid ||
    !resultsGrid ||
    !mainContent ||
    !detailsPage ||
    !detailsElement ||
    !detailsTabs ||
    !detailsBack
  ) {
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
  let activeDetailsTab = "overview";
  let activeMenuCategory = "All";
  const detailsCache = new Map();
  let listingScrollPosition = 0;
  let detailsOpenedFromListing = false;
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

  function updateRecommendationPlaces() {
    const recommendations = window.NaviRestaurantRecommendations;
    if (!recommendations) {
      console.error(
        "[RestaurantSearch] Restaurant recommendation components are unavailable.",
      );
      return;
    }
    recommendations.setPlaces(allLoadedPlaces, {
      distanceMeters,
      formatDistanceLabel,
      getDirectionsUrl,
      appendPhotoAttribution,
      savedPlaceIds: Array.from(favouriteIds),
      onViewDetails(place) {
        navigateToPlaceDetails(place);
      },
      onToggleFavourite(place) {
        if (favouriteIds.has(place.id)) {
          favouriteIds.delete(place.id);
        } else {
          favouriteIds.add(place.id);
        }
        saveFavourites();
      },
      onSavedChange: updateRecommendationPlaces,
    });
  }

  function deduplicatePlacesById(places) {
    const seen = new Set();
    return places.filter((place) => {
      if (!place || !isFoodEstablishment(place)) return false;
      if (typeof place.id !== "string" || !place.id) return true;
      if (seen.has(place.id)) return false;
      seen.add(place.id);
      return true;
    });
  }

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function renderLucideIcons(root) {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons({ root });
    }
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
    if (window.NaviRestaurantRecommendations) {
      window.NaviRestaurantRecommendations.setLoading();
    }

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
    if (window.NaviRestaurantRecommendations) {
      window.NaviRestaurantRecommendations.setError(message);
    }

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
    const demoData = window.NaviRestaurantCardDemoData;
    const demoDetails =
      demoData && typeof demoData.getDetails === "function"
        ? demoData.getDetails(place)
        : null;
    if (window.NaviPlaceCard && typeof window.NaviPlaceCard.buildPlaceCard === "function") {
      return window.NaviPlaceCard.buildPlaceCard(place, {
        categoryFallback: "Restaurant",
        fallbackIcon: "restaurant",
        directionsUrl,
        isFavourite: favouriteIds.has(place.id),
        onToggleFavourite: (p) => {
          if (favouriteIds.has(p.id)) {
            favouriteIds.delete(p.id);
            saveFavourites();
            updateRecommendationPlaces();
            return false;
          }
          favouriteIds.add(p.id);
          saveFavourites();
          updateRecommendationPlaces();
          return true;
        },
        onViewDetails: navigateToPlaceDetails,
        appendAttribution: appendPhotoAttribution,
        contextType: "restaurant",
        lazyEnrich: true,
        demoDetails,
      });
    }

    const card = makeEl("article", "discovery-card");
    const dataApi = window.NaviStudentData;
    const enrichment = dataApi
      ? dataApi.getRestaurantEnrichment(place.displayName)
      : null;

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
      updateRecommendationPlaces();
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
    nameBtn.addEventListener("click", () => navigateToPlaceDetails(place));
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

    const openNow =
      place.currentOpeningHours &&
      typeof place.currentOpeningHours.openNow === "boolean"
        ? place.currentOpeningHours.openNow
        : null;
    if (openNow === true) {
      meta.appendChild(
        makeEl("span", "discovery-card-status is-open", "Open now"),
      );
    } else if (openNow === false) {
      meta.appendChild(
        makeEl("span", "discovery-card-status is-closed", "Closed"),
      );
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
    if (demoDetails && demoDetails.offer) {
      badges.appendChild(
        makeEl(
          "span",
          "discovery-badge is-discount",
          demoDetails.offer,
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
    viewBtn.addEventListener("click", () => navigateToPlaceDetails(place));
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
        (p) =>
          p.currentOpeningHours &&
          p.currentOpeningHours.openNow === true,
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

    const prototypeDisclosure = document.getElementById(
      "restaurant-prototype-disclosure",
    );
    if (prototypeDisclosure) {
      prototypeDisclosure.hidden = !filtered.some((place) => {
        const details = getDemoRestaurantDetails(place);
        return Boolean(details && details.isPrototypeMode);
      });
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
      renderLucideIcons(resultsGrid);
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
    renderLucideIcons(studentGrid);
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

  // --- Restaurant Details Page ---

  function getDemoRestaurantDetails(place) {
    const data = window.NaviRestaurantCardDemoData;
    return data && typeof data.getDetails === "function"
      ? data.getDetails(place)
      : null;
  }

  function renderDetailsHeader(place, demoDetails) {
    const setText = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value || "";
    };
    const prototypeDisclosure = document.getElementById(
      "rest-details-prototype-disclosure",
    );
    if (prototypeDisclosure) {
      prototypeDisclosure.hidden = !(
        demoDetails && demoDetails.isPrototypeMode
      );
    }
    const category =
      place.primaryTypeDisplayName ||
      place.primaryType ||
      (demoDetails && demoDetails.category) ||
      "";
    setText("restaurant-details-name", place.displayName || "Restaurant");
    setText("rest-details-category", category);
    setText(
      "rest-details-rating",
      typeof place.rating === "number"
        ? `★ ${place.rating.toFixed(1)} · ${Number(place.userRatingCount || 0).toLocaleString()} Google reviews`
        : "Google rating unavailable",
    );
    setText("rest-details-address", place.formattedAddress || "Address unavailable");

    const distance = formatDistanceLabel(place);
    setText("rest-details-walk", distance ? `${distance} · distance estimate` : "");

    const route = demoDetails && demoDetails.transport;
    const routeParts = [];
    if (route && Number.isFinite(route.walkingMinutes)) {
      routeParts.push(`${route.walkingMinutes} min walk`);
    }
    if (route && route.transit) {
      const transit = route.transit;
      const mode = transit.mode === "tram" ? "Tram" : "Bus";
      const lines = Array.isArray(transit.lines) ? transit.lines.join(", ") : "";
      const routeKind = transit.kind === "transfer" ? "Transfer" : "Direct";
      routeParts.push(
        `${routeKind} ${mode}${lines ? ` ${lines}` : ""}${transit.durationMinutes ? ` · ${transit.durationMinutes} min` : ""}`,
      );
    }
    setText(
      "rest-details-route",
      routeParts.length ? `Route estimate · ${routeParts.join(" · ")}` : "",
    );

    const liveHours = place.currentOpeningHours;
    const hoursText =
      liveHours && typeof liveHours.openNow === "boolean"
        ? liveHours.openNow
          ? "Currently open · Google Maps"
          : "Currently closed · Google Maps"
        : place.regularOpeningHours &&
            Array.isArray(place.regularOpeningHours.weekdayDescriptions) &&
            place.regularOpeningHours.weekdayDescriptions.length
          ? "Opening hours · Google Maps"
          : "";
    setText(
      "rest-details-hours",
      hoursText ||
        (demoDetails && demoDetails.openingHours
          ? `Estimated hours · ${demoDetails.openingHours.label}`
          : "Opening status unavailable"),
    );

    const livePrice = formatPrice(place.priceLevel);
    setText(
      "rest-details-price",
      livePrice
        ? `Google price tier · ${livePrice}`
        : demoDetails && demoDetails.averagePrice
          ? `Average meal estimate · ${demoDetails.averagePrice}`
          : "Price information unavailable",
    );

    if (detailsDirections) {
      const directionsUrl = getDirectionsUrl(place, "walking");
      detailsDirections.href = directionsUrl || "#";
      detailsDirections.hidden = !directionsUrl;
    }

    const saved = favouriteIds.has(place.id);
    if (detailsFavouriteButton) {
      detailsFavouriteButton.setAttribute("aria-pressed", String(saved));
      detailsFavouriteButton.setAttribute(
        "aria-label",
        saved ? "Remove saved restaurant" : "Save restaurant",
      );
      detailsFavouriteButton.classList.toggle("is-saved", saved);
    }

    const photo = Array.isArray(place.photos) ? place.photos[0] : null;
    if (photo && typeof photo.getURI === "function" && detailsPhoto) {
      detailsPhoto.hidden = false;
      detailsPhoto.alt = `${place.displayName || "Restaurant"} on Google Maps`;
      detailsPhoto.onerror = () => {
        detailsPhoto.hidden = true;
        if (detailsPhotoPlaceholder) detailsPhotoPlaceholder.hidden = false;
        if (detailsPhotoAttributions) detailsPhotoAttributions.replaceChildren();
      };
      detailsPhoto.src = photo.getURI({ maxWidth: 1400, maxHeight: 800 });
      if (detailsPhotoPlaceholder) detailsPhotoPlaceholder.hidden = true;
      if (detailsPhotoAttributions) {
        appendPhotoAttribution(detailsPhotoAttributions, photo);
      }
    } else {
      if (detailsPhoto) {
        detailsPhoto.removeAttribute("src");
        detailsPhoto.hidden = true;
      }
      if (detailsPhotoPlaceholder) detailsPhotoPlaceholder.hidden = false;
      if (detailsPhotoAttributions) detailsPhotoAttributions.replaceChildren();
    }
    renderLucideIcons(detailsPage);
  }

  function renderMenuTab(demoDetails) {
    const wrap = makeEl("div", "rest-menu-tab");
    const menu = demoDetails && Array.isArray(demoDetails.menu)
      ? demoDetails.menu.filter(
          (group) => group && Array.isArray(group.items) && group.items.length,
        )
      : [];
    if (!menu.length) {
      wrap.appendChild(
        makeEl(
          "p",
          "rest-details-status",
          "A sample menu is not available for this restaurant.",
        ),
      );
      detailsElement.appendChild(wrap);
      return;
    }

    const categories = ["All", ...menu.map((group) => group.category)];
    const filterBar = makeEl("div", "rest-menu-filters");
    filterBar.setAttribute("role", "group");
    filterBar.setAttribute("aria-label", "Filter menu categories");
    categories.forEach((category) => {
      const button = makeEl("button", "rest-menu-filter", category);
      button.type = "button";
      button.setAttribute(
        "aria-pressed",
        String(activeMenuCategory === category),
      );
      button.addEventListener("click", () => {
        activeMenuCategory = category;
        renderActiveDrawerTab();
      });
      filterBar.appendChild(button);
    });
    wrap.appendChild(filterBar);

    const grid = makeEl("div", "rest-menu-grid");
    const groups = menu.filter(
      (group) =>
        activeMenuCategory === "All" || group.category === activeMenuCategory,
    );
    groups.forEach((group) => {
      group.items.forEach((item) => {
        const card = makeEl("article", "rest-menu-card");
        const image = makeEl("img", "rest-menu-image");
        image.src = item.image || demoDetails.imageFallback;
        image.alt = `Illustrative photo for ${item.name}`;
        image.loading = "lazy";
        image.onerror = () => {
          image.replaceWith(
            makeEl(
              "span",
              "rest-menu-image-fallback",
              "Food photo unavailable",
            ),
          );
        };
        card.appendChild(image);
        const copy = makeEl("div", "rest-menu-card-copy");
        copy.appendChild(makeEl("span", "rest-menu-card-category", group.category));
        copy.appendChild(makeEl("h3", "", item.name));
        copy.appendChild(makeEl("p", "", item.description));
        const price = makeEl(
          "p",
          "rest-menu-card-price",
          `${item.pricePln} PLN`,
        );
        copy.appendChild(price);
        card.appendChild(copy);
        grid.appendChild(card);
      });
    });
    wrap.appendChild(grid);
    detailsElement.appendChild(wrap);
  }

  function getDetailsTabs() {
    return detailsTabs;
  }

  function renderActiveDrawerTab() {
    const place = selectedPlace;
    if (!place) return;

    const tabsBar = getDetailsTabs();
    tabsBar.querySelectorAll('[role="tab"]').forEach((btn) => {
      btn.setAttribute(
        "aria-selected",
        btn.dataset.tab === activeDetailsTab ? "true" : "false",
      );
    });
    const activeTab = tabsBar.querySelector(
      `[data-tab="${activeDetailsTab}"]`,
    );
    if (activeTab) {
      detailsElement.setAttribute("aria-labelledby", activeTab.id);
    }

    detailsElement.replaceChildren();
    const dataApi = window.NaviStudentData;
    const demoDetails = getDemoRestaurantDetails(place);
    renderDetailsHeader(place, demoDetails);

    if (activeDetailsTab === "overview") {
      const wrap = makeEl("div", "rest-overview-grid");
      const description = makeEl("section", "rest-info-card rest-info-wide");
      description.appendChild(makeEl("h2", "", "About this restaurant"));
      description.appendChild(
        makeEl(
          "p",
          "",
          place.editorialSummary ||
            "Google Places has not provided an editorial description for this restaurant.",
        ),
      );
      if (place.editorialSummary) {
        description.appendChild(
          makeEl("span", "rest-data-source", "Google Places"),
        );
      }
      wrap.appendChild(description);

      const recommendationCard = makeEl(
        "section",
        "rest-info-card rest-recommendation-info-card",
      );
      const recommendationTitle = makeEl("h2", "", "Why we recommend it");
      recommendationTitle.prepend(makeLucideIcon("award", "military_tech"));
      recommendationCard.appendChild(recommendationTitle);
      if (demoDetails && demoDetails.recommendations.length) {
        const demoList = makeEl(
          "ul",
          "rest-info-list rest-recommendation-list",
        );
        demoDetails.recommendations.slice(0, 3).forEach((reason) => {
          const item = makeEl("li", "rest-recommendation-item");
          const check = makeEl("span", "navi-recommendation-check");
          check.appendChild(makeLucideIcon("check", "check"));
          item.appendChild(check);
          item.appendChild(makeEl("span", "", reason));
          demoList.appendChild(item);
        });
        recommendationCard.appendChild(demoList);
      }
      wrap.appendChild(recommendationCard);

      const budgetCard = makeEl("section", "rest-info-card");
      budgetCard.appendChild(makeEl("h2", "", "Student budget compatibility"));
      const budget =
        window.NaviRestaurantRecommendations &&
        typeof window.NaviRestaurantRecommendations.getMealBudget === "function"
          ? window.NaviRestaurantRecommendations.getMealBudget()
          : null;
      const priceNumbers =
        demoDetails && demoDetails.averagePrice
          ? String(demoDetails.averagePrice).match(/\d+(?:[.,]\d+)?/g)
          : null;
      if (Number.isFinite(budget) && priceNumbers && priceNumbers.length) {
        const low = Number(priceNumbers[0].replace(",", "."));
        const high = Number(
          priceNumbers[priceNumbers.length - 1].replace(",", "."),
        );
        const comparison =
          high <= budget
            ? "The meal estimate is within your saved budget."
            : low <= budget
              ? "Some meals may fit your saved budget."
              : "The meal estimate is above your saved budget.";
        budgetCard.appendChild(makeEl("p", "", comparison));
        budgetCard.appendChild(
          makeEl("span", "rest-data-source", `Saved budget: ${budget} PLN`),
        );
      } else {
        budgetCard.appendChild(
          makeEl(
            "p",
            "",
            "Add a meal budget to your food preferences to check compatibility. Current meal prices are not verified here.",
          ),
        );
      }
      wrap.appendChild(budgetCard);

      const cuisineCard = makeEl("section", "rest-info-card");
      cuisineCard.appendChild(makeEl("h2", "", "Cuisine"));
      cuisineCard.appendChild(
        makeEl(
          "p",
          "",
          place.primaryTypeDisplayName ||
            (demoDetails ? demoDetails.cuisine.replace(/([A-Z])/g, " $1") : "") ||
            "Cuisine information unavailable.",
        ),
      );
      wrap.appendChild(cuisineCard);

      const listCard = (title, items, sourceLabel) => {
        const card = makeEl("section", "rest-info-card");
        card.appendChild(makeEl("h2", "", title));
        if (items.length) {
          const list = makeEl("ul", "rest-info-list");
          items.forEach((item) => list.appendChild(makeEl("li", "", item)));
          card.appendChild(list);
          if (sourceLabel) card.appendChild(makeEl("span", "rest-data-source", sourceLabel));
        } else {
          card.appendChild(makeEl("p", "", "Information not provided by Google Places."));
        }
        return card;
      };

      const services = [];
      if (place.dineIn === true) services.push("Dine-in");
      if (place.takeout === true) services.push("Takeaway");
      if (place.delivery === true) services.push("Delivery");
      if (place.reservable === true) services.push("Reservations");
      wrap.appendChild(listCard("Service options", services, "Google Places"));

      const amenities = [];
      if (place.outdoorSeating === true) amenities.push("Outdoor seating");
      if (place.goodForChildren === true) amenities.push("Good for children");
      if (place.restroom === true) amenities.push("Restroom");
      if (
        place.accessibilityOptions &&
        place.accessibilityOptions.wheelchairAccessibleEntrance === true
      ) {
        amenities.push("Wheelchair-accessible entrance");
      }
      wrap.appendChild(listCard("Amenities", amenities, "Google Places"));

      const dietary = [];
      if (place.servesVegetarianFood === true) {
        dietary.push("Google lists vegetarian food");
      } else if (place.servesVegetarianFood === false) {
        dietary.push("Google does not list vegetarian food");
      }
      wrap.appendChild(
        listCard(
          "Dietary information",
          dietary,
          dietary.length ? "Google Places · confirm ingredients with the restaurant" : "",
        ),
      );

      const paymentOptions =
        place.paymentOptions && typeof place.paymentOptions === "object"
          ? Object.entries(place.paymentOptions)
              .filter(([, available]) => available === true)
              .map(([name]) => name.replace(/([A-Z])/g, " $1"))
          : [];
      wrap.appendChild(
        listCard("Payment methods", paymentOptions, "Google Places"),
      );

      const hoursCard = makeEl("section", "rest-info-card");
      hoursCard.appendChild(makeEl("h2", "", "Opening hours"));
      const hours =
        place.regularOpeningHours &&
        Array.isArray(place.regularOpeningHours.weekdayDescriptions)
          ? place.regularOpeningHours.weekdayDescriptions
          : [];
      if (hours.length) {
        const list = makeEl("ul", "rest-info-list");
        hours.forEach((line) => list.appendChild(makeEl("li", "", line)));
        hoursCard.appendChild(list);
        hoursCard.appendChild(makeEl("span", "rest-data-source", "Google Places"));
      } else if (demoDetails && demoDetails.openingHours) {
        hoursCard.appendChild(
          makeEl("p", "", demoDetails.openingHours.label),
        );
      } else {
        hoursCard.appendChild(makeEl("p", "", "Opening hours unavailable."));
      }
      wrap.appendChild(hoursCard);

      const contactCard = makeEl("section", "rest-info-card");
      contactCard.appendChild(makeEl("h2", "", "Contact"));
      if (place.nationalPhoneNumber) {
        const phone = makeEl("a", "rest-details-inline-link", place.nationalPhoneNumber);
        phone.href = `tel:${place.nationalPhoneNumber.replace(/[^\d+]/g, "")}`;
        contactCard.appendChild(phone);
      } else {
        contactCard.appendChild(makeEl("p", "", "Phone number unavailable."));
      }
      const webUrl = safeUrl(place.websiteURI);
      if (webUrl) {
        const website = makeEl("a", "rest-details-inline-link", "Official website");
        website.href = webUrl;
        website.target = "_blank";
        website.rel = "noopener noreferrer";
        contactCard.appendChild(website);
      } else {
        contactCard.appendChild(makeEl("p", "", "Official website unavailable."));
      }
      wrap.appendChild(contactCard);

      detailsElement.appendChild(wrap);
      return;
    }

    if (activeDetailsTab === "menu") {
      renderMenuTab(demoDetails);
      return;
    }

    if (activeDetailsTab === "reviews") {
      const wrap = makeEl("div", "space-y-5");

      // Google Reviews section
      const googleSection = makeEl("div", "space-y-2.5");
      googleSection.appendChild(
        makeEl(
          "p",
          "rest-review-summary",
          typeof place.rating === "number"
            ? `★ ${place.rating.toFixed(1)} · ${Number(place.userRatingCount || 0).toLocaleString()} Google reviews`
            : "Google rating and review count unavailable",
        ),
      );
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
          const authorRow = makeEl("div", "rest-review-author-row");
          const authorPhoto = safeUrl(
            rev.authorAttribution && rev.authorAttribution.photoURI,
          );
          if (authorPhoto) {
            const image = makeEl("img", "rest-review-avatar");
            image.src = authorPhoto;
            image.alt = "";
            image.loading = "lazy";
            authorRow.appendChild(image);
          } else {
            authorRow.appendChild(
              makeEl("span", "rest-review-avatar rest-review-avatar-fallback", author.slice(0, 1)),
            );
          }
          const authorCopy = makeEl("div", "rest-review-author-copy");
          const authorLine = makeEl(
            "p",
            "text-xs font-bold text-[#1F2937]",
          );
          const authorUrl = safeUrl(
            rev.authorAttribution && rev.authorAttribution.uri,
          );
          if (authorUrl) {
            const authorLink = makeEl("a", "rest-google-author-link", author);
            authorLink.href = authorUrl;
            authorLink.target = "_blank";
            authorLink.rel = "noopener noreferrer";
            authorLine.appendChild(authorLink);
          } else {
            authorLine.appendChild(document.createTextNode(author));
          }
          if (rating) {
            authorLine.appendChild(document.createTextNode(` · ${rating}`));
          }
          authorCopy.appendChild(authorLine);
          if (rev.publishTime) {
            const reviewDate = new Date(rev.publishTime);
            if (!Number.isNaN(reviewDate.getTime())) {
              authorCopy.appendChild(
                makeEl(
                  "span",
                  "rest-review-date",
                  reviewDate.toLocaleDateString(),
                ),
              );
            }
          }
          authorRow.appendChild(authorCopy);
          item.appendChild(authorRow);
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
          "PWr Student Feedback",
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
          const card = makeEl("article", "rest-student-review-card");
          const authorRow = makeEl("div", "rest-review-author-row");
          const rawPhotoUrl = r.photoURL || r.profilePhoto;
          const photoUrl =
            safeUrl(rawPhotoUrl) ||
            (/^(?:\.\/|assets\/)/i.test(String(rawPhotoUrl || ""))
              ? String(rawPhotoUrl)
              : "");
          if (photoUrl) {
            const image = makeEl("img", "rest-review-avatar");
            image.src = photoUrl;
            image.alt = "";
            image.loading = "lazy";
            authorRow.appendChild(image);
          } else {
            authorRow.appendChild(
              makeEl(
                "span",
                "rest-review-avatar rest-review-avatar-fallback",
                String(r.author || "P").slice(0, 1),
              ),
            );
          }
          const authorCopy = makeEl("div", "rest-review-author-copy");
          authorCopy.appendChild(
            makeEl(
              "p",
              "text-xs font-bold text-[#1F2937]",
              `${r.author} · Overall ${r.overall}/5`,
            ),
          );
          if (r.isMock) {
            authorCopy.appendChild(
              makeEl(
                "span",
                "rest-review-demo-label",
                "Mock student review · Demonstration",
              ),
            );
          }
          if (r.createdAt) {
            const reviewDate = new Date(r.createdAt);
            if (!Number.isNaN(reviewDate.getTime())) {
              authorCopy.appendChild(
                makeEl(
                  "span",
                  "rest-review-date",
                  reviewDate.toLocaleDateString(),
                ),
              );
            }
          }
          authorRow.appendChild(authorCopy);
          card.appendChild(authorRow);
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

    if (activeDetailsTab === "offers") {
      const wrap = makeEl("div", "rest-offers-grid");
      const offers = demoDetails ? demoDetails.offers : [];

      if (offers.length) {
        offers.forEach((offer) => {
          const card = makeEl("article", "rest-offer-card");
          card.appendChild(makeEl("h2", "", offer));
          card.appendChild(
            makeEl(
              "p",
              "",
              "Check availability and terms directly with the restaurant.",
            ),
          );
          wrap.appendChild(card);
        });
      } else {
        wrap.appendChild(
          makeEl(
            "p",
            "rest-details-status",
            "No confirmed student offers are currently listed.",
          ),
        );
      }
      detailsElement.appendChild(wrap);
      return;
    }
  }

  async function showPlaceDetails(place) {
    if (!place || !place.id) return;
    selectedPlace = detailsCache.get(place.id) || place;
    activeDetailsTab = "overview";
    activeMenuCategory = "All";
    mainContent.dataset.view = "details";
    detailsPage.hidden = false;
    detailsLoading.hidden = Boolean(selectedPlace.displayName);
    detailsContent.hidden = !selectedPlace.displayName;
    detailsNotFound.hidden = true;
    const warning = document.getElementById("rest-details-data-warning");
    if (warning) {
      warning.hidden = true;
      warning.textContent = "";
    }
    renderActiveDrawerTab();
    window.scrollTo(0, 0);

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
          detailsLoading.hidden = true;
          detailsContent.hidden = !target.displayName;
          if (!target.displayName) {
            detailsNotFound.hidden = false;
            if (detailsErrorMessage) {
              detailsErrorMessage.textContent =
                "Google Places did not return this restaurant.";
            }
          }
          renderActiveDrawerTab();
        }
      } catch (error) {
        logPlacesError("Extended restaurant details", error);
        if (selectedPlace && selectedPlace.id === place.id) {
          detailsLoading.hidden = true;
          if (selectedPlace.displayName) {
            detailsContent.hidden = false;
            const warning = document.getElementById(
              "rest-details-data-warning",
            );
            if (warning) {
              warning.textContent =
                "Some live details could not be refreshed. Showing the information already available.";
              warning.hidden = false;
            }
            renderActiveDrawerTab();
          } else {
            detailsContent.hidden = true;
            detailsNotFound.hidden = false;
            if (detailsErrorMessage) {
              detailsErrorMessage.textContent =
                "Google Places could not find or load this restaurant.";
            }
          }
        }
      }
    }
  }

  function navigateToPlaceDetails(place) {
    if (!place || !place.id) return;
    if (mainContent.dataset.view !== "details") {
      listingScrollPosition = window.scrollY;
      detailsOpenedFromListing = true;
      const url = new URL(window.location.href);
      url.searchParams.set("restaurant", place.id);
      window.history.pushState(
        { ...(window.history.state || {}), naviRestaurantDetails: true },
        "",
        url,
      );
    }
    void showPlaceDetails(place);
  }

  async function loadRestaurantFromUrl(placeId) {
    if (!placeId || !placesLibrary || typeof placesLibrary.Place !== "function") {
      return;
    }
    const place =
      allLoadedPlaces.find((candidate) => candidate.id === placeId) ||
      detailsCache.get(placeId) ||
      new placesLibrary.Place({ id: placeId });
    await showPlaceDetails(place);
  }

  function returnToRestaurantList() {
    if (detailsOpenedFromListing) {
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete("restaurant");
    window.history.replaceState(window.history.state, "", url);
    leaveRestaurantDetails();
  }

  function leaveRestaurantDetails() {
    mainContent.dataset.view = "listing";
    detailsPage.hidden = true;
    selectedPlace = null;
    detailsOpenedFromListing = false;
    window.scrollTo(0, listingScrollPosition);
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

      allLoadedPlaces = deduplicatePlacesById(
        Array.isArray(places) ? places : [],
      );
      updateRecommendationPlaces();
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

      allLoadedPlaces = deduplicatePlacesById(
        Array.isArray(places) ? places : [],
      );
      updateRecommendationPlaces();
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

  detailsBack.addEventListener("click", returnToRestaurantList);
  detailsTabs.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-tab]");
    if (!tab || !detailsTabs.contains(tab)) return;
    activeDetailsTab = tab.dataset.tab;
    renderActiveDrawerTab();
  });
  if (detailsFavouriteButton) {
    detailsFavouriteButton.addEventListener("click", () => {
      if (!selectedPlace || !selectedPlace.id) return;
      if (favouriteIds.has(selectedPlace.id)) {
        favouriteIds.delete(selectedPlace.id);
      } else {
        favouriteIds.add(selectedPlace.id);
      }
      saveFavourites();
      renderDetailsHeader(
        selectedPlace,
        getDemoRestaurantDetails(selectedPlace),
      );
      updateRecommendationPlaces();
    });
  }

  window.addEventListener("popstate", () => {
    const placeId = new URLSearchParams(window.location.search).get("restaurant");
    if (placeId && placesLibrary) {
      detailsOpenedFromListing = Boolean(
        window.history.state && window.history.state.naviRestaurantDetails,
      );
      void loadRestaurantFromUrl(placeId);
    } else if (mainContent.dataset.view === "details") {
      leaveRestaurantDetails();
    }
  });

  window.addEventListener("navi-restaurant-profile-loaded", () => {
    if (allLoadedPlaces.length) applyCurrentFilterAndRender();
    if (selectedPlace) renderActiveDrawerTab();
  });

  window.addEventListener("navi-restaurant-select", (event) => {
    const place = event.detail && event.detail.place;
    if (place && place.id) navigateToPlaceDetails(place);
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
      const initialPlaceId = new URLSearchParams(
        window.location.search,
      ).get("restaurant");
      if (initialPlaceId) {
        detailsOpenedFromListing = Boolean(
          window.history.state && window.history.state.naviRestaurantDetails,
        );
        await loadRestaurantFromUrl(initialPlaceId);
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
