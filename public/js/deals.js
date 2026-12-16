(function initializeDealsScreen(global) {
  "use strict";

  // ---------------------------------------------------------------------------
  // CATEGORIES: filter buttons. `id` must match the `category` field of each
  // record in NaviStudentData.STUDENT_DEALS (the data file, not this file).
  // ---------------------------------------------------------------------------
  const CATEGORIES = [
    { id: "all", label: "All Deals", icon: "sparkles" },
    { id: "restaurants", label: "Restaurants", icon: "utensils" },
    { id: "supermarkets", label: "Supermarkets", icon: "shopping-basket" },
    { id: "shopping", label: "Shopping", icon: "shopping-bag" },
    { id: "entertainment", label: "Entertainment & Transit", icon: "ticket" },
  ];

  // ---------------------------------------------------------------------------
  // OFFER_PRESENTATION: visual info only (title, icon, image, short texts).
  //
  // IMPORTANT: a deal is only shown if the SAME id exists in
  // NaviStudentData.STUDENT_DEALS. Adding an entry here alone does nothing.
  // Each entry needs:  1) a key here   2) a record in the data file.
  //
  // Fields: title, summary, eligibility, validity (card texts),
  //         offerIcon (Lucide icon name), image (path), imageAlt.
  // If `image` fails to load, a placeholder with offerIcon is shown instead.
  // ---------------------------------------------------------------------------
  const OFFER_PRESENTATION = Object.freeze({
    "deal-mpk-wroclaw": {
      title: "50% Student Transport Discount",
      summary: "Save on eligible Wrocław public transport tickets.",
      eligibility: "Student ID · full-time · under 26",
      validity: "Ongoing · academic year",
      offerIcon: "bus-front",
      image: "assets/deals/wroclaw-tram.jpg",
      imageAlt: "Illustrative Wrocław tram, not a photograph of the offer.",
    },
    "deal-pkp-intercity": {
      title: "51% Student Train Discount",
      summary: "Reduced fares on eligible Polish train journeys.",
      eligibility: "Polish student ID · under 26",
      validity: "Ongoing",
      offerIcon: "train-front",
      image: "assets/deals/pkp-intercity-train.jpg",
      imageAlt:
        "Illustrative PKP Intercity train, not a photograph of the offer.",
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
    },
    "deal-moja-biedronka": {
      title: "Biedronka Daily Deals",
      summary: "Personalized deals and multi-buy offers on everyday groceries.",
      eligibility: "Moja Biedronka app or phone",
      validity: "Refreshed weekly",
      offerIcon: "store",
      image: "assets/deals/market-produce.jpg",
      imageAlt: "Illustrative fresh produce, not a Biedronka promotion.",
    },
    "deal-milk-bars": {
      title: "Affordable Traditional Polish Meals",
      summary: "Budget-friendly soups, pierogi, and Polish lunch meals.",
      eligibility: "Open to everyone",
      validity: "Ongoing",
      offerIcon: "utensils",
      image: "assets/cuisines/polish.jpg",
      imageAlt:
        "Illustrative Polish food image, not a specific milk-bar offer.",
    },
    "deal-cinema-city": {
      title: "Reduced Student Cinema Tickets",
      summary: "Student-rate tickets are available at participating cinemas.",
      eligibility: "Valid Student ID / ISIC",
      validity: "Ongoing",
      offerIcon: "clapperboard",
      image: "assets/deals/cinema-interior.jpg",
      imageAlt: "Illustrative cinema interior, not a participating cinema.",
    },
    "deal-pasaz-grunwaldzki": {
      title: "Pasaż Grunwaldzki Promotions",
      summary: "Seasonal retailer, bookstore, and food-court promotions.",
      eligibility: "Varies by store",
      validity: "Seasonal",
      offerIcon: "shopping-bag",
      image: "assets/deals/shopping-center-interior.jpg",
      imageAlt: "Illustrative shopping-center interior, not Pasaż Grunwaldzki.",
    },

    // ---- Invented demo offers (Wrocław) ----
    "deal-wroclaw-bike-share": {
      title: "30% Student Bike Share Discount",
      summary: "Cheaper monthly passes for city bike stations along the Odra.",
      eligibility: "Student ID · full-time · under 26",
      validity: "Ongoing · academic year",
      offerIcon: "bike",
      image: "assets/deals/city-bikes.jpeg",
      imageAlt: "Illustrative city bikes at a docking station.",
    },
    "deal-wroclaw-gym": {
      title: "Student Gym Membership from 79 zł",
      summary: "Discounted monthly memberships at partner gyms near campus.",
      eligibility: "Valid Student ID · no joining fee",
      validity: "Semester-based",
      offerIcon: "dumbbell",
      image: "assets/deals/gym-interior.jpg",
      imageAlt: "Illustrative gym interior, not a partner gym.",
    },
    "deal-wroclaw-cafe-rynek": {
      title: "2-for-1 Coffee Mornings",
      summary:
        "Buy one specialty coffee, get one free around the Market Square.",
      eligibility: "Valid Student ID · before 11:00",
      validity: "Weekdays · ongoing",
      offerIcon: "coffee",
      image: "assets/deals/cafe-interior.avif",
      imageAlt: "Illustrative café interior, not a participating café.",
    },
    "deal-wroclaw-museums": {
      title: "Free Museum Thursdays",
      summary: "Free entry to permanent exhibitions at partner city museums.",
      eligibility: "Open to everyone · ID may be requested",
      validity: "Every Thursday",
      offerIcon: "landmark",
      image: "assets/deals/museum-hall.jpg",
      imageAlt: "Illustrative museum hall, not a specific museum.",
    },
    "deal-wroclaw-odra-cruise": {
      title: "25% Off Odra River Cruises",
      summary:
        "Reduced fares on sightseeing boat trips through the city centre.",
      eligibility: "Student ID · under 30",
      validity: "April–October",
      offerIcon: "ship",
      image: "assets/deals/river-boat.avif",
      imageAlt: "Illustrative river boat, not a photograph of the offer.",
    },
    "deal-wroclaw-bookshop": {
      title: "15% Off Books and Stationery",
      summary: "Student discount on textbooks, novels, and study supplies.",
      eligibility: "Valid Student ID",
      validity: "Ongoing",
      offerIcon: "book-open",
      image: "assets/deals/bookshop-shelves.jpg",
      imageAlt: "Illustrative bookshop shelves, not a participating store.",
    },
    "deal-wroclaw-theatre": {
      title: "Last-Minute Theatre Tickets from 20 zł",
      summary: "Discounted same-day seats for theatre and opera performances.",
      eligibility: "Student ID · same-day purchase",
      validity: "Performance season",
      offerIcon: "drama",
      image: "assets/deals/theatre-stage.jpg",
      imageAlt: "Illustrative theatre stage, not a specific venue.",
    },
    "deal-wroclaw-laundry": {
      title: "Student Laundry Wash Packs",
      summary: "Buy 4 washes, get the 5th free at self-service laundromats.",
      eligibility: "Valid Student ID",
      validity: "Ongoing",
      offerIcon: "washing-machine",
      image: "assets/deals/laundromat.jpg",
      imageAlt: "Illustrative laundromat, not a participating location.",
    },
    "deal-wroclaw-street-food": {
      title: "Zapiekanka and Street Food Combos",
      summary: "Meal-and-drink combos at street food spots near Nadodrze.",
      eligibility: "Open to everyone · show the app",
      validity: "Weekly rotation",
      offerIcon: "sandwich",
      image: "assets/deals/street-food.jpg",
      imageAlt: "Illustrative street food stall, not a specific vendor.",
    },
    "deal-wroclaw-climbing": {
      title: "Climbing Gym Day Pass at 50%",
      summary:
        "Half-price day entry with gear rental at indoor climbing walls.",
      eligibility: "Student ID · weekdays before 17:00",
      validity: "Ongoing",
      offerIcon: "mountain",
      image: "assets/deals/climbing-wall.jpg",
      imageAlt: "Illustrative indoor climbing wall, not a partner gym.",
    },
  });

  // DOM references (ids must exist in the HTML page).
  const filtersEl = document.getElementById("deals-filters");
  const gridEl = document.getElementById("deals-grid");
  const metaEl = document.getElementById("deals-meta-note");
  const modal = document.getElementById("deal-details-modal");
  const modalTitle = document.getElementById("deal-modal-title");
  const modalContent = document.getElementById("deal-modal-content");
  const modalClose = document.getElementById("deal-modal-close");

  let activeCategory = "all";
  let modalReturnFocus = null; // element to refocus when the modal closes
  let bodyOverflowBeforeModal = "";

  // ------------------------------- helpers -----------------------------------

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

  // Lucide replaces <i data-lucide> with SVGs. Call after inserting new icons.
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
      button.setAttribute("aria-expanded", String(opening));
    });
    backdrop.addEventListener("click", close);
    document.addEventListener("keydown", (e) => e.key === "Escape" && close());
  }

  // ------------------------------- photo -------------------------------------

  // Image + small "Illustrative photo" caption. If the image file is missing,
  // it is replaced by a placeholder showing the offer icon.
  function createPhotoFigure(presentation, eager) {
    const figure = makeEl("figure", "deal-photo");
    const image = makeEl("img", "deal-photo-image");
    image.src = presentation.image;
    image.alt = presentation.imageAlt;
    image.loading = eager ? "eager" : "lazy";
    image.decoding = "async";

    const caption = makeEl(
      "figcaption",
      "deal-photo-credit",
      "Illustrative photo",
    );

    image.addEventListener("error", () => {
      const placeholder = makeEl("div", "deal-photo-fallback");
      placeholder.setAttribute("role", "img");
      placeholder.setAttribute(
        "aria-label",
        `Image unavailable for ${presentation.title}`,
      );
      placeholder.appendChild(makeIcon(presentation.offerIcon, "h-8 w-8"));
      placeholder.appendChild(makeEl("span", "", "Offer photo unavailable"));
      image.replaceWith(placeholder);
      caption.hidden = true;
      renderLucideIcons(placeholder);
    });

    figure.appendChild(image);
    figure.appendChild(caption);
    return figure;
  }

  // "Official Source" link. Only rendered if the data record has `sourceUrl`.
  function createOfficialSourceLink(deal, className) {
    if (!deal.sourceUrl) return null;
    const link = makeEl("a", className);
    link.href = deal.sourceUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.appendChild(document.createTextNode("Official Source"));
    link.appendChild(makeIcon("external-link", "h-4 w-4"));
    // Don't let the click bubble up and open the details modal.
    link.addEventListener("click", (e) => e.stopPropagation());
    return link;
  }

  // ------------------------------- modal -------------------------------------

  function appendDetailRow(container, label, value, icon) {
    const row = makeEl("div", "deal-detail-row");
    row.appendChild(makeEl("dt", "", label));
    const valueElement = makeEl("dd");
    valueElement.appendChild(makeIcon(icon, "h-4 w-4"));
    valueElement.appendChild(document.createTextNode(value || "Not specified"));
    row.appendChild(valueElement);
    container.appendChild(row);
  }

  function openDealDetails(deal, trigger) {
    const presentation = OFFER_PRESENTATION[deal.id];
    if (!presentation) return;

    modalReturnFocus = trigger || document.activeElement;
    bodyOverflowBeforeModal = document.body.style.overflow;
    modalTitle.textContent = presentation.title;
    modalContent.replaceChildren();

    modalContent.appendChild(createPhotoFigure(presentation, true));
    modalContent.appendChild(makeEl("p", "deal-detail-provider", deal.partner));
    modalContent.appendChild(
      makeEl("p", "deal-detail-description", deal.description),
    );

    const facts = makeEl("dl", "deal-detail-facts");
    appendDetailRow(facts, "Discount", deal.discountBadge, "badge-percent");
    appendDetailRow(facts, "Eligibility", deal.eligibility, "id-card");
    appendDetailRow(facts, "Validity", deal.expires, "calendar-days");
    appendDetailRow(facts, "How to redeem", deal.howToRedeem, "list-checks");
    appendDetailRow(
      facts,
      "Terms and conditions",
      deal.terms || "Check the official source for current conditions.",
      "file-text",
    );
    modalContent.appendChild(facts);

    const officialLink = createOfficialSourceLink(
      deal,
      "deal-source-button deal-modal-source",
    );
    if (officialLink) modalContent.appendChild(officialLink);

    modal.hidden = false;
    document.body.style.overflow = "hidden"; // lock page scroll behind modal
    renderLucideIcons(modal);
    modalClose.focus();
  }

  function closeDealDetails() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = bodyOverflowBeforeModal;
    if (modalReturnFocus && modalReturnFocus.focus) modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  // ------------------------------- cards -------------------------------------

  function createDealCard(deal) {
    const presentation = OFFER_PRESENTATION[deal.id];
    // No presentation entry => the card can't be drawn (shown in console).
    if (!presentation) {
      console.error("[Deals] Missing OFFER_PRESENTATION entry for:", deal.id);
      return null;
    }

    const card = makeEl("article", "deal-card");
    card.appendChild(createPhotoFigure(presentation, false));

    // Badges over the photo: discount + verification label.
    const badges = makeEl("div", "deal-photo-badges");
    badges.appendChild(
      makeEl("span", "deal-discount-badge", deal.discountBadge),
    );
    const source = makeEl("span", "deal-source-badge");
    source.title = deal.verifiedLabel;
    source.appendChild(makeIcon("badge-check", "h-3.5 w-3.5"));
    source.appendChild(makeEl("span", "", deal.verifiedLabel));
    badges.appendChild(source);
    card.appendChild(badges);

    const body = makeEl("div", "deal-card-body");

    const title = makeEl("button", "deal-title-button");
    title.type = "button";
    title.setAttribute("aria-label", `View details: ${presentation.title}`);
    title.appendChild(makeIcon(presentation.offerIcon, "deal-title-icon"));
    title.appendChild(makeEl("span", "deal-card-title", presentation.title));
    title.addEventListener("click", (e) => {
      e.stopPropagation();
      openDealDetails(deal, title);
    });
    body.appendChild(title);
    body.appendChild(makeEl("p", "deal-card-summary", presentation.summary));

    // Eligibility | validity row.
    const info = makeEl("div", "deal-info-row");
    const eligibility = makeEl("div", "deal-info-item");
    eligibility.appendChild(makeIcon("id-card", "h-4 w-4"));
    eligibility.appendChild(makeEl("span", "", presentation.eligibility));
    const divider = makeEl("span", "deal-info-divider");
    divider.setAttribute("aria-hidden", "true");
    const validity = makeEl("div", "deal-info-item");
    validity.appendChild(makeIcon("calendar-days", "h-4 w-4"));
    validity.appendChild(makeEl("span", "", presentation.validity));
    info.append(eligibility, divider, validity);
    body.appendChild(info);

    const officialLink = createOfficialSourceLink(deal, "deal-source-button");
    if (officialLink) body.appendChild(officialLink);
    card.appendChild(body);

    // Clicking anywhere on the card (except links/buttons) opens the modal.
    card.addEventListener("click", (e) => {
      if (!e.target.closest("a, button")) openDealDetails(deal, title);
    });
    return card;
  }

  // ------------------------------- render ------------------------------------

  function renderDeals() {
    // Deals come from the data file (global.NaviStudentData), NOT from
    // OFFER_PRESENTATION. Make sure that file is loaded before this script.
    const dataApi = global.NaviStudentData;
    if (
      !dataApi ||
      !Array.isArray(dataApi.STUDENT_DEALS) ||
      !dataApi.DATA_META
    ) {
      console.error("[Deals] NaviStudentData is unavailable.");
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

    const filtered =
      activeCategory === "all"
        ? dataApi.STUDENT_DEALS
        : dataApi.STUDENT_DEALS.filter((d) => d.category === activeCategory);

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
      button.dataset.category = category.id;
      button.appendChild(makeIcon(category.icon, "h-4 w-4"));
      button.appendChild(document.createTextNode(category.label));
      button.addEventListener("click", () => {
        activeCategory = category.id;
        updateFilterState();
        renderDeals();
      });
      filtersEl.appendChild(button);
    });
    updateFilterState();
    renderLucideIcons(filtersEl);
  }

  // Highlights the active filter button (visual + aria).
  function updateFilterState() {
    filtersEl.querySelectorAll("button").forEach((button) => {
      const isActive = button.dataset.category === activeCategory;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  // ------------------------------- init --------------------------------------

  setupMobileDrawer();
  renderFilters();
  renderDeals();

  if (modalClose) modalClose.addEventListener("click", closeDealDetails);
  if (modal) {
    // Click on the dark backdrop closes the modal.
    modal.addEventListener(
      "click",
      (e) => e.target === modal && closeDealDetails(),
    );

    // Escape closes; Tab is trapped inside the modal (keyboard accessibility).
    document.addEventListener("keydown", (e) => {
      if (modal.hidden) return;
      if (e.key === "Escape") return closeDealDetails();
      if (e.key !== "Tab") return;

      const focusable = modal.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }
})(window);
