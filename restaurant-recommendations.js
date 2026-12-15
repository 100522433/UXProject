(function initializeRestaurantRecommendations(global) {
  "use strict";

  const logic = global.NaviRestaurantRecommendationLogic;
  const section = document.getElementById("restaurant-recommendations");
  const tabs = document.getElementById("restaurant-recommendation-tabs");
  const grid = document.getElementById("restaurant-recommendation-grid");
  const message = document.getElementById("restaurant-recommendation-message");
  const dietaryNote = document.getElementById(
    "restaurant-recommendation-dietary-note",
  );
  const viewAllLink = document.getElementById(
    "restaurant-recommendation-view-all",
  );

  if (!logic || !section || !tabs || !grid || !message || !viewAllLink) {
    console.error(
      "[RestaurantRecommendations] Required recommendation components are missing.",
    );
    return;
  }

  const CATEGORIES = [
    { id: "for-you", label: "For you" },
    { id: "budget-friendly", label: "Budget friendly" },
    { id: "near-campus", label: "Near campus" },
    { id: "top-rated", label: "Top rated" },
    { id: "your-taste", label: "Your taste" },
    { id: "open-now", label: "Open now" },
    { id: "student-offers", label: "Student offers" },
  ];

  // Prototype restaurants used when live Google Places results are empty or
  // to keep recommendation tabs populated for demonstrations.
  const MOCK_RESTAURANTS = [
    {
      id: "mock-poko-bakery",
      displayName: "Poko Bakery & Cafe",
      primaryType: "cafe",
      primaryTypeDisplayName: "Coffee shop",
      types: ["cafe", "bakery", "food"],
      rating: 4.6,
      userRatingCount: 428,
      priceLevel: "PRICE_LEVEL_INEXPENSIVE",
      regularOpeningHours: { openNow: true },
      formattedAddress: "Mock listing · Wrocław",
      servesVegetarianFood: true,
      isMock: true,
    },
    {
      id: "mock-tortownia",
      displayName: "Tortownia na Bema",
      primaryType: "pastry_shop",
      primaryTypeDisplayName: "Pastry shop",
      types: ["bakery", "dessert", "food"],
      rating: 4.7,
      userRatingCount: 612,
      priceLevel: "PRICE_LEVEL_MODERATE",
      regularOpeningHours: { openNow: true },
      formattedAddress: "Mock listing · Wrocław",
      servesVegetarianFood: true,
      isMock: true,
    },
    {
      id: "mock-oyche-doner",
      displayName: "Oyche Doner",
      primaryType: "fast_food_restaurant",
      primaryTypeDisplayName: "Turkish restaurant",
      types: ["restaurant", "fast_food", "kebab"],
      rating: 4.4,
      userRatingCount: 2979,
      priceLevel: "PRICE_LEVEL_INEXPENSIVE",
      regularOpeningHours: { openNow: false },
      formattedAddress: "Mock listing · Wrocław",
      servesVegetarianFood: true,
      isMock: true,
    },
  ];

  const state = {
    places: [],
    profile: null,
    profileStatus: "loading",
    error: "",
    loading: true,
    activeCategory: "for-you",
    expanded: false,
    options: {},
  };

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function hasPersonalizationInputs() {
    const budget = state.profile && state.profile.meal_budget_pln;
    const hasBudget =
      budget !== null &&
      budget !== undefined &&
      budget !== "" &&
      Number.isFinite(Number(budget));
    const profilePreferences =
      hasBudget ||
      (Array.isArray(state.profile && state.profile.dietary_preferences) &&
        state.profile.dietary_preferences.length > 0) ||
      (Array.isArray(state.profile && state.profile.interests) &&
        state.profile.interests.length > 0);
    const savedRestaurants =
      Array.isArray(state.options.savedPlaceIds) &&
      state.options.savedPlaceIds.length > 0;
    return profilePreferences || savedRestaurants;
  }

  function addProfileLink(container, text) {
    container.replaceChildren();
    container.appendChild(document.createTextNode(`${text} `));
    const link = makeElement("a", "", "Sign in or update preferences");
    link.href =
      state.profileStatus === "guest" ? "signup.html" : "onboarding.html#step-3";
    container.appendChild(link);
    container.hidden = false;
  }

  function updateProfileMessages() {
    const dietary = Array.isArray(state.profile?.dietary_preferences)
      ? state.profile.dietary_preferences
      : [];
    if (dietaryNote) {
      dietaryNote.hidden = dietary.length === 0;
      if (dietary.length) {
        dietaryNote.textContent =
          "Dietary details are not available for every restaurant. Google Places may confirm vegetarian options; check directly with restaurants about vegan, allergy, or other requirements.";
      }
    }

    if (state.profileStatus === "guest") {
      addProfileLink(
        message,
        "These are general recommendations. Add your food preferences for more personalized picks.",
      );
      return;
    }
    if (state.profileStatus === "unavailable") {
      addProfileLink(
        message,
        "Your preferences could not be loaded, so these are general recommendations.",
      );
      return;
    }
    if (
      state.profileStatus === "signed-in" &&
      (!state.profile || state.profile.onboarding_completed !== true)
    ) {
      addProfileLink(
        message,
        "Complete your food preferences to make these recommendations more personal.",
      );
      return;
    }
    message.hidden = true;
    message.textContent = "";
  }

  function renderTabs() {
    tabs.replaceChildren();
    CATEGORIES.forEach((category) => {
      const tab = makeElement("button", "rest-recommendation-tab", category.label);
      tab.type = "button";
      tab.dataset.category = category.id;
      tab.setAttribute("role", "tab");
      tab.setAttribute(
        "aria-selected",
        category.id === state.activeCategory ? "true" : "false",
      );
      tab.addEventListener("click", () => {
        state.activeCategory = category.id;
        state.expanded = false;
        renderTabs();
        render();
      });
      tabs.appendChild(tab);
    });
  }

  function showEmptyState(title, description) {
    grid.replaceChildren();
    const empty = makeElement("div", "rest-recommendation-empty");
    empty.appendChild(makeElement("strong", "", title));
    empty.appendChild(makeElement("span", "", description));
    grid.appendChild(empty);
    viewAllLink.hidden = true;
  }

  function showSkeletons() {
    grid.replaceChildren();
    for (let index = 0; index < 3; index += 1) {
      const skeleton = makeElement("div", "rest-recommendation-skeleton");
      skeleton.setAttribute("aria-hidden", "true");
      grid.appendChild(skeleton);
    }
    viewAllLink.hidden = true;
  }

  function getRecommendationLabel(item) {
    if (item.place && item.place.isMock) return "Mock restaurant";
    if (item.openNow) return "Open now";
    if (item.tasteMatch && state.profileStatus === "signed-in") {
      return "Your taste";
    }
    if (item.budgetFriendly) return "Budget friendly";
    if (item.nearCampus) return "Near campus";
    if (item.topRated) return "Top rated";
    return state.profileStatus === "guest" ? "General pick" : "Recommended";
  }

  function createCard(item) {
    const place = item.place;
    const savedIds = new Set(state.options.savedPlaceIds || []);
    const directionsUrl =
      typeof state.options.getDirectionsUrl === "function"
        ? state.options.getDirectionsUrl(place, "walking")
        : "";
    const data = global.NaviRestaurantCardDemoData;
    const demoDetails =
      data && typeof data.getDetails === "function"
        ? data.getDetails(place)
        : null;

    return global.NaviPlaceCard.buildPlaceCard(place, {
      categoryFallback: "Restaurant",
      fallbackIcon: "restaurant",
      directionsUrl,
      isFavourite: savedIds.has(place.id),
      onToggleFavourite() {
        if (typeof state.options.onToggleFavourite === "function") {
          state.options.onToggleFavourite(place);
        }
        if (typeof state.options.onSavedChange === "function") {
          state.options.onSavedChange();
        }
        return !savedIds.has(place.id);
      },
      onViewDetails: state.options.onViewDetails,
      appendAttribution: state.options.appendPhotoAttribution,
      contextType: "restaurant",
      lazyEnrich: true,
      demoDetails,
      onViewMenu: state.options.onViewMenu,
      recommendationLabel: getRecommendationLabel(item),
    });
  }

  function filterRecommendations(ranked) {
    if (state.activeCategory === "student-offers") {
      return ranked.filter((item) => {
        const demoDetails =
          global.NaviRestaurantCardDemoData &&
          typeof global.NaviRestaurantCardDemoData.getDetails === "function"
            ? global.NaviRestaurantCardDemoData.getDetails(item.place)
            : null;
        return Boolean(demoDetails && demoDetails.offer);
      });
    }
    if (state.activeCategory === "budget-friendly") {
      return ranked.filter((item) => item.budgetFriendly);
    }
    if (state.activeCategory === "near-campus") {
      return ranked.filter((item) => item.nearCampus);
    }
    if (state.activeCategory === "top-rated") {
      return ranked.filter((item) => item.topRated);
    }
    if (state.activeCategory === "your-taste") {
      return ranked.filter((item) => item.tasteMatch);
    }
    if (state.activeCategory === "open-now") {
      return ranked.filter((item) => item.openNow);
    }
    return ranked;
  }

  function render() {
    grid.setAttribute("aria-busy", state.loading ? "true" : "false");
    updateProfileMessages();
    if (state.loading) {
      showSkeletons();
      return;
    }
    if (state.error) {
      showEmptyState(
        "Recommendations unavailable",
        state.error,
      );
      return;
    }
    if (!state.places.length) {
      showEmptyState(
        "No recommendations available",
        "No restaurants were returned for this search. Try another location or search again.",
      );
      return;
    }
    if (state.activeCategory === "student-offers") {
      showEmptyState(
        "No verified student offers",
        "There are no verified restaurant discounts in the current listings.",
      );
      return;
    }

    const ranked = logic.rankPlaces(state.places, state.profile, {
      distanceMeters: state.options.distanceMeters,
      savedPlaceIds: state.options.savedPlaceIds,
    });
    const filtered = filterRecommendations(ranked);
    if (!filtered.length) {
      const descriptions = {
        "budget-friendly":
          "No restaurants with a known Google price tier fit this budget filter.",
        "near-campus":
          "No restaurants with a known location were found within 1.2 km of PWr.",
        "top-rated":
          "No loaded restaurants have a Google rating of 4.3 or higher.",
        "your-taste":
          "No loaded restaurants match your saved restaurants or stated food preferences yet.",
        "open-now":
          "Google Places has no current opening-hours confirmation for the loaded restaurants.",
      };
      showEmptyState(
        "No matching restaurants",
        descriptions[state.activeCategory] ||
          "No restaurants match this category.",
      );
      return;
    }

    const visible = state.expanded ? filtered : filtered.slice(0, 3);
    grid.replaceChildren(...visible.map(createCard));
    if (global.lucide && typeof global.lucide.createIcons === "function") {
      global.lucide.createIcons({ root: grid });
    }
    viewAllLink.hidden = filtered.length <= 3;
    viewAllLink.textContent = state.expanded ? "Show less" : "View all";
  }

  function formatProfileError(error) {
    return error && error.message
      ? String(error.message)
      : "Unknown profile-loading error";
  }

  async function loadProfile() {
    const auth = global.NaviAuth;
    if (!auth || typeof auth.getClient !== "function") {
      state.profileStatus = "guest";
      render();
      global.dispatchEvent(new Event("navi-restaurant-profile-loaded"));
      return;
    }

    try {
      const client = auth.getClient();
      if (!client) {
        state.profileStatus = "guest";
        render();
        global.dispatchEvent(new Event("navi-restaurant-profile-loaded"));
        return;
      }
      const session = await auth.getSession();
      if (!session || !session.user || !session.user.id) {
        state.profileStatus = "guest";
        render();
        global.dispatchEvent(new Event("navi-restaurant-profile-loaded"));
        return;
      }

      const { data, error } = await client
        .from("profiles")
        .select(
          "university, meal_budget_pln, dietary_preferences, interests, onboarding_completed",
        )
        .eq("id", session.user.id)
        .maybeSingle();
      if (error) throw error;
      state.profile = data || {};
      state.profileStatus = "signed-in";
    } catch (error) {
      console.warn(
        "[RestaurantRecommendations] Could not load student food preferences.",
        formatProfileError(error),
      );
      state.profile = null;
      state.profileStatus = "unavailable";
    }
    render();
    global.dispatchEvent(new Event("navi-restaurant-profile-loaded"));
  }

  tabs.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const buttons = Array.from(tabs.querySelectorAll('[role="tab"]'));
    const currentIndex = buttons.indexOf(document.activeElement);
    if (currentIndex < 0) return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (currentIndex + delta + buttons.length) % buttons.length;
    buttons[nextIndex].focus();
    buttons[nextIndex].click();
  });

  viewAllLink.addEventListener("click", (event) => {
    event.preventDefault();
    state.expanded = !state.expanded;
    render();
  });

  renderTabs();
  render();
  void loadProfile();

  global.NaviRestaurantRecommendations = Object.freeze({
    setLoading() {
      state.loading = true;
      state.error = "";
      render();
    },
    setPlaces(places, options) {
      const livePlaces = Array.isArray(places) ? places : [];
      const placeIds = new Set(livePlaces.map((place) => place && place.id).filter(Boolean));
      const mockPlaces = MOCK_RESTAURANTS.filter((place) => !placeIds.has(place.id));
      state.places = livePlaces.length
        ? [...livePlaces, ...mockPlaces]
        : MOCK_RESTAURANTS;
      state.options = options || {};
      state.loading = false;
      state.error = "";
      state.expanded = false;
      render();
    },
    setError(errorMessage) {
      state.loading = false;
      state.error = "";
      state.places = MOCK_RESTAURANTS;
      render();
    },
    isPersonalized() {
      return Boolean(hasPersonalizationInputs());
    },
    getMealBudget() {
      const budget =
        state.profile && Number(state.profile.meal_budget_pln);
      return Number.isFinite(budget) && budget > 0 ? budget : null;
    },
  });
})(window);
