(function initializeDealsScreen(global) {
  "use strict";

  const CATEGORIES = [
    { id: "all", label: "All Deals", icon: "sparkles" },
    { id: "restaurants", label: "Restaurants", icon: "utensils" },
    { id: "supermarkets", label: "Supermarkets", icon: "shopping-basket" },
    { id: "shopping", label: "Shopping", icon: "shopping-bag" },
    {
      id: "entertainment",
      label: "Entertainment & Transit",
      icon: "ticket",
    },
  ];

  const OFFER_PRESENTATION = Object.freeze({
    "deal-mpk-wroclaw": {
      title: "50% Student Transport Discount",
      summary: "Save on eligible Wrocław public transport tickets.",
      eligibility: "Student ID · full-time · under 26",
      validity: "Ongoing · academic year",
      offerIcon: "bus-front",
      image: "assets/deals/wroclaw-tram.jpg",
      imageAlt: "Illustrative Wrocław tram, not a photograph of the offer.",
      fallbackImage: "assets/deals/pkp-intercity-train.jpg",
      fallbackAlt: "Illustrative train image fallback for public transport.",
      fallbackPhotoTitle: "PKP Intercity train at Kraków Główny",
      fallbackPhotoArtist: "Chris Olszewski",
      fallbackPhotoPage:
        "https://commons.wikimedia.org/wiki/File:PKP_Intercity_train_at_Krak%C3%B3w_G%C5%82%C3%B3wny_train_station,_Poland,_2019.jpg",
      fallbackPhotoLicense: "CC BY-SA 4.0",
      fallbackPhotoLicenseUrl:
        "https://creativecommons.org/licenses/by-sa/4.0/",
      photoTitle: "Tram 2704, Wrocław",
      photoArtist: "Matti Blume",
      photoPage:
        "https://commons.wikimedia.org/wiki/File:Tram_2704,_Wroclaw_(P1180322).jpg",
      photoLicense: "CC BY-SA 4.0",
      photoLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      imageSourceIcon: "landmark",
    },
    "deal-pkp-intercity": {
      title: "51% Student Train Discount",
      summary: "Reduced fares on eligible Polish train journeys.",
      eligibility: "Polish student ID · under 26",
      validity: "Ongoing",
      offerIcon: "train-front",
      image: "assets/deals/pkp-intercity-train.jpg",
      imageAlt:
        "Illustrative PKP Intercity train at Kraków Główny, not a photograph of the offer.",
      fallbackImage: "assets/deals/wroclaw-tram.jpg",
      fallbackAlt: "Illustrative Wrocław tram image fallback for rail travel.",
      fallbackPhotoTitle: "Tram 2704, Wrocław",
      fallbackPhotoArtist: "Matti Blume",
      fallbackPhotoPage:
        "https://commons.wikimedia.org/wiki/File:Tram_2704,_Wroclaw_(P1180322).jpg",
      fallbackPhotoLicense: "CC BY-SA 4.0",
      fallbackPhotoLicenseUrl:
        "https://creativecommons.org/licenses/by-sa/4.0/",
      photoTitle: "PKP Intercity train at Kraków Główny",
      photoArtist: "Chris Olszewski",
      photoPage:
        "https://commons.wikimedia.org/wiki/File:PKP_Intercity_train_at_Krak%C3%B3w_G%C5%82%C3%B3wny_train_station,_Poland,_2019.jpg",
      photoLicense: "CC BY-SA 4.0",
      photoLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      imageSourceIcon: "badge-check",
    },
    "deal-lidl-plus": {
      title: "Lidl Plus Weekly Coupons",
      summary: "Weekly digital coupons, multi-buy offers, and bakery deals.",
      eligibility: "Lidl Plus app",
      validity: "Weekly",
      offerIcon: "shopping-basket",
      image: "assets/deals/grocery-produce.jpg",
      imageAlt:
        "Illustrative supermarket produce section, not a Lidl promotion.",
      fallbackImage: "assets/deals/market-produce.jpg",
      fallbackAlt: "Illustrative grocery produce image fallback.",
      fallbackPhotoTitle: "Fresh produce and store-baked bread",
      fallbackPhotoArtist: "Retired electrician",
      fallbackPhotoPage:
        "https://commons.wikimedia.org/wiki/File:Moscow,_Perekryostok_Novokuznetskaya_shop,_Nov_2025_07.jpg",
      fallbackPhotoLicense: "CC0",
      fallbackPhotoLicenseUrl:
        "https://creativecommons.org/publicdomain/zero/1.0/",
      photoTitle: "Fruit section of a grocery store",
      photoArtist: "Alabama Extension",
      photoPage:
        "https://commons.wikimedia.org/wiki/File:Fruit_section_of_a_grocery_store.jpg",
      photoLicense: "CC0",
      photoLicenseUrl:
        "https://creativecommons.org/publicdomain/zero/1.0/",
      imageSourceIcon: "store",
    },
    "deal-moja-biedronka": {
      title: "Biedronka Daily Deals",
      summary: "Personalized deals and multi-buy offers on everyday groceries.",
      eligibility: "Moja Biedronka app or phone",
      validity: "Refreshed weekly",
      offerIcon: "store",
      image: "assets/deals/market-produce.jpg",
      imageAlt:
        "Illustrative fresh produce in a grocery shop, not a Biedronka promotion.",
      fallbackImage: "assets/deals/grocery-produce.jpg",
      fallbackAlt: "Illustrative grocery produce image fallback.",
      fallbackPhotoTitle: "Fruit section of a grocery store",
      fallbackPhotoArtist: "Alabama Extension",
      fallbackPhotoPage:
        "https://commons.wikimedia.org/wiki/File:Fruit_section_of_a_grocery_store.jpg",
      fallbackPhotoLicense: "CC0",
      fallbackPhotoLicenseUrl:
        "https://creativecommons.org/publicdomain/zero/1.0/",
      photoTitle: "Fresh produce and store-baked bread",
      photoArtist: "Retired electrician",
      photoPage:
        "https://commons.wikimedia.org/wiki/File:Moscow,_Perekryostok_Novokuznetskaya_shop,_Nov_2025_07.jpg",
      photoLicense: "CC0",
      photoLicenseUrl:
        "https://creativecommons.org/publicdomain/zero/1.0/",
      imageSourceIcon: "store",
    },
    "deal-milk-bars": {
      title: "Affordable Traditional Polish Meals",
      summary: "Budget-friendly soups, pierogi, and Polish lunch meals.",
      eligibility: "Open to everyone",
      validity: "Ongoing",
      offerIcon: "utensils",
      image: "assets/cuisines/polish.jpg",
      imageAlt: "Illustrative Polish food image, not a specific milk-bar offer.",
      fallbackImage: "assets/restaurant-menu/menu-food-01.jpg",
      fallbackAlt: "Illustrative food photo fallback for a Polish meal offer.",
      fallbackPhotoTitle: "Illustrative food photo",
      fallbackPhotoArtist: "Existing project asset",
      fallbackPhotoPage: "",
      fallbackPhotoLicense: "",
      fallbackPhotoLicenseUrl: "",
      photoTitle: "Polish cuisine image",
      photoArtist: "Existing project asset",
      photoPage: "",
      photoLicense: "",
      photoLicenseUrl: "",
      imageSourceIcon: "map-pin",
    },
    "deal-cinema-city": {
      title: "Reduced Student Cinema Tickets",
      summary: "Student-rate tickets are available at participating cinemas.",
      eligibility: "Valid Student ID / ISIC",
      validity: "Ongoing",
      offerIcon: "clapperboard",
      image: "assets/deals/cinema-interior.jpg",
      imageAlt:
        "Illustrative cinema interior, not a photograph of a participating cinema.",
      fallbackImage: "assets/deals/shopping-center-interior.jpg",
      fallbackAlt: "Illustrative shopping-center image fallback for cinema.",
      fallbackPhotoTitle: 'Shopping center "Gallery"',
      fallbackPhotoArtist: "angelius1979",
      fallbackPhotoPage:
        "https://commons.wikimedia.org/wiki/File:Shopping_center_%22Gallery%22_-_panoramio.jpg",
      fallbackPhotoLicense: "CC BY-SA 3.0",
      fallbackPhotoLicenseUrl:
        "https://creativecommons.org/licenses/by-sa/3.0/",
      photoTitle: "Metro Movie Theater interior",
      photoArtist: "Razgrad",
      photoPage:
        "https://commons.wikimedia.org/wiki/File:RZ_Metro_Movie_Theater_interior_2023-03_(5).jpg",
      photoLicense: "CC BY-SA 4.0",
      photoLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      imageSourceIcon: "ticket",
    },
    "deal-pasaz-grunwaldzki": {
      title: "Pasaż Grunwaldzki Promotions",
      summary: "Seasonal retailer, bookstore, and food-court promotions.",
      eligibility: "Varies by store",
      validity: "Seasonal",
      offerIcon: "shopping-bag",
      image: "assets/deals/shopping-center-interior.jpg",
      imageAlt:
        "Illustrative shopping-center interior, not a photograph of Pasaż Grunwaldzki.",
      fallbackImage: "assets/deals/cinema-interior.jpg",
      fallbackAlt: "Illustrative cinema image fallback for shopping promotions.",
      fallbackPhotoTitle: "Metro Movie Theater interior",
      fallbackPhotoArtist: "Razgrad",
      fallbackPhotoPage:
        "https://commons.wikimedia.org/wiki/File:RZ_Metro_Movie_Theater_interior_2023-03_(5).jpg",
      fallbackPhotoLicense: "CC BY-SA 4.0",
      fallbackPhotoLicenseUrl:
        "https://creativecommons.org/licenses/by-sa/4.0/",
      photoTitle: 'Shopping center "Gallery"',
      photoArtist: "angelius1979",
      photoPage:
        "https://commons.wikimedia.org/wiki/File:Shopping_center_%22Gallery%22_-_panoramio.jpg",
      photoLicense: "CC BY-SA 3.0",
      photoLicenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
      imageSourceIcon: "shopping-bag",
    },
  });

  const filtersEl = document.getElementById("deals-filters");
  const gridEl = document.getElementById("deals-grid");
  const metaEl = document.getElementById("deals-meta-note");
  const modal = document.getElementById("deal-details-modal");
  const modalTitle = document.getElementById("deal-modal-title");
  const modalContent = document.getElementById("deal-modal-content");
  const modalClose = document.getElementById("deal-modal-close");
  let activeCategory = "all";
  let modalReturnFocus = null;
  let bodyOverflowBeforeModal = "";

  function makeEl(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function makeIcon(name, className) {
    const icon = makeEl("i", className || "");
    icon.setAttribute("data-lucide", name);
    icon.setAttribute("aria-hidden", "true");
    return icon;
  }

  function renderLucideIcons(root) {
    if (global.lucide && typeof global.lucide.createIcons === "function") {
      global.lucide.createIcons({ root });
    }
  }

  function setupMobileDrawer() {
    const button = document.getElementById("deals-mobile-menu-btn");
    const sidebar = document.getElementById("deals-sidebar");
    const backdrop = document.getElementById("deals-sidebar-backdrop");
    if (!button || !sidebar || !backdrop) return;

    const close = () => {
      sidebar.classList.add("-translate-x-full");
      backdrop.hidden = true;
      button.setAttribute("aria-expanded", "false");
    };

    button.addEventListener("click", () => {
      const opening = sidebar.classList.contains("-translate-x-full");
      sidebar.classList.toggle("-translate-x-full", !opening);
      backdrop.hidden = !opening;
      button.setAttribute("aria-expanded", opening ? "true" : "false");
    });

    backdrop.addEventListener("click", close);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
  }

  function appendPhotoCredit(figure, presentation, usingFallback) {
    const photoTitle = usingFallback
      ? presentation.fallbackPhotoTitle
      : presentation.photoTitle;
    const photoArtist = usingFallback
      ? presentation.fallbackPhotoArtist
      : presentation.photoArtist;
    const photoPage = usingFallback
      ? presentation.fallbackPhotoPage
      : presentation.photoPage;
    const photoLicense = usingFallback
      ? presentation.fallbackPhotoLicense
      : presentation.photoLicense;
    const photoLicenseUrl = usingFallback
      ? presentation.fallbackPhotoLicenseUrl
      : presentation.photoLicenseUrl;
    const caption = makeEl("figcaption", "deal-photo-credit");
    caption.appendChild(document.createTextNode("Illustrative photo · "));

    if (photoPage) {
      const photoLink = makeEl("a", "", "Photo source");
      photoLink.href = photoPage;
      photoLink.target = "_blank";
      photoLink.rel = "noopener noreferrer";
      photoLink.title = photoTitle;
      photoLink.setAttribute(
        "aria-label",
        `View photo source: ${photoTitle}`,
      );
      caption.appendChild(photoLink);
    } else {
      caption.appendChild(
        document.createTextNode(photoTitle || "Project image"),
      );
    }

    if (photoArtist) {
      caption.appendChild(
        document.createTextNode(` · ${photoArtist}`),
      );
    }
    if (photoLicense) {
      caption.appendChild(document.createTextNode(" · "));
      const licenseLink = makeEl("a", "", photoLicense);
      licenseLink.href = photoLicenseUrl;
      licenseLink.target = "_blank";
      licenseLink.rel = "noopener noreferrer";
      caption.appendChild(licenseLink);
      caption.appendChild(document.createTextNode(" · cropped for display"));
    }
    figure.appendChild(caption);
  }

  function createPhotoFigure(presentation, eager) {
    const figure = makeEl("figure", "deal-photo");
    const image = makeEl("img", "deal-photo-image");
    image.src = presentation.image;
    image.alt = presentation.imageAlt;
    image.loading = eager ? "eager" : "lazy";
    image.decoding = "async";
    figure.appendChild(image);
    let caption = appendPhotoCredit(figure, presentation, false);
    image.addEventListener("error", () => {
      if (
        !image.dataset.fallbackUsed &&
        presentation.fallbackImage &&
        presentation.fallbackImage !== presentation.image
      ) {
        image.dataset.fallbackUsed = "true";
        image.src = presentation.fallbackImage;
        image.alt = presentation.fallbackAlt;
        const fallbackCaption = appendPhotoCredit(
          figure,
          presentation,
          true,
        );
        caption.replaceWith(fallbackCaption);
        caption = fallbackCaption;
        return;
      }

      const fallback = makeEl("div", "deal-photo-fallback");
      fallback.setAttribute("role", "img");
      fallback.setAttribute(
        "aria-label",
        `Image unavailable for ${presentation.title}`,
      );
      caption.hidden = true;
      fallback.appendChild(makeIcon(presentation.offerIcon, "h-8 w-8"));
      fallback.appendChild(makeEl("span", "", "Offer photo unavailable"));
      image.replaceWith(fallback);
      renderLucideIcons(fallback);
    });
    return figure;
  }

  function createOfficialSourceLink(deal, className) {
    if (!deal.sourceUrl) return null;
    const link = makeEl("a", className);
    link.href = deal.sourceUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.appendChild(document.createTextNode("Official Source"));
    link.appendChild(makeIcon("external-link", "h-4 w-4"));
    link.addEventListener("click", (event) => event.stopPropagation());
    link.addEventListener("keydown", (event) => event.stopPropagation());
    return link;
  }

  function appendDetailRow(container, label, value, icon) {
    const row = makeEl("div", "deal-detail-row");
    row.appendChild(makeEl("dt", "", label));
    const valueElement = makeEl("dd");
    if (icon) valueElement.appendChild(makeIcon(icon, "h-4 w-4"));
    valueElement.appendChild(document.createTextNode(value || "Not specified"));
    row.appendChild(valueElement);
    container.appendChild(row);
  }

  function openDealDetails(deal, trigger) {
    const presentation = OFFER_PRESENTATION[deal.id];
    if (!presentation || !modal || !modalTitle || !modalContent) {
      console.error("[Deals] Could not open offer details.", deal.id);
      return;
    }

    modalReturnFocus = trigger || document.activeElement;
    bodyOverflowBeforeModal = document.body.style.overflow;
    modalTitle.textContent = presentation.title;
    modalContent.replaceChildren();

    modalContent.appendChild(createPhotoFigure(presentation, true));

    const provider = makeEl("p", "deal-detail-provider", deal.partner);
    modalContent.appendChild(provider);
    const description = makeEl(
      "p",
      "deal-detail-description",
      deal.description,
    );
    description.id = "deal-modal-description";
    modalContent.appendChild(description);

    const facts = makeEl("dl", "deal-detail-facts");
    appendDetailRow(facts, "Discount", deal.discountBadge, "badge-percent");
    appendDetailRow(facts, "Eligibility", deal.eligibility, "id-card");
    appendDetailRow(facts, "Validity", deal.expires, "calendar-days");
    appendDetailRow(facts, "How to redeem", deal.howToRedeem, "list-checks");
    const terms =
      deal.terms ||
      deal.termsAndConditions ||
      "No separate terms text is stored in this offer record. Check the official source for current conditions.";
    appendDetailRow(facts, "Terms and conditions", terms, "file-text");
    modalContent.appendChild(facts);

    const officialLink = createOfficialSourceLink(
      deal,
      "deal-source-button deal-modal-source",
    );
    if (officialLink) modalContent.appendChild(officialLink);

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    renderLucideIcons(modal);
    modalClose.focus();
  }

  function closeDealDetails() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = bodyOverflowBeforeModal;
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") {
      modalReturnFocus.focus();
    }
    modalReturnFocus = null;
    bodyOverflowBeforeModal = "";
  }

  function createDealCard(deal) {
    const presentation = OFFER_PRESENTATION[deal.id];
    if (!presentation) {
      console.error("[Deals] Offer has no card presentation mapping.", deal.id);
      return null;
    }

    const card = makeEl("article", "deal-card");
    card.appendChild(createPhotoFigure(presentation, false));

    const badges = makeEl("div", "deal-photo-badges");
    const discount = makeEl(
      "span",
      "deal-discount-badge",
      deal.discountBadge,
    );
    const source = makeEl("span", "deal-source-badge");
    source.title = deal.verifiedLabel;
    source.appendChild(
      makeIcon(presentation.imageSourceIcon, "h-3.5 w-3.5"),
    );
    source.appendChild(makeEl("span", "", deal.verifiedLabel));
    badges.appendChild(discount);
    badges.appendChild(source);
    card.appendChild(badges);

    const body = makeEl("div", "deal-card-body");
    const title = makeEl("button", "deal-title-button");
    title.type = "button";
    title.setAttribute("aria-label", `View details: ${presentation.title}`);
    title.appendChild(makeIcon(presentation.offerIcon, "deal-title-icon"));
    title.appendChild(
      makeEl("span", "deal-card-title", presentation.title),
    );
    title.addEventListener("click", (event) => {
      event.stopPropagation();
      openDealDetails(deal, title);
    });
    body.appendChild(title);
    body.appendChild(
      makeEl("p", "deal-card-summary", presentation.summary),
    );

    const info = makeEl("div", "deal-info-row");
    const eligibility = makeEl("div", "deal-info-item");
    eligibility.title = `Eligibility: ${deal.eligibility}`;
    eligibility.appendChild(makeIcon("id-card", "h-4 w-4"));
    eligibility.appendChild(makeEl("span", "", presentation.eligibility));
    const divider = makeEl("span", "deal-info-divider");
    divider.setAttribute("aria-hidden", "true");
    const validity = makeEl("div", "deal-info-item");
    validity.title = `Validity: ${deal.expires}`;
    validity.appendChild(makeIcon("calendar-days", "h-4 w-4"));
    validity.appendChild(makeEl("span", "", presentation.validity));
    info.appendChild(eligibility);
    info.appendChild(divider);
    info.appendChild(validity);
    body.appendChild(info);

    const officialLink = createOfficialSourceLink(
      deal,
      "deal-source-button",
    );
    if (officialLink) body.appendChild(officialLink);
    card.appendChild(body);

    card.addEventListener("click", (event) => {
      if (event.target.closest("a, button")) return;
      openDealDetails(deal, title);
    });
    return card;
  }

  function renderDeals() {
    const dataApi = global.NaviStudentData;
    if (!dataApi || !Array.isArray(dataApi.STUDENT_DEALS) || !dataApi.DATA_META) {
      console.error("[Deals] Student deal data is unavailable.");
      if (metaEl) metaEl.textContent = "Offer data unavailable";
      gridEl.replaceChildren(
        makeEl(
          "div",
          "deal-empty-state",
          "Offers could not be loaded right now.",
        ),
      );
      return;
    }

    const allDeals = dataApi.STUDENT_DEALS;
    const filtered =
      activeCategory === "all"
        ? allDeals
        : allDeals.filter((deal) => deal.category === activeCategory);

    if (metaEl) {
      metaEl.textContent = `${filtered.length} offer${
        filtered.length === 1 ? "" : "s"
      } · Last updated ${dataApi.DATA_META.lastUpdated}`;
    }

    gridEl.replaceChildren();
    if (!filtered.length) {
      gridEl.appendChild(
        makeEl(
          "div",
          "deal-empty-state",
          "No verified deals in this category yet.",
        ),
      );
      return;
    }

    filtered.forEach((deal) => {
      const card = createDealCard(deal);
      if (card) gridEl.appendChild(card);
    });
    renderLucideIcons(gridEl);
  }

  function renderFilters() {
    filtersEl.replaceChildren();
    CATEGORIES.forEach((category) => {
      const button = makeEl("button", "deal-filter");
      button.type = "button";
      button.setAttribute("aria-pressed", "false");
      button.appendChild(makeIcon(category.icon, "h-4 w-4"));
      button.appendChild(document.createTextNode(category.label));
      button.addEventListener("click", () => {
        activeCategory = category.id;
        filtersEl.querySelectorAll("button").forEach((filterButton) => {
          const isActive = filterButton.dataset.category === activeCategory;
          filterButton.classList.toggle("is-active", isActive);
          filterButton.setAttribute("aria-pressed", String(isActive));
        });
        renderDeals();
      });
      button.dataset.category = category.id;
      button.classList.toggle("is-active", category.id === activeCategory);
      button.setAttribute(
        "aria-pressed",
        String(category.id === activeCategory),
      );
      filtersEl.appendChild(button);
    });
    renderLucideIcons(filtersEl);
  }

  setupMobileDrawer();
  renderFilters();
  renderDeals();

  if (modalClose) modalClose.addEventListener("click", closeDealDetails);
  if (modal) {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeDealDetails();
    });
    document.addEventListener("keydown", (event) => {
      if (modal.hidden) return;
      if (event.key === "Escape") {
        closeDealDetails();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = Array.from(
        modal.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }
})(window);
