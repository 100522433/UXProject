(function initializeRestaurantHero() {
  const hero = document.getElementById("restaurant-hero");
  if (!hero) return;

  const campus = { lat: 51.1073664, lng: 17.061958 };
  const nearbyRadiusMeters = 5000;
  const resultLimit = 8;
  const placesFields = [
    "id",
    "displayName",
    "formattedAddress",
    "location",
    "photos",
    "rating",
    "userRatingCount",
    "primaryTypeDisplayName",
    "types",
    "editorialSummary",
    "businessStatus",
    "currentOpeningHours",
    "regularOpeningHours",
    "priceLevel",
  ];
  const nameElement = document.getElementById("restaurant-hero-name");
  const descriptionElement = document.getElementById(
    "restaurant-hero-description",
  );
  const factsElement = document.getElementById("restaurant-hero-facts");
  const directionsLink = document.getElementById("restaurant-hero-directions");
  const viewButton = document.getElementById("restaurant-hero-view");
  const retryButton = document.getElementById("restaurant-hero-retry");
  const photoLink = document.getElementById("restaurant-hero-photo-link");
  const photoElement = document.getElementById("restaurant-hero-photo");
  const placeholder = document.getElementById("restaurant-hero-placeholder");
  const attributionContainer = document.getElementById(
    "restaurant-hero-attributions",
  );
  const dotsContainer = document.getElementById("restaurant-hero-dots");
  const previousButton = document.getElementById("restaurant-hero-previous");
  const nextButton = document.getElementById("restaurant-hero-next");
  const toggleButton = document.getElementById("restaurant-hero-toggle");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (
    !nameElement ||
    !descriptionElement ||
    !factsElement ||
    !directionsLink ||
    !viewButton ||
    !retryButton ||
    !photoLink ||
    !photoElement ||
    !placeholder ||
    !attributionContainer ||
    !dotsContainer ||
    !previousButton ||
    !nextButton ||
    !toggleButton
  ) {
    console.error("[RestaurantHero] Required hero controls are missing.");
    return;
  }

  let slides = [];
  let activeIndex = 0;
  let activeTimer = null;
  let slideshowPaused = false;
  let pointerInside = false;
  let focusInside = false;
  let placesLibrary = null;

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function makeDirectionsUrl(place) {
    if (!place || !place.id) return "";
    const destination = place.formattedAddress || place.displayName;
    if (!destination) return "";
    const query = new URLSearchParams({
      api: "1",
      destination,
      destination_place_id: place.id,
      travelmode: "walking",
    });
    return `https://www.google.com/maps/dir/?${query.toString()}`;
  }

  function getPhotoUrl(slide) {
    const photo = slide.place.photos && slide.place.photos[0];
    if (!photo || typeof photo.getURI !== "function") return "";
    return photo.getURI({ maxWidth: 1600, maxHeight: 1000 });
  }

  function appendAttributions(slide) {
    attributionContainer.replaceChildren();
    const attributions =
      slide.photo && Array.isArray(slide.photo.authorAttributions)
        ? slide.photo.authorAttributions
        : [];

    for (const attribution of attributions) {
      if (!attribution || !attribution.displayName) continue;
      const label = attribution.uri
        ? document.createElement("a")
        : document.createElement("span");
      label.textContent = attribution.displayName;
      if (attribution.uri) {
        label.href = attribution.uri;
        label.target = "_blank";
        label.rel = "noopener noreferrer";
      }
      attributionContainer.appendChild(label);
    }

    const googleLabel = makeElement(
      "span",
      "restaurant-hero-google-attribution",
      "Google Maps",
    );
    attributionContainer.appendChild(googleLabel);
  }

  function formatPriceLevel(priceLevel) {
    const labels = {
      PRICE_LEVEL_FREE: "Free",
      PRICE_LEVEL_INEXPENSIVE: "Inexpensive",
      PRICE_LEVEL_MODERATE: "Moderate",
      PRICE_LEVEL_EXPENSIVE: "Expensive",
      PRICE_LEVEL_VERY_EXPENSIVE: "Very expensive",
    };
    return labels[priceLevel] || "";
  }

  function getOpenStatus(place) {
    const openNow =
      place.currentOpeningHours && place.currentOpeningHours.openNow;
    return typeof openNow === "boolean"
      ? openNow
        ? "Open now"
        : "Closed now"
      : "";
  }

  function buildFacts(place) {
    const facts = [];
    if (place.primaryTypeDisplayName) facts.push(place.primaryTypeDisplayName);
    if (typeof place.rating === "number") {
      const rating = Number.isFinite(place.userRatingCount)
        ? ` (${place.userRatingCount.toLocaleString()} ratings)`
        : "";
      facts.push(`★ ${place.rating.toFixed(1)}${rating}`);
    }
    const price = formatPriceLevel(place.priceLevel);
    if (price) facts.push(`Price: ${price}`);
    const openStatus = getOpenStatus(place);
    if (openStatus) facts.push(openStatus);
    return facts;
  }

  function preloadNextImage(index) {
    if (slides.length < 2) return;
    const nextSlide = slides[(index + 1) % slides.length];
    const nextPhotoUrl = getPhotoUrl(nextSlide);
    if (!nextPhotoUrl) return;
    const image = new Image();
    image.src = nextPhotoUrl;
  }

  function updateTimer() {
    window.clearInterval(activeTimer);
    activeTimer = null;
    if (
      slides.length < 2 ||
      slideshowPaused ||
      pointerInside ||
      focusInside ||
      document.hidden ||
      reducedMotion.matches
    )
      return;
    activeTimer = window.setInterval(
      () => showSlide(activeIndex + 1, false),
      8000,
    );
  }

  function showSlide(index, resetTimer) {
    if (!slides.length) return;
    activeIndex = (index + slides.length) % slides.length;
    const slide = slides[activeIndex];
    const place = slide.place;
    const photoUrl = getPhotoUrl(slide);

    nameElement.textContent =
      place.displayName || "Restaurant name unavailable";
    const category = place.primaryTypeDisplayName || "";
    descriptionElement.textContent =
      place.editorialSummary ||
      (place.formattedAddress
        ? `${category ? `${category} · ` : ""}${place.formattedAddress}`
        : "Restaurant information from Google Maps.");
    factsElement.replaceChildren(
      ...buildFacts(place).map((fact) =>
        makeElement("span", "restaurant-hero-fact", fact),
      ),
    );

    const directionsUrl = makeDirectionsUrl(place);
    if (directionsUrl) {
      directionsLink.href = directionsUrl;
      photoLink.href = directionsUrl;
      photoLink.setAttribute(
        "aria-label",
        `Open walking directions to ${place.displayName}`,
      );
      directionsLink.hidden = false;
      photoLink.hidden = false;
    } else {
      directionsLink.hidden = true;
      photoLink.hidden = true;
    }

    if (photoUrl) {
      // Fade out current image
      photoElement.style.opacity = "0";

      const showNewImage = () => {
        photoElement.alt = `Google Maps photo of ${place.displayName || "restaurant"}`;
        photoElement.loading = "eager";
        placeholder.hidden = true;
        appendAttributions(slide);

        // Fade in new image
        requestAnimationFrame(() => {
          photoElement.style.opacity = "1";
        });
      };

      photoElement.onload = showNewImage;

      photoElement.onerror = () => {
        photoElement.style.opacity = "1";
        photoElement.removeAttribute("src");
        placeholder.textContent = "Photo unavailable for this restaurant.";
        placeholder.hidden = false;
      };

      photoElement.src = photoUrl;

      // Handle images already cached by the browser
      if (photoElement.complete && photoElement.naturalWidth > 0) {
        showNewImage();
      }
    } else {
      photoElement.style.opacity = "1";
      photoElement.removeAttribute("src");
      photoElement.alt = "";
      photoLink.hidden = true;
      placeholder.textContent = "Photo unavailable for this restaurant.";
      placeholder.hidden = false;

      attributionContainer.replaceChildren(
        makeElement(
          "span",
          "restaurant-hero-google-attribution",
          "Google Maps",
        ),
      );
    }

    viewButton.disabled = false;
    previousButton.disabled = slides.length < 2;
    nextButton.disabled = slides.length < 2;
    toggleButton.disabled = slides.length < 2 || reducedMotion.matches;
    dotsContainer.querySelectorAll("button").forEach((button, dotIndex) => {
      button.setAttribute(
        "aria-current",
        dotIndex === activeIndex ? "true" : "false",
      );
    });
    preloadNextImage(activeIndex);
    if (resetTimer) updateTimer();
  }

  function renderDots() {
    dotsContainer.replaceChildren();
    slides.forEach((slide, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute(
        "aria-label",
        `Show ${slide.place.displayName || "restaurant"} photo`,
      );
      dot.setAttribute(
        "aria-current",
        index === activeIndex ? "true" : "false",
      );
      dot.addEventListener("click", () => showSlide(index, true));
      dotsContainer.appendChild(dot);
    });
  }

  function renderError(error) {
    const apiKey = String(window.GOOGLE_MAPS_API_KEY || "").trim();
    let detail = error instanceof Error ? error.message : String(error || "");
    if (apiKey) detail = detail.split(apiKey).join("[redacted]");
    console.error(
      "[RestaurantHero] Featured restaurant search failed.",
      detail,
    );
    nameElement.textContent = "Featured restaurants are unavailable";
    descriptionElement.textContent =
      "The live restaurant listings below may still be available.";
    placeholder.textContent = "Restaurant photo unavailable.";
    placeholder.hidden = false;
    factsElement.replaceChildren();
    retryButton.hidden = false;
    viewButton.disabled = true;
    directionsLink.hidden = true;
    photoLink.hidden = true;
    previousButton.disabled = true;
    nextButton.disabled = true;
    toggleButton.disabled = true;
  }

  async function loadSlides() {
    retryButton.hidden = true;
    nameElement.textContent = "Finding restaurants near campus…";
    descriptionElement.textContent =
      "Live restaurant information and photos from Google Maps.";
    placeholder.textContent = "Loading real restaurant photos…";
    placeholder.hidden = false;
    try {
      if (!window.NaviMapsLoader) {
        throw new Error("The shared Google Maps loader is not available.");
      }
      placesLibrary =
        placesLibrary || (await window.NaviMapsLoader.loadPlacesLibrary());
      const { places } = await placesLibrary.Place.searchNearby({
        fields: placesFields,
        includedTypes: [
          "restaurant",
          "cafe",
          "food_court",
          "meal_takeaway",
          "fast_food_restaurant",
          "pizza_restaurant",
        ],
        locationRestriction: {
          center: campus,
          radius: nearbyRadiusMeters,
        },
        maxResultCount: resultLimit,
        rankPreference: "POPULARITY",
      });
      slides = Array.isArray(places)
        ? places.map((place) => ({
            place,
            photo: place.photos && place.photos.length ? place.photos[0] : null,
          }))
        : [];
      if (!slides.length) {
        nameElement.textContent = "No nearby restaurants found";
        descriptionElement.textContent =
          "Try a food search below to explore more of Wrocław.";
        placeholder.textContent = "No restaurant photo to display.";
        placeholder.hidden = false;
        viewButton.disabled = true;
        directionsLink.hidden = true;
        photoLink.hidden = true;
        previousButton.disabled = true;
        nextButton.disabled = true;
        toggleButton.disabled = true;
        return;
      }

      renderDots();
      showSlide(0, false);
      updateTimer();
    } catch (error) {
      renderError(error);
    }
  }

  previousButton.addEventListener("click", () =>
    showSlide(activeIndex - 1, true),
  );
  nextButton.addEventListener("click", () => showSlide(activeIndex + 1, true));
  toggleButton.addEventListener("click", () => {
    slideshowPaused = !slideshowPaused;
    const icon = toggleButton.querySelector(".material-symbols-outlined");
    const label = slideshowPaused ? "Play slideshow" : "Pause slideshow";
    toggleButton.setAttribute("aria-label", label);
    if (icon) icon.textContent = slideshowPaused ? "play_arrow" : "pause";
    updateTimer();
  });
  retryButton.addEventListener("click", () => void loadSlides());
  viewButton.addEventListener("click", () => {
    const slide = slides[activeIndex];
    if (!slide) return;
    window.dispatchEvent(
      new CustomEvent("navi-restaurant-select", {
        detail: { place: slide.place },
      }),
    );
  });
  hero.addEventListener("pointerenter", () => {
    pointerInside = true;
    updateTimer();
  });
  hero.addEventListener("pointerleave", () => {
    pointerInside = false;
    updateTimer();
  });
  hero.addEventListener("focusin", () => {
    focusInside = true;
    updateTimer();
  });
  hero.addEventListener("focusout", (event) => {
    if (!hero.contains(event.relatedTarget)) {
      focusInside = false;
      updateTimer();
    }
  });
  document.addEventListener("visibilitychange", updateTimer);
  reducedMotion.addEventListener("change", updateTimer);
  window.addEventListener("navi-maps-auth-failure", renderError);

  void loadSlides();
})();
