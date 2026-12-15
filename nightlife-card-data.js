(function initializeNightlifeCardData(global) {
  "use strict";

  // Manual nightlife recommendations for the listing cards.
  // Add or replace store-specific entries here. Keep each category to two
  // concise recommendations per venue.
  const CATEGORY_RECOMMENDATIONS = [
    {
      match: ["beach", "riverside", "odra", "wyspa", "slodowa", "słodowa"],
      recommendations: [
        "A great spot to enjoy riverside views and beautiful sunsets.",
        "Perfect for relaxing with friends after lectures."
      ]
    },
    {
      match: ["night_club", "nightclub", "dance club", "club"],
      recommendations: [
        "Great for enjoying music and dancing with friends.",
        "Discover exciting weekend entertainment."
      ]
    },
    {
      match: ["cocktail", "lounge"],
      recommendations: [
        "A stylish atmosphere for relaxed evening gatherings.",
        "Perfect for casual dates and conversations."
      ]
    },
    {
      match: ["live music", "jazz", "concert", "karaoke", "music venue"],
      recommendations: [
        "Discover local musicians and live performances.",
        "Great for students who enjoy music and entertainment."
      ]
    },
    {
      match: ["pub", "bar", "brewery", "sports bar"],
      recommendations: [
        "A lively atmosphere for meeting friends.",
        "Great for casual evening gatherings."
      ]
    }
  ];

  const FALLBACK_RECOMMENDATIONS = [
    "A comfortable place to unwind with classmates.",
    "Discover local nightlife and social experiences."
  ];

  function getRecommendations(place) {
    const searchText = [
      place && place.displayName,
      place && place.primaryTypeDisplayName,
      place && place.primaryType,
      ...(place && Array.isArray(place.types) ? place.types : [])
    ].filter(Boolean).join(" ").toLowerCase();

    const match = CATEGORY_RECOMMENDATIONS.find((item) =>
      item.match.some((keyword) => searchText.includes(keyword))
    );
    return (match ? match.recommendations : FALLBACK_RECOMMENDATIONS).slice(0, 2);
  }

  global.NaviNightlifeCardData = Object.freeze({
    CATEGORY_RECOMMENDATIONS,
    FALLBACK_RECOMMENDATIONS,
    getRecommendations
  });
})(window);
