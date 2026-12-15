(function initializeRestaurantRecommendationLogic(global) {
  "use strict";

  const WEIGHTS = Object.freeze({
    budget: 0.35,
    taste: 0.25,
    distance: 0.2,
    rating: 0.15,
    opening: 0.05,
  });

  const PRICE_RANGES = Object.freeze({
    PRICE_LEVEL_FREE: { min: 0, max: 0 },
    PRICE_LEVEL_INEXPENSIVE: { min: 0, max: 35 },
    PRICE_LEVEL_MODERATE: { min: 35, max: 80 },
    PRICE_LEVEL_EXPENSIVE: { min: 80, max: 150 },
    PRICE_LEVEL_VERY_EXPENSIVE: { min: 150, max: null },
  });

  const CUISINE_TERMS = [
    "african",
    "asian",
    "bakery",
    "burger",
    "cafe",
    "chinese",
    "coffee",
    "fast food",
    "indian",
    "italian",
    "japanese",
    "kebab",
    "korean",
    "mediterranean",
    "mexican",
    "pizza",
    "polish",
    "ramen",
    "sushi",
    "thai",
    "vegan",
    "vegetarian",
    "wok",
  ];

  function getPriceRange(priceLevel) {
    const range = PRICE_RANGES[priceLevel];
    return range ? { min: range.min, max: range.max } : null;
  }

  function getCuisineTerms(place) {
    const text = [
      place.displayName,
      place.primaryType,
      place.primaryTypeDisplayName,
      ...(Array.isArray(place.types) ? place.types : []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .replace(/[_-]+/g, " ");
    return new Set(CUISINE_TERMS.filter((term) => text.includes(term)));
  }

  function getPreferenceTerms(profile) {
    const interests = Array.isArray(profile && profile.interests)
      ? profile.interests
      : [];
    const interestText = interests.join(" ").toLowerCase().replace(/[_-]+/g, " ");
    return new Set(CUISINE_TERMS.filter((term) => interestText.includes(term)));
  }

  function getDietaryPreferences(profile) {
    return (Array.isArray(profile && profile.dietary_preferences)
      ? profile.dietary_preferences
      : []
    )
      .filter((value) => typeof value === "string")
      .map((value) => value.trim().toLowerCase());
  }

  function hasDietaryPreference(preferences, term) {
    return preferences.some((preference) => preference.includes(term));
  }

  function getOpeningStatus(place) {
    const hours = place.currentOpeningHours || place.regularOpeningHours;
    return hours && typeof hours.openNow === "boolean" ? hours.openNow : null;
  }

  function resolveDistance(place, getDistanceMeters) {
    if (typeof getDistanceMeters === "function") {
      const meters = getDistanceMeters(place);
      return Number.isFinite(meters) && meters >= 0 ? meters : null;
    }
    return null;
  }

  function budgetScore(place, budget, isGuest) {
    const range = getPriceRange(place.priceLevel);
    if (!range) return null;
    if (Number.isFinite(budget) && budget >= 0) {
      if (range.max !== null && range.max <= budget) return 1;
      return range.min <= budget ? 0.5 : 0;
    }
    if (!isGuest) return null;
    const scores = {
      PRICE_LEVEL_FREE: 1,
      PRICE_LEVEL_INEXPENSIVE: 0.8,
      PRICE_LEVEL_MODERATE: 0.55,
      PRICE_LEVEL_EXPENSIVE: 0.25,
      PRICE_LEVEL_VERY_EXPENSIVE: 0,
    };
    return scores[place.priceLevel];
  }

  function rankPlaces(places, profile, options) {
    const settings = options || {};
    const safeProfile = profile && typeof profile === "object" ? profile : {};
    const rawBudget = safeProfile.meal_budget_pln;
    const budget =
      rawBudget === null || rawBudget === undefined || rawBudget === ""
        ? Number.NaN
        : Number(rawBudget);
    const hasBudget = Number.isFinite(budget) && budget >= 0;
    const dietary = getDietaryPreferences(safeProfile);
    const interestTerms = getPreferenceTerms(safeProfile);
    const savedIds = new Set(
      Array.isArray(settings.savedPlaceIds) ? settings.savedPlaceIds : [],
    );
    const placeList = Array.isArray(places) ? places : [];
    const byId = new Map();
    placeList.forEach((place) => {
      if (place && typeof place.id === "string" && !byId.has(place.id)) {
        byId.set(place.id, place);
      }
    });

    const savedCuisineTerms = new Set();
    byId.forEach((place, id) => {
      if (savedIds.has(id)) {
        getCuisineTerms(place).forEach((term) => savedCuisineTerms.add(term));
      }
    });

    const hasVegetarianRequirement =
      hasDietaryPreference(dietary, "vegetarian") ||
      hasDietaryPreference(dietary, "vegan");

    return Array.from(byId.values())
      .filter((place) => {
        if (
          hasVegetarianRequirement &&
          place.servesVegetarianFood === false
        ) {
          return false;
        }
        return true;
      })
      .map((place, index) => {
        const terms = getCuisineTerms(place);
        const distanceMeters = resolveDistance(
          place,
          settings.distanceMeters,
        );
        const openingStatus = getOpeningStatus(place);
        const distanceScore =
          distanceMeters === null
            ? null
            : Math.max(0, 1 - distanceMeters / 2500);
        const ratingScore =
          Number.isFinite(place.rating) && place.rating >= 0 && place.rating <= 5
            ? place.rating / 5
            : null;

        const interestMatch = Array.from(interestTerms).find((term) =>
          terms.has(term),
        );
        const savedTasteMatch = Array.from(savedCuisineTerms).some((term) =>
          terms.has(term),
        );
        const vegetarianMatch =
          hasDietaryPreference(dietary, "vegetarian") &&
          place.servesVegetarianFood === true;
        const hasTastePreferences =
          interestTerms.size > 0 ||
          savedCuisineTerms.size > 0 ||
          hasVegetarianRequirement;
        const tasteAvailable =
          (terms.size > 0 && (interestTerms.size > 0 || savedCuisineTerms.size > 0)) ||
          (hasVegetarianRequirement &&
            typeof place.servesVegetarianFood === "boolean");
        const tasteMatch =
          Boolean(interestMatch || savedTasteMatch || vegetarianMatch);
        const factors = {
          budget: budgetScore(place, hasBudget ? budget : null, !hasBudget),
          taste:
            hasTastePreferences && tasteAvailable
              ? tasteMatch
                ? 1
                : 0
              : null,
          distance: distanceScore,
          rating: ratingScore,
          opening:
            typeof openingStatus === "boolean"
              ? openingStatus
                ? 1
                : 0
              : null,
        };
        const totalWeight = Object.keys(WEIGHTS).reduce(
          (total, factor) =>
            factors[factor] === null
              ? total
              : total + WEIGHTS[factor],
          0,
        );
        const score =
          totalWeight === 0
            ? null
            : Object.keys(WEIGHTS).reduce(
                (total, factor) =>
                  factors[factor] === null
                    ? total
                    : total + factors[factor] * WEIGHTS[factor],
                0,
              ) / totalWeight;
        const priceRange = getPriceRange(place.priceLevel);
        const budgetFriendly = hasBudget
          ? Boolean(
              priceRange &&
                priceRange.max !== null &&
                priceRange.max <= budget,
            )
          : place.priceLevel === "PRICE_LEVEL_FREE" ||
            place.priceLevel === "PRICE_LEVEL_INEXPENSIVE";
        const topRated =
          Number.isFinite(place.rating) && place.rating >= 4.3;
        const openNow = openingStatus === true;
        const nearCampus =
          distanceMeters !== null && distanceMeters <= 1200;

        return {
          place,
          score,
          factors,
          distanceMeters,
          budgetFriendly,
          topRated,
          nearCampus,
          openNow,
          tasteMatch,
          index,
        };
      })
      .sort((a, b) => {
        if (a.score === null && b.score !== null) return 1;
        if (b.score === null && a.score !== null) return -1;
        if (a.score !== null && b.score !== null && a.score !== b.score) {
          return b.score - a.score;
        }
        return a.index - b.index;
      });
  }

  global.NaviRestaurantRecommendationLogic = Object.freeze({
    WEIGHTS,
    getPriceRange,
    rankPlaces,
  });
})(window);
