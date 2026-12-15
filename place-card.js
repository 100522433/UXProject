/* ==========================================================================
   Navi Wrocławska — Shared Place Card & Feature Extraction Module
   ========================================================================== */
(function initNaviPlaceCard(global) {
  'use strict';

  const PLACE_DETAIL_FIELDS = [
    'regularOpeningHours',
    'currentOpeningHours',
    'utcOffsetMinutes',
    'priceLevel',
    'priceRange',
    'isReservable',
    'hasDineIn',
    'hasTakeout',
    'hasDelivery',
    'servesBeer',
    'servesWine',
    'servesCocktails',
    'servesBreakfast',
    'servesLunch',
    'servesDinner',
    'servesVegetarianFood',
    'servesCoffee',
    'servesDessert',
    'hasRestroom',
    'hasOutdoorSeating',
    'isGoodForGroups',
    'hasLiveMusic',
    'isGoodForWatchingSports',
    'paymentOptions',
    'accessibilityOptions',
    'parkingOptions'
  ];

  const PLACE_LIST_FIELDS = [
    'id',
    'displayName',
    'formattedAddress',
    'location',
    'photos',
    'rating',
    'userRatingCount',
    'primaryType',
    'primaryTypeDisplayName',
    'types',
    'businessStatus',
    'regularOpeningHours',
    'utcOffsetMinutes',
    'priceLevel',
    'priceRange'
  ];

  // In-memory cache of enriched place objects by place.id
  const enrichedCache = new Map();
  const pendingEnrich = new Map();

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function isShoppingType(place) {
    const pt = String(place?.primaryType || '').toLowerCase();
    const types = Array.isArray(place?.types) ? place.types.map((t) => String(t).toLowerCase()) : [];
    const shoppingSet = new Set([
      'supermarket', 'grocery_store', 'convenience_store', 'shopping_mall',
      'department_store', 'clothing_store', 'electronics_store', 'book_store',
      'drugstore', 'pharmacy', 'hardware_store', 'home_goods_store', 'shoe_store',
      'sporting_goods_store', 'store', 'market'
    ]);
    if (shoppingSet.has(pt)) return true;
    return types.some((t) => shoppingSet.has(t));
  }

  function isGroceryPlace(place) {
    const types = [
      place?.primaryType,
      ...(Array.isArray(place?.types) ? place.types : []),
    ]
      .filter(Boolean)
      .map((type) => String(type).toLowerCase());
    if (types.some((type) => ["shopping_mall", "department_store"].includes(type))) {
      return false;
    }

    return (
      types.some((type) =>
        [
          "supermarket",
          "grocery_store",
          "discount_store",
          "convenience_store",
          "market",
          "asian_grocery_store",
        ].includes(type),
      ) ||
      /\b(supermarket|grocery|food market|convenience store)\b/i.test(
        [
          place?.primaryTypeDisplayName,
          place?.displayName,
        ]
          .filter(Boolean)
          .join(" "),
      )
    );
  }

  function appendHighlightedOfferText(container, text) {
    const parts = String(text || "").split(/(\d+(?:[.,]\d+)?\s*(?:%|PLN))/gi);
    parts.forEach((part) => {
      if (/^\d+(?:[.,]\d+)?\s*(?:%|PLN)$/i.test(part)) {
        container.appendChild(makeEl("strong", "", part));
      } else {
        container.appendChild(document.createTextNode(part));
      }
    });
  }

  /**
   * Format actual priceRange or priceLevel without inventing PLN ranges.
   */
  function formatPlacePrice(place) {
    const pr = place?.priceRange;
    if (pr && (pr.startPrice || pr.endPrice)) {
      const currency = pr.startPrice?.currencyCode || pr.endPrice?.currencyCode || 'PLN';
      const start = pr.startPrice?.units != null ? Number(pr.startPrice.units) : null;
      const end = pr.endPrice?.units != null ? Number(pr.endPrice.units) : null;
      if (start !== null && end !== null) {
        return { text: `${start}–${end} ${currency}`, available: true };
      }
      if (start !== null) {
        return { text: `From ${start} ${currency}`, available: true };
      }
      if (end !== null) {
        return { text: `Up to ${end} ${currency}`, available: true };
      }
    }

    const level = place?.priceLevel;
    if (level !== undefined && level !== null && level !== '') {
      const map = {
        FREE: 'Free',
        INEXPENSIVE: '$ (Inexpensive)',
        MODERATE: '$$ (Moderate)',
        EXPENSIVE: '$$$ (Expensive)',
        VERY_EXPENSIVE: '$$$$ (Very Expensive)',
        PRICE_LEVEL_FREE: 'Free',
        PRICE_LEVEL_INEXPENSIVE: '$ (Inexpensive)',
        PRICE_LEVEL_MODERATE: '$$ (Moderate)',
        PRICE_LEVEL_EXPENSIVE: '$$$ (Expensive)',
        PRICE_LEVEL_VERY_EXPENSIVE: '$$$$ (Very Expensive)'
      };
      if (typeof level === 'number') {
        const symbols = ['Free', '$', '$$', '$$$', '$$$$'];
        if (symbols[level]) return { text: symbols[level], available: true };
      }
      if (map[String(level)]) {
        return { text: map[String(level)], available: true };
      }
    }

    return { text: 'Price unavailable', available: false };
  }

  /**
   * Determine opening status using actual opening hours and timezone.
   */
  function getOpeningStatus(place) {
    if (!place) return { text: 'Hours unavailable', state: 'unknown' };

    const hours = place.currentOpeningHours || place.regularOpeningHours;
    if (hours && typeof hours.openNow === 'boolean') {
      return hours.openNow
        ? { text: 'Open now', state: 'open' }
        : { text: 'Closed', state: 'closed' };
    }

    return { text: 'Hours unavailable', state: 'unknown' };
  }

  /**
   * Extract categorized features confirmed by the Google Places API.
   * Null/undefined values are never treated as confirmed.
   */
  function extractPlaceFeatures(place, contextType) {
    if (!place) return [];
    const shopping = contextType === 'shopping' || isShoppingType(place);
    const categories = [];

    // 1. Service options
    const serviceOptions = [];
    if (place.hasDineIn === true && !shopping) serviceOptions.push('Dine-in');
    if (place.hasTakeout === true) serviceOptions.push('Takeout');
    if (place.hasDelivery === true) serviceOptions.push('Delivery');
    if (place.isReservable === true && !shopping) serviceOptions.push('Reservations');
    if (serviceOptions.length) {
      categories.push({
        key: 'service',
        label: 'Service options',
        icon: 'room_service',
        tags: serviceOptions
      });
    }

    // 2. Offerings (adapted to place type)
    const offerings = [];
    if (!shopping) {
      if (place.servesBeer === true) offerings.push('Beer');
      if (place.servesWine === true) offerings.push('Wine');
      if (place.servesCocktails === true) offerings.push('Cocktails');
      if (place.servesCoffee === true) offerings.push('Coffee');
      if (place.servesBreakfast === true) offerings.push('Breakfast');
      if (place.servesLunch === true) offerings.push('Lunch');
      if (place.servesDinner === true) offerings.push('Dinner');
      if (place.servesVegetarianFood === true) offerings.push('Vegetarian');
      if (place.servesDessert === true) offerings.push('Dessert');
    }
    if (offerings.length) {
      categories.push({
        key: 'offerings',
        label: 'Offerings',
        icon: 'local_bar',
        tags: offerings
      });
    }

    // 3. Amenities
    const amenities = [];
    if (place.hasRestroom === true) amenities.push('Restroom');
    if (place.hasOutdoorSeating === true && !shopping) amenities.push('Outdoor seating');

    const acc = place.accessibilityOptions;
    if (acc) {
      if (acc.hasWheelchairAccessibleEntrance === true) amenities.push('Wheelchair entrance');
      if (acc.hasWheelchairAccessibleRestroom === true) amenities.push('Accessible restroom');
      if (acc.hasWheelchairAccessibleParking === true) amenities.push('Accessible parking');
      if (acc.hasWheelchairAccessibleSeating === true && !shopping) amenities.push('Accessible seating');
    }

    const park = place.parkingOptions;
    if (park) {
      if (park.hasFreeParkingLot === true || park.hasFreeStreetParking === true || park.hasFreeGarageParking === true) {
        amenities.push('Free parking');
      } else if (park.hasPaidParkingLot === true || park.hasPaidStreetParking === true || park.hasPaidGarageParking === true) {
        amenities.push('Paid parking');
      }
      if (park.hasValetParking === true) amenities.push('Valet parking');
    }

    if (amenities.length) {
      categories.push({
        key: 'amenities',
        label: 'Amenities',
        icon: 'chair',
        tags: amenities
      });
    }

    // 4. Known for
    const knownFor = [];
    if (!shopping) {
      if (place.isGoodForGroups === true) knownFor.push('Good for groups');
      if (place.hasLiveMusic === true) knownFor.push('Live music');
      if (place.isGoodForWatchingSports === true) knownFor.push('Sports');
    }
    if (knownFor.length) {
      categories.push({
        key: 'knownFor',
        label: 'Known for',
        icon: 'auto_awesome',
        tags: knownFor
      });
    }

    // 5. Payment methods
    const paymentMethods = [];
    const pay = place.paymentOptions;
    if (pay) {
      if (pay.acceptsCreditCards === true) paymentMethods.push('Credit cards');
      if (pay.acceptsDebitCards === true) paymentMethods.push('Debit cards');
      if (pay.acceptsNfc === true) paymentMethods.push('Contactless / NFC');
      if (pay.acceptsCashOnly === true) paymentMethods.push('Cash only');
    }
    if (paymentMethods.length) {
      categories.push({
        key: 'payment',
        label: 'Payment methods',
        icon: 'credit_card',
        tags: paymentMethods
      });
    }

    return categories;
  }

  /**
   * Lazily enrich a place with DETAIL_FIELDS if not already fetched.
   */
  async function enrichPlaceDetails(place) {
    if (!place || !place.id) return place;
    if (enrichedCache.has(place.id)) {
      return enrichedCache.get(place.id);
    }
    if (pendingEnrich.has(place.id)) {
      return pendingEnrich.get(place.id);
    }

    // Check if detail fields are already present
    const hasSomeDetails =
      place.paymentOptions !== undefined ||
      place.hasDineIn !== undefined ||
      place.hasRestroom !== undefined ||
      place.servesBeer !== undefined;

    if (hasSomeDetails || typeof place.fetchFields !== 'function') {
      enrichedCache.set(place.id, place);
      return place;
    }

    const promise = place
      .fetchFields({ fields: PLACE_DETAIL_FIELDS })
      .then(() => {
        enrichedCache.set(place.id, place);
        pendingEnrich.delete(place.id);
        return place;
      })
      .catch(() => {
        pendingEnrich.delete(place.id);
        return place;
      });

    pendingEnrich.set(place.id, promise);
    return promise;
  }

  /**
   * Render the feature categories into a container element.
   */
  function renderFeaturesInto(container, place, contextType) {
    if (!container) return;
    const categories = extractPlaceFeatures(place, contextType);
    container.replaceChildren();

    if (!categories.length) {
      container.hidden = true;
      return;
    }

    container.hidden = false;
    categories.forEach((cat) => {
      const group = makeEl('div', 'navi-card-feature-group');
      const header = makeEl('div', 'navi-card-feature-header');
      const icon = makeEl('span', 'material-symbols-outlined navi-card-feature-icon', cat.icon);
      icon.setAttribute('aria-hidden', 'true');
      header.appendChild(icon);
      header.appendChild(makeEl('span', 'navi-card-feature-label', cat.label));
      group.appendChild(header);

      const tagsWrap = makeEl('div', 'navi-card-feature-tags');
      cat.tags.forEach((tagText) => {
        tagsWrap.appendChild(makeEl('span', 'navi-card-feature-tag', tagText));
      });
      group.appendChild(tagsWrap);
      container.appendChild(group);
    });
  }

  function makeLucideIcon(name, fallbackName, className) {
    if (global.lucide && typeof global.lucide.createIcons === "function") {
      const icon = makeEl("i", className || "");
      icon.setAttribute("data-lucide", name);
      icon.setAttribute("aria-hidden", "true");
      return icon;
    }

    const icon = makeEl(
      "span",
      `material-symbols-outlined ${className || ""}`,
      fallbackName,
    );
    icon.setAttribute("aria-hidden", "true");
    return icon;
  }

  function getLiveRestaurantOpeningText(place) {
    const hours = place.currentOpeningHours || place.regularOpeningHours;
    const descriptions =
      hours && Array.isArray(hours.weekdayDescriptions)
        ? hours.weekdayDescriptions
        : [];
    const weekday = new Intl.DateTimeFormat("en-US", {
      weekday: "long",
    }).format(new Date());
    const today = descriptions.find((line) =>
      String(line).toLowerCase().startsWith(`${weekday.toLowerCase()}:`),
    );
    if (today) return today.slice(today.indexOf(":") + 1).trim();

    const periods = hours && Array.isArray(hours.periods) ? hours.periods : [];
    const todayPeriod = periods.find(
      (period) => period.open && period.open.day === new Date().getDay(),
    );
    if (todayPeriod) {
      const formatTime = (time) => {
        if (!time || !/^\d{4}$/.test(String(time))) return "";
        const hour = Number(time.slice(0, 2));
        const minute = Number(time.slice(2));
        return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${
          hour >= 12 ? "PM" : "AM"
        }`;
      };
      const open = formatTime(todayPeriod.open.time);
      const close = formatTime(todayPeriod.close && todayPeriod.close.time);
      if (open && close) return `${open} – ${close}`;
    }

    return "";
  }

  function getRestaurantOpenStatus(place, details) {
    const liveStatus = getOpeningStatus(place);
    if (liveStatus.state !== "unknown") {
      return { ...liveStatus, isDemo: false };
    }

    if (!details || !details.openingHours) {
      return { text: "Hours unavailable", state: "unknown", isDemo: false };
    }
    const opening = details.openingHours;
    if (
      Number.isFinite(opening.openMinutes) &&
      Number.isFinite(opening.closeMinutes)
    ) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const isOpen =
        currentMinutes >= opening.openMinutes &&
        currentMinutes < opening.closeMinutes;
      return {
        text: isOpen ? "Open now" : "Closed",
        state: isOpen ? "open" : "closed",
        isDemo: true,
      };
    }
    return { text: "Hours unavailable", state: "unknown", isDemo: true };
  }

  function createTransportCard({
    walkingTitle,
    walkingDetail,
    transitTitle,
    transitDetail,
    transitNote,
    transitIcon,
  }) {
    const panel = makeEl("section", "navi-restaurant-transport");

    const columns = makeEl("div", "navi-restaurant-transport-columns");
    const walking = makeEl("div", "navi-restaurant-transport-item");
    walking.appendChild(
      makeLucideIcon("footprints", "directions_walk", "navi-restaurant-icon"),
    );
    const walkingCopy = makeEl("div", "navi-restaurant-transport-copy");
    walkingCopy.appendChild(makeEl("strong", "", walkingTitle));
    if (walkingDetail) {
      walkingCopy.appendChild(makeEl("span", "", walkingDetail));
    }
    walking.appendChild(walkingCopy);
    columns.appendChild(walking);

    columns.appendChild(
      makeEl("span", "navi-restaurant-transport-divider"),
    );

    const transitItem = makeEl("div", "navi-restaurant-transport-item");
    transitItem.appendChild(
      makeLucideIcon(transitIcon, "directions_transit", "navi-restaurant-icon"),
    );
    const transitCopy = makeEl("div", "navi-restaurant-transport-copy");
    transitCopy.appendChild(makeEl("strong", "", transitTitle));
    if (transitDetail) {
      transitCopy.appendChild(makeEl("span", "", transitDetail));
    }
    if (transitNote) {
      transitCopy.appendChild(makeEl("small", "", transitNote));
    }
    transitItem.appendChild(transitCopy);
    columns.appendChild(transitItem);
    panel.appendChild(columns);
    return panel;
  }

  function createRestaurantTransport(details) {
    if (
      !details ||
      !details.transport ||
      !details.transport.walkingMinutes ||
      !details.transport.transit
    ) {
      return null;
    }
    const route = details.transport;
    const transit = route.transit;
    const mode = transit.mode === "mixed" ? "transit" : transit.mode;
    const transitIcon =
      transit.mode === "bus"
        ? "bus-front"
        : transit.mode === "tram"
          ? "tram-front"
          : "route";

    return createTransportCard({
      walkingTitle: `${route.walkingMinutes} min walk`,
      walkingDetail: `${route.walkingDistanceMeters.toLocaleString()} m`,
      transitTitle:
        transit.kind === "direct" ? `Direct ${mode}` : "With transfer",
      transitDetail: `${transit.lines.length > 1 ? "Lines" : "Line"} ${transit.lines.join(" → ")}`,
      transitNote: `About ${transit.durationMinutes} min`,
      transitIcon,
    });
  }

  function createSupermarketTransport(transportInfo) {
    if (
      !transportInfo ||
      !(
        transportInfo.walkingDuration ||
        transportInfo.walkingDistance ||
        transportInfo.transitDuration
      )
    ) {
      return null;
    }
    return createTransportCard({
      walkingTitle: transportInfo.walkingDuration || "Walking estimate unavailable",
      walkingDetail: transportInfo.walkingDistance,
      transitTitle: "Public transit",
      transitDetail:
        transportInfo.transitDuration || "Transit estimate unavailable",
      transitNote: "Line information unavailable",
      transitIcon: "bus-front",
    });
  }

  function createRestaurantInfo(details, place) {
    const row = makeEl("div", "navi-restaurant-info-row");
    const hours = makeEl("section", "navi-restaurant-info-box");
    const hoursHeader = makeEl("div", "navi-restaurant-info-heading");
    hoursHeader.appendChild(
      makeLucideIcon("clock-3", "schedule", "navi-restaurant-icon"),
    );
    hoursHeader.appendChild(makeEl("span", "", "Opening hours"));
    hours.appendChild(hoursHeader);

    const openStatus = getRestaurantOpenStatus(place, details);
    const status = makeEl(
      "strong",
      `navi-restaurant-open-status is-${openStatus.state}`,
      openStatus.text,
    );
    hours.appendChild(status);
    const liveHoursText = getLiveRestaurantOpeningText(place);
    const demoHoursLabel =
      details && details.openingHours ? details.openingHours.label : "";
    hours.appendChild(
      makeEl(
        "p",
        "navi-restaurant-info-detail",
        liveHoursText || demoHoursLabel || "Hours unavailable",
      ),
    );
    const price = makeEl("section", "navi-restaurant-info-box");
    const priceHeader = makeEl("div", "navi-restaurant-info-heading");
    priceHeader.appendChild(
      makeLucideIcon("coins", "payments", "navi-restaurant-icon"),
    );
    priceHeader.appendChild(makeEl("span", "", "Avg. price"));
    price.appendChild(priceHeader);

    const actualPriceRange =
      place.priceRange &&
      (place.priceRange.startPrice || place.priceRange.endPrice)
        ? formatPlacePrice(place)
        : null;
    const hasExactPrice =
      actualPriceRange && actualPriceRange.available === true;
    price.appendChild(
      makeEl(
        "strong",
        "navi-restaurant-average-price",
        hasExactPrice
          ? actualPriceRange.text
          : details && details.averagePrice
            ? details.averagePrice
            : "Price unavailable",
      ),
    );
    const priceSource = makeEl(
      "span",
      "navi-restaurant-info-source",
      hasExactPrice ? "Google Places" : "",
    );
    priceSource.hidden = !hasExactPrice;
    price.appendChild(priceSource);
    if (!hasExactPrice && place.priceLevel) {
      const priceTier = formatPlacePrice({ priceLevel: place.priceLevel });
      if (priceTier.available) {
        price.appendChild(
          makeEl(
            "small",
            "navi-restaurant-google-price-tier",
            `Google price tier: ${priceTier.text}`,
          ),
        );
      }
    }

    row.appendChild(hours);
    row.appendChild(price);
    return {
      row,
      priceValue: price.querySelector(".navi-restaurant-average-price"),
      priceSource,
    };
  }

  function createNightlifeTransport(transportInfo) {
    if (!transportInfo) return null;
    const walkingTitle =
      transportInfo.walkingDuration || "Walking estimate unavailable";
    const transitTitle =
      transportInfo.transitDuration || "Transit estimate unavailable";
    if (
      walkingTitle === "Walking estimate unavailable" &&
      transitTitle === "Transit estimate unavailable"
    ) {
      return null;
    }
    return createTransportCard({
      walkingTitle,
      walkingDetail: transportInfo.walkingDistance,
      transitTitle,
      transitDetail: transportInfo.transitType || "Public transportation",
      transitIcon: transportInfo.transitIcon || "bus-front",
    });
  }

  function createNightlifeInfo(place) {
    const row = makeEl("div", "navi-nightlife-info-row");
    const hours = makeEl("section", "navi-nightlife-info-box");
    const hoursHeader = makeEl("div", "navi-nightlife-info-heading");
    hoursHeader.appendChild(
      makeLucideIcon("clock-3", "schedule", "navi-restaurant-icon"),
    );
    hoursHeader.appendChild(makeEl("span", "", "Opening hours"));
    hours.appendChild(hoursHeader);

    const openStatus = getOpeningStatus(place);
    const hasOpenNow =
      place &&
      ((place.currentOpeningHours &&
        typeof place.currentOpeningHours.openNow === "boolean") ||
        (place.regularOpeningHours &&
          typeof place.regularOpeningHours.openNow === "boolean"));
    if (hasOpenNow) {
      const status = makeEl(
        "strong",
        `navi-nightlife-open-status is-${openStatus.state}`,
        openStatus.text,
      );
      hours.appendChild(status);
    }
    const liveHoursText = getLiveRestaurantOpeningText(place);
    if (liveHoursText) {
      hours.appendChild(
        makeEl("p", "navi-nightlife-info-detail", liveHoursText),
      );
    }
    if (hasOpenNow || liveHoursText) row.appendChild(hours);

    const actualPriceRange =
      place.priceRange &&
      (place.priceRange.startPrice || place.priceRange.endPrice)
        ? formatPlacePrice(place)
        : null;
    if (actualPriceRange && actualPriceRange.available) {
      row.classList.add("has-price");
      const price = makeEl("section", "navi-nightlife-info-box navi-nightlife-price");
      const priceHeader = makeEl("div", "navi-nightlife-info-heading");
      priceHeader.appendChild(
        makeLucideIcon("badge-dollar-sign", "sell", "navi-restaurant-icon"),
      );
      priceHeader.appendChild(makeEl("span", "", "Price range"));
      price.appendChild(priceHeader);
      price.appendChild(
        makeEl("strong", "navi-nightlife-price-value", actualPriceRange.text),
      );
      row.appendChild(price);
    }
    return {
      row,
      status: hours.querySelector(".navi-nightlife-open-status"),
      hoursDetail: hours.querySelector(".navi-nightlife-info-detail"),
    };
  }

  function updateNightlifeHours(place, info) {
    if (!info || !info.status) return;
    const status = getOpeningStatus(place);
    const hasOpenNow =
      place &&
      ((place.currentOpeningHours &&
        typeof place.currentOpeningHours.openNow === "boolean") ||
        (place.regularOpeningHours &&
          typeof place.regularOpeningHours.openNow === "boolean"));
    info.status.hidden = !hasOpenNow;
    if (hasOpenNow) {
      info.status.className = `navi-nightlife-open-status is-${status.state}`;
      info.status.textContent = status.text;
    }
  }

  function createSupermarketInfo(groceryBasketInfo, place) {
    const row = makeEl("div", "navi-restaurant-info-row");
    const hours = makeEl("section", "navi-restaurant-info-box");
    const hoursHeader = makeEl("div", "navi-restaurant-info-heading");
    hoursHeader.appendChild(
      makeLucideIcon("clock-3", "schedule", "navi-restaurant-icon"),
    );
    hoursHeader.appendChild(makeEl("span", "", "Opening hours"));
    hours.appendChild(hoursHeader);

    const openStatus = getOpeningStatus(place);
    const hasOpenNow =
      place &&
      ((place.currentOpeningHours &&
        typeof place.currentOpeningHours.openNow === "boolean") ||
        (place.regularOpeningHours &&
          typeof place.regularOpeningHours.openNow === "boolean"));
    const status = makeEl(
      "strong",
      `navi-restaurant-open-status is-${openStatus.state}`,
      hasOpenNow ? openStatus.text : "",
    );
    if (hasOpenNow) hours.appendChild(status);
    else status.hidden = true;
    const liveHoursText = getLiveRestaurantOpeningText(place);
    const hoursDetail = makeEl(
      "p",
      "navi-restaurant-info-detail",
      liveHoursText,
    );
    if (liveHoursText) hours.appendChild(hoursDetail);
    else hoursDetail.hidden = true;
    if (!hasOpenNow && !liveHoursText) hours.hidden = true;

    const hasReferenceBasket =
      groceryBasketInfo &&
      groceryBasketInfo.kind === "reference" &&
      Number.isFinite(groceryBasketInfo.valuePln);
    if (!hours.hidden) row.appendChild(hours);
    if (hasReferenceBasket) {
      row.classList.add("has-basket");
      const basket = makeEl("section", "navi-restaurant-info-box navi-supermarket-basket");
      const basketHeader = makeEl("div", "navi-restaurant-info-heading");
      basketHeader.appendChild(
        makeLucideIcon(
          "shopping-basket",
          "shopping_basket",
          "navi-restaurant-icon",
        ),
      );
      basketHeader.appendChild(makeEl("span", "", "Grocery basket"));
      basket.appendChild(basketHeader);
      basket.appendChild(
        makeEl(
          "strong",
          "navi-restaurant-average-price",
          `~${groceryBasketInfo.valuePln.toFixed(0)} PLN`,
        ),
      );
      row.appendChild(basket);
    } else {
      row.classList.add("basket-unavailable");
    }
    return { row, hours, status, hoursDetail };
  }

  function updateSupermarketHours(place, info) {
    const status = getOpeningStatus(place);
    const hasOpenNow =
      place &&
      ((place.currentOpeningHours &&
        typeof place.currentOpeningHours.openNow === "boolean") ||
        (place.regularOpeningHours &&
          typeof place.regularOpeningHours.openNow === "boolean"));
    info.status.hidden = !hasOpenNow;
    if (hasOpenNow) {
      info.status.className = `navi-restaurant-open-status is-${status.state}`;
      info.status.textContent = status.text;
    }
    const liveHoursText = getLiveRestaurantOpeningText(place);
    info.hoursDetail.textContent = liveHoursText;
    info.hoursDetail.hidden = !liveHoursText;
    if (info.hours) info.hours.hidden = !hasOpenNow && !liveHoursText;
    if (info.row) info.row.hidden = info.hours.hidden && !info.row.querySelector(".navi-supermarket-basket");
  }

  function createOfferSection(heading, offerText) {
    const offer = makeEl("section", "navi-restaurant-offer");
    const iconColumn = makeEl("div", "navi-restaurant-offer-icon-column");
    iconColumn.appendChild(
      makeLucideIcon("tag", "local_offer", "navi-restaurant-icon"),
    );
    offer.appendChild(iconColumn);
    offer.appendChild(makeEl("span", "navi-restaurant-offer-divider"));

    const content = makeEl("div", "navi-restaurant-offer-content");
    content.appendChild(makeEl("strong", "", heading));
    const text = makeEl("p", "navi-restaurant-offer-text");
    appendHighlightedOfferText(text, offerText);
    content.appendChild(text);
    offer.appendChild(content);
    offer.appendChild(
      makeLucideIcon(
        "shopping-bag",
        "shopping_bag",
        "navi-restaurant-offer-decoration",
      ),
    );
    return offer;
  }

  function updateRestaurantPrice(place, priceValue, priceSource) {
    if (!place.priceRange) return;
    const price = formatPlacePrice(place);
    if (!price.available) return;
    priceValue.textContent = price.text;
    priceSource.textContent = "Google Places";
    priceSource.hidden = false;
  }

  function updateLucideIcons(root) {
    if (global.lucide && typeof global.lucide.createIcons === "function") {
      global.lucide.createIcons({ root });
    }
  }

  /**
   * Build a redesigned Navi Wrocławska place card.
   */
  function buildPlaceCard(place, options = {}) {
    const {
      categoryFallback = 'Place',
      fallbackIcon = 'place',
      directionsUrl = '',
      isFavourite = false,
      onToggleFavourite = null,
      onViewDetails = null,
      onDirectionsClick = null,
      appendAttribution = null,
      contextType = 'general',
      lazyEnrich = true,
      demoDetails = null,
      recommendationLabel = "",
      groceryBasketInfo = null,
      shoppingOffer = "",
      transportInfo = null,
    } = options;

    const isRestaurant = contextType === "restaurant";
    const isNightlifeCard = contextType === "nightlife";
    const isShoppingCard = contextType === "shopping";
    const isSupermarketCard =
      isShoppingCard && isGroceryPlace(place);
    const restaurantDetails =
      isRestaurant &&
      (demoDetails ||
        (global.NaviRestaurantCardDemoData &&
          global.NaviRestaurantCardDemoData.getDetails(place)));
    const supermarketEnrichment =
      isSupermarketCard &&
      global.NaviStudentData &&
      typeof global.NaviStudentData.getSupermarketEnrichment === "function"
        ? global.NaviStudentData.getSupermarketEnrichment(place.displayName)
        : null;
    const storeOffer =
      shoppingOffer || (supermarketEnrichment && supermarketEnrichment.loyalty) || "";
    const card = makeEl(
      "article",
      `discovery-card navi-place-card${
        isRestaurant ? " navi-restaurant-card" : ""
      }${isNightlifeCard ? " navi-nightlife-card" : ""}${
        isShoppingCard ? " navi-supermarket-card navi-shopping-card" : ""
      }`,
    );

    // 1. Full-width place image
    const media = makeEl('div', 'discovery-card-media');
    const photo = Array.isArray(place.photos) ? place.photos[0] : null;
    let photoUrl =
      photo && typeof photo.getURI === "function"
        ? photo.getURI({ maxWidth: 720, maxHeight: 450 })
        : "";
    if (
      !photoUrl &&
      isRestaurant &&
      restaurantDetails &&
      restaurantDetails.imageFallback
    ) {
      photoUrl = restaurantDetails.imageFallback;
    }

    const mediaLink = document.createElement(directionsUrl ? 'a' : 'div');
    mediaLink.className = 'discovery-card-media-link';
    if (directionsUrl) {
      mediaLink.href = directionsUrl;
      mediaLink.target = '_blank';
      mediaLink.rel = 'noopener noreferrer';
      mediaLink.setAttribute('aria-label', `Get directions to ${place.displayName || 'place'}`);
      if (onDirectionsClick) mediaLink.addEventListener('click', onDirectionsClick);
    }

    if (photoUrl) {
      const img = makeEl('img', 'discovery-card-image');
      img.src = photoUrl;
      img.alt = place.displayName || 'Place in Wrocław';
      img.loading = 'lazy';
      mediaLink.appendChild(img);
    } else {
      const placeholder = makeEl('div', 'discovery-card-fallback');
      const icon = makeEl('span', 'material-symbols-outlined text-[40px]', fallbackIcon);
      icon.setAttribute('aria-hidden', 'true');
      placeholder.appendChild(icon);
      mediaLink.appendChild(placeholder);
    }
    media.appendChild(mediaLink);

    // 2. Category label (top-left) & 3. Favourite heart button (top-right)
    const topBar = makeEl('div', 'discovery-card-top-bar');
    const categoryText =
      place.primaryTypeDisplayName ||
      (restaurantDetails && restaurantDetails.category) ||
      categoryFallback;
    const categoryBadge = makeEl(
      "span",
      `discovery-card-category${
        isRestaurant ? " navi-restaurant-category" : ""
      }`,
    );
    if (isRestaurant) {
      const cuisineIcon = {
        african: "utensils",
        asian: "utensils",
        cafe: "coffee",
        fastFood: "sandwich",
        indian: "utensils",
        italian: "pizza",
        pastry: "cake-slice",
        polish: "utensils",
        turkish: "utensils",
        vegetarian: "leaf",
      }[restaurantDetails && restaurantDetails.cuisine] || "utensils";
      categoryBadge.appendChild(
        makeLucideIcon(cuisineIcon, fallbackIcon, "navi-restaurant-icon"),
      );
      categoryBadge.appendChild(makeEl("span", "", categoryText));
    } else {
      categoryBadge.textContent = categoryText;
    }
    topBar.appendChild(categoryBadge);

    const favBtn = makeEl('button', 'discovery-card-favourite');
    favBtn.type = 'button';
    favBtn.setAttribute('aria-pressed', isFavourite ? 'true' : 'false');
    favBtn.setAttribute('aria-label', isFavourite ? 'Remove from favourites' : 'Save to favourites');
    if (isRestaurant) {
      favBtn.appendChild(
        makeLucideIcon("heart", "favorite", "navi-restaurant-icon"),
      );
    } else {
      favBtn.appendChild(
        makeEl('span', 'material-symbols-outlined text-[18px]', 'favorite'),
      );
    }
    if (onToggleFavourite) {
      favBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        const nextState = onToggleFavourite(place, favBtn);
        if (typeof nextState === 'boolean') {
          favBtn.setAttribute('aria-pressed', nextState ? 'true' : 'false');
          favBtn.setAttribute('aria-label', nextState ? 'Remove from favourites' : 'Save to favourites');
        }
      });
    }
    topBar.appendChild(favBtn);
    media.appendChild(topBar);
    card.appendChild(media);

    // Card Body
    const body = makeEl('div', 'discovery-card-body');
    const contentTop = makeEl('div', 'navi-card-content-top');

    // 4. Place name
    const nameBtn = makeEl(
      "button",
      `discovery-card-title${isRestaurant ? " navi-restaurant-title" : ""}`,
      place.displayName || "Unnamed place",
    );
    nameBtn.type = 'button';
    if (onViewDetails) nameBtn.addEventListener('click', () => onViewDetails(place));
    contentTop.appendChild(nameBtn);

    // 5. Star rating and total review count
    if (isRestaurant) {
      const meta = makeEl("div", "discovery-card-meta navi-restaurant-rating");
      if (typeof place.rating === "number") {
        meta.appendChild(makeLucideIcon("star", "star", "navi-restaurant-star"));
        const reviewCount =
          typeof place.userRatingCount === "number"
            ? ` · ${place.userRatingCount.toLocaleString()} reviews`
            : "";
        meta.appendChild(
          document.createTextNode(`${place.rating.toFixed(1)}${reviewCount}`),
        );
      } else {
        meta.appendChild(
          makeEl("span", "navi-restaurant-unavailable", "Rating unavailable"),
        );
      }
      contentTop.appendChild(meta);
      if (recommendationLabel) {
        contentTop.appendChild(
          makeEl(
            "span",
            "navi-restaurant-recommendation-tag",
            recommendationLabel,
          ),
        );
      }
    } else if (isNightlifeCard && typeof place.rating === "number") {
      const meta = makeEl("div", "discovery-card-meta navi-nightlife-rating");
      meta.appendChild(makeLucideIcon("star", "star", "navi-nightlife-star"));
      const reviewCount =
        typeof place.userRatingCount === "number"
          ? ` · ${place.userRatingCount.toLocaleString()} reviews`
          : "";
      meta.appendChild(
        document.createTextNode(`${place.rating.toFixed(1)}${reviewCount}`),
      );
      contentTop.appendChild(meta);
    } else if (typeof place.rating === 'number') {
      const meta = makeEl(
        "div",
        `discovery-card-meta${
          isShoppingCard ? " navi-supermarket-rating" : ""
        }`,
      );
      const ratingEl = makeEl('span', 'discovery-card-rating');
      const star = makeEl('span', 'material-symbols-outlined', 'star');
      star.setAttribute('aria-hidden', 'true');
      ratingEl.appendChild(star);
      const countText = typeof place.userRatingCount === 'number'
        ? ` (${place.userRatingCount.toLocaleString()}${isShoppingCard ? " reviews" : ""})`
        : '';
      ratingEl.appendChild(document.createTextNode(`${place.rating.toFixed(1)}${countText}`));
      meta.appendChild(ratingEl);
      contentTop.appendChild(meta);
    }

    let priceChip = null;
    let restaurantPriceValue = null;
    let restaurantPriceSource = null;
    let supermarketInfo = null;
    let nightlifeInfo = null;
    if (isRestaurant) {
      const restaurantTransport = restaurantDetails
        ? createRestaurantTransport(restaurantDetails)
        : null;
      if (restaurantTransport) contentTop.appendChild(restaurantTransport);
      const restaurantInfo = createRestaurantInfo(restaurantDetails, place);
      contentTop.appendChild(restaurantInfo.row);
      restaurantPriceValue = restaurantInfo.priceValue;
      restaurantPriceSource = restaurantInfo.priceSource;

      if (restaurantDetails && restaurantDetails.offer) {
        contentTop.appendChild(
          createOfferSection("Student offer", restaurantDetails.offer),
        );
      }

      if (restaurantDetails) {
        const reasons = restaurantDetails.recommendations.slice(0, 3);
        const recommendationSection = makeEl(
          "section",
          "navi-restaurant-recommendation-section",
        );
        const recommendationHeading = makeEl(
          "div",
          "navi-restaurant-recommendation-heading",
        );
        recommendationHeading.appendChild(
          makeLucideIcon("award", "military_tech", "navi-restaurant-icon"),
        );
        recommendationHeading.appendChild(
          makeEl("strong", "", "Why we recommend it"),
        );
        recommendationSection.appendChild(recommendationHeading);
        const recommendations = makeEl(
          "ul",
          "navi-restaurant-recommendations",
        );
        reasons.forEach((reason) => {
          const item = makeEl("li");
          const check = makeEl("span", "navi-recommendation-check");
          check.appendChild(makeLucideIcon("check", "check"));
          item.appendChild(check);
          item.appendChild(makeEl("span", "", reason));
          recommendations.appendChild(item);
        });
        if (recommendations.childNodes.length) {
          recommendationSection.appendChild(recommendations);
          contentTop.appendChild(recommendationSection);
        }
      }
    } else if (isNightlifeCard) {
        const nightlifeTransport = createNightlifeTransport(transportInfo);
        if (nightlifeTransport) contentTop.appendChild(nightlifeTransport);

        nightlifeInfo = createNightlifeInfo(place);
        if (nightlifeInfo.row.childNodes.length) {
          contentTop.appendChild(nightlifeInfo.row);
        }

        const recommendationApi = global.NaviNightlifeCardData;
        if (
          recommendationApi &&
          typeof recommendationApi.getRecommendations === "function"
        ) {
          const reasons = recommendationApi.getRecommendations(place).slice(0, 2);
          const recommendationSection = makeEl(
            "section",
            "navi-nightlife-recommendation-section",
          );
          const heading = makeEl(
            "strong",
            "navi-nightlife-recommendation-heading",
            "Why we recommend it",
          );
          recommendationSection.appendChild(heading);
          const list = makeEl("ul", "navi-nightlife-recommendations");
          reasons.forEach((reason) => {
            const item = makeEl("li");
            const check = makeEl("span", "navi-nightlife-recommendation-check");
            check.appendChild(makeLucideIcon("check", "check"));
            item.appendChild(check);
            item.appendChild(makeEl("span", "", reason));
            list.appendChild(item);
          });
          recommendationSection.appendChild(list);
          contentTop.appendChild(recommendationSection);
        }
    } else if (isShoppingCard) {
      const supermarketTransport = createSupermarketTransport(transportInfo);
      if (supermarketTransport) {
        contentTop.appendChild(supermarketTransport);
      }
      supermarketInfo = createSupermarketInfo(
        isSupermarketCard ? groceryBasketInfo : null,
        place,
      );
      contentTop.appendChild(supermarketInfo.row);
      if (storeOffer) {
        contentTop.appendChild(
          createOfferSection("Shopping offers", storeOffer),
        );
      }
      const recommendationApi = global.NaviStudentData;
      if (
        recommendationApi &&
        typeof recommendationApi.getSupermarketRecommendations === "function"
      ) {
        const reasons =
          recommendationApi
            .getSupermarketRecommendations(place)
            .slice(0, 3);
        const recommendationSection = makeEl(
          "section",
          "navi-restaurant-recommendation-section",
        );
        const recommendationHeading = makeEl(
          "div",
          "navi-restaurant-recommendation-heading",
        );
        recommendationHeading.appendChild(
          makeLucideIcon("award", "military_tech", "navi-restaurant-icon"),
        );
        recommendationHeading.appendChild(
          makeEl("strong", "", "Why we recommend it"),
        );
        recommendationSection.appendChild(recommendationHeading);
        const recommendations = makeEl(
          "ul",
          "navi-restaurant-recommendations",
        );
        reasons.forEach((reason) => {
          const item = makeEl("li");
          const check = makeEl("span", "navi-recommendation-check");
          check.appendChild(makeLucideIcon("check", "check"));
          item.appendChild(check);
          item.appendChild(makeEl("span", "", reason));
          recommendations.appendChild(item);
        });
        recommendationSection.appendChild(recommendations);
        contentTop.appendChild(recommendationSection);
      }
    } else {
      if (place.formattedAddress) {
        const addrRow = makeEl('div', 'navi-card-address-row');
        const locIcon = makeEl('span', 'material-symbols-outlined navi-card-inline-icon', 'location_on');
        locIcon.setAttribute('aria-hidden', 'true');
        addrRow.appendChild(locIcon);
        addrRow.appendChild(makeEl('span', 'navi-card-address-text', place.formattedAddress));
        contentTop.appendChild(addrRow);
      }

      const hoursPriceRow = makeEl('div', 'navi-card-hours-price-row');
      const openInfo = getOpeningStatus(place);
      const hoursChip = makeEl('div', 'navi-card-info-pill');
      const clockIcon = makeEl('span', 'material-symbols-outlined navi-card-inline-icon', 'schedule');
      clockIcon.setAttribute('aria-hidden', 'true');
      hoursChip.appendChild(clockIcon);
      const statusSpan = makeEl(
        'span',
        openInfo.state === 'open'
          ? 'navi-status-open'
          : openInfo.state === 'closed'
            ? 'navi-status-closed'
            : 'navi-status-unknown',
        openInfo.text
      );
      hoursChip.appendChild(statusSpan);
      hoursPriceRow.appendChild(hoursChip);

      const priceInfo = formatPlacePrice(place);
      priceChip = makeEl('div', 'navi-card-info-pill');
      const priceIcon = makeEl('span', 'material-symbols-outlined navi-card-inline-icon', 'payments');
      priceIcon.setAttribute('aria-hidden', 'true');
      priceChip.appendChild(priceIcon);
      priceChip.appendChild(makeEl(
        'span',
        priceInfo.available ? 'navi-price-available' : 'navi-price-unavailable',
        priceInfo.text
      ));
      hoursPriceRow.appendChild(priceChip);
      contentTop.appendChild(hoursPriceRow);
    }

    const featuresContainer = makeEl('div', 'navi-card-features');
    if (!isRestaurant && !isShoppingCard && !isNightlifeCard) {
      renderFeaturesInto(featuresContainer, place, contextType);
      contentTop.appendChild(featuresContainer);
    }

    body.appendChild(contentTop);

    // 13. View Details and Get Directions buttons + compact attribution
    const bottomSection = makeEl('div', 'navi-card-bottom');

    const actions = makeEl(
      "div",
      `discovery-card-actions${
        isRestaurant ? " navi-restaurant-actions" : ""
      }${isNightlifeCard ? " navi-nightlife-actions" : ""}${
        isShoppingCard ? " navi-supermarket-actions" : ""
      }`,
    );
    if (isRestaurant || isShoppingCard || isNightlifeCard) {
      const detailsClass = isRestaurant
        ? "navi-restaurant-details-button"
        : isNightlifeCard
          ? "navi-nightlife-details-button"
          : "navi-supermarket-details-button";
      const directionsClass = isRestaurant
        ? "navi-restaurant-directions-button"
        : isNightlifeCard
          ? "navi-nightlife-directions-button"
          : "navi-supermarket-directions-button";
      const detailsButton = makeEl(
        "button",
        `discovery-card-btn-secondary ${detailsClass}`,
      );
      detailsButton.type = "button";
      detailsButton.appendChild(
        makeLucideIcon("info", "info", "navi-restaurant-icon"),
      );
      detailsButton.appendChild(document.createTextNode("View details"));
      if (typeof onViewDetails === "function") {
        detailsButton.addEventListener("click", () => onViewDetails(place));
      } else {
        detailsButton.disabled = true;
        detailsButton.title = isRestaurant
          ? "Restaurant details are unavailable."
          : "Store details are unavailable.";
      }
      actions.appendChild(detailsButton);

      if (directionsUrl) {
        const dirLink = makeEl(
          "a",
          `discovery-card-btn-primary ${directionsClass}`,
        );
        dirLink.href = directionsUrl;
        dirLink.target = "_blank";
        dirLink.rel = "noopener noreferrer";
        if (onDirectionsClick) dirLink.addEventListener("click", onDirectionsClick);
        dirLink.appendChild(
          makeLucideIcon("navigation", "near_me", "navi-restaurant-icon"),
        );
        dirLink.appendChild(document.createTextNode("Get directions"));
        actions.appendChild(dirLink);
      } else {
        const directionsButton = makeEl(
          "button",
          `discovery-card-btn-primary ${directionsClass}`,
          "Get directions",
        );
        directionsButton.type = "button";
        directionsButton.disabled = true;
        directionsButton.title = "Directions are unavailable for this place.";
        actions.appendChild(directionsButton);
      }
    } else {
      const detailsBtn = makeEl('button', 'discovery-card-btn-secondary', 'View Details');
      detailsBtn.type = 'button';
      if (onViewDetails) detailsBtn.addEventListener('click', () => onViewDetails(place));
      actions.appendChild(detailsBtn);

      if (directionsUrl) {
        const dirLink = makeEl('a', 'discovery-card-btn-primary', 'Get Directions');
        dirLink.href = directionsUrl;
        dirLink.target = '_blank';
        dirLink.rel = 'noopener noreferrer';
        if (onDirectionsClick) dirLink.addEventListener('click', onDirectionsClick);
        actions.appendChild(dirLink);
      }
    }
    bottomSection.appendChild(actions);

    // Compact, compliant attribution area (relocated from image overlay)
    const attributionRow = makeEl('div', 'navi-card-attribution');
    attributionRow.appendChild(makeEl('span', 'navi-card-google-attr', 'Google Maps'));
    if (photoUrl && typeof appendAttribution === 'function') {
      const photoAttr = makeEl('span', 'navi-card-photo-attr');
      appendAttribution(photoAttr, photo);
      if (photoAttr.childNodes.length) {
        attributionRow.appendChild(makeEl('span', 'navi-card-attr-sep', '·'));
        attributionRow.appendChild(photoAttr);
      }
    }
    bottomSection.appendChild(attributionRow);

    body.appendChild(bottomSection);
    card.appendChild(body);

    // Lazy-enrich visible cards if detail fields are missing
    if (lazyEnrich && place.id && typeof place.fetchFields === 'function') {
      const hasDetails =
        place.paymentOptions !== undefined ||
        place.hasDineIn !== undefined ||
        place.hasRestroom !== undefined ||
        place.servesBeer !== undefined;

      if (!hasDetails) {
        if ('IntersectionObserver' in global) {
          const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                obs.unobserve(entry.target);
                enrichPlaceDetails(place).then((updated) => {
                  if (isRestaurant) {
                    if (restaurantPriceValue && restaurantPriceSource) {
                      updateRestaurantPrice(
                        updated,
                        restaurantPriceValue,
                        restaurantPriceSource,
                      );
                    }
                  } else if (isShoppingCard) {
                    updateSupermarketHours(updated, supermarketInfo);
                  } else {
                    renderFeaturesInto(featuresContainer, updated, contextType);
                    const updatedPrice = formatPlacePrice(updated);
                    const priceEl = priceChip.querySelector("span:last-child");
                    if (priceEl) {
                      priceEl.textContent = updatedPrice.text;
                      priceEl.className = updatedPrice.available ? 'navi-price-available' : 'navi-price-unavailable';
                    }
                  }
                });
              }
            });
          }, { rootMargin: '120px' });
          observer.observe(card);
        } else {
          enrichPlaceDetails(place).then((updated) => {
            if (isRestaurant) {
              if (restaurantPriceValue && restaurantPriceSource) {
                updateRestaurantPrice(
                  updated,
                  restaurantPriceValue,
                  restaurantPriceSource,
                );
              }
            } else if (isShoppingCard) {
              updateSupermarketHours(updated, supermarketInfo);
            } else {
              renderFeaturesInto(featuresContainer, updated, contextType);
            }
          });
        }
      }
    }

    updateLucideIcons(card);
    return card;
  }

  global.NaviPlaceCard = {
    PLACE_LIST_FIELDS,
    PLACE_DETAIL_FIELDS,
    extractPlaceFeatures,
    formatPlacePrice,
    getOpeningStatus,
    enrichPlaceDetails,
    buildPlaceCard
  };
})(window);
