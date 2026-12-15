(function initializeHomeScreen(global) {
  'use strict';

  const CAMPUS_COORDS = Object.freeze({ lat: 51.1073664, lng: 17.061958 });
  const HERO_INTERVAL_MS = 60000;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const HERO_LANDMARKS = [
    {
      query: 'Politechnika Wrocławska, Wybrzeże Stanisława Wyspiańskiego 27, Wrocław',
      label: 'Politechnika Wrocławska Campus'
    },
    {
      query: 'Rynek Wrocław, Poland',
      label: 'Wrocław Market Square'
    },
    {
      query: 'Most Grunwaldzki, Wrocław, Poland',
      label: 'Grunwaldzki Bridge'
    },
    {
      query: 'Hala Stulecia, Wrocław, Poland',
      label: 'Centennial Hall & Pergola'
    },
    {
      query: 'Ostrów Tumski, Wrocław, Poland',
      label: 'Ostrów Tumski Cathedral Island'
    }
  ];

  const state = {
    slides: [],
    slideIndex: 0,
    slideshowPaused: false,
    timerId: null,
    lang: 'EN',
    favouriteIds: new Set()
  };

  function loadFavouriteIds() {
    try {
      const saved = JSON.parse(localStorage.getItem('navi_home_favourites') || '[]');
      state.favouriteIds = new Set(
        Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []
      );
    } catch {
      state.favouriteIds = new Set();
    }
  }

  function saveFavouriteIds() {
    try {
      localStorage.setItem(
        'navi_home_favourites',
        JSON.stringify(Array.from(state.favouriteIds))
      );
    } catch {
      // Ignore storage quota or private mode failures.
    }
  }

  loadFavouriteIds();

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function safeUrl(raw) {
    if (!raw) return '';
    try {
      const parsed = new URL(String(raw), window.location.href);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
    } catch {
      return '';
    }
  }

  function buildDirectionsUrl(place) {
    const dest = place && (place.formattedAddress || place.displayName);
    if (!dest) return '';
    const params = new URLSearchParams({
      api: '1',
      destination: dest,
      travelmode: 'walking'
    });
    if (place.id) params.set('destination_place_id', place.id);
    return `https://www.google.com/maps/dir/?${params.toString()}`;
  }

  function appendPhotoAttribution(container, photo) {
    if (!container) return;
    container.replaceChildren();
    const attributions = photo && Array.isArray(photo.authorAttributions)
      ? photo.authorAttributions
      : [];
    const first = attributions[0];
    if (first && first.displayName) {
      container.appendChild(document.createTextNode('Photo: '));
      const authorUrl = safeUrl(first.uri);
      if (authorUrl) {
        const link = makeEl('a', '', first.displayName);
        link.href = authorUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        container.appendChild(link);
      } else {
        container.appendChild(document.createTextNode(first.displayName));
      }
      container.appendChild(document.createTextNode(' · Google Maps'));
    } else {
      container.textContent = 'Google Maps';
    }
  }

  function openPlaceDetails(place) {
    if (!place || !place.id) return;
    const typeText = [
      place.primaryType,
      place.primaryTypeDisplayName,
      ...(Array.isArray(place.types) ? place.types : [])
    ].filter(Boolean).join(" ").toLowerCase();
    if (/\brestaurant\b|\bcafe\b|bistro|food/.test(typeText)) {
      window.location.href = `restaurnt%20screen.html?placeId=${encodeURIComponent(place.id)}`;
      return;
    }
    if (/\bsupermarket\b|\bgrocery_store\b|\bshopping_mall\b|\bconvenience_store\b/.test(typeText)) {
      window.location.href = `shopping%20screen.html?placeId=${encodeURIComponent(place.id)}`;
    }
  }

  // --- Sidebar & Header Interactions ---

  function setupNavigationShell() {
    const collapseBtn = document.getElementById('home-sidebar-collapse');
    const mobileMenuBtn = document.getElementById('home-mobile-menu-btn');
    const backdrop = document.getElementById('home-sidebar-backdrop');

    if (collapseBtn) {
      collapseBtn.addEventListener('click', () => {
        const collapsed = document.body.classList.toggle('sidebar-collapsed');
        collapseBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      });
    }

    const closeMobileSidebar = () => {
      document.body.classList.remove('sidebar-mobile-open');
      if (backdrop) backdrop.hidden = true;
      if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
    };

    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', () => {
        const open = document.body.classList.toggle('sidebar-mobile-open');
        if (backdrop) backdrop.hidden = !open;
        mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    if (backdrop) backdrop.addEventListener('click', closeMobileSidebar);

    const notifBtn = document.getElementById('home-notif-btn');
    const notifPopover = document.getElementById('home-notif-popover');
    if (notifBtn && notifPopover) {
      notifBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        const willOpen = notifPopover.hidden;
        notifPopover.hidden = !willOpen;
        notifBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });

      document.addEventListener('click', (event) => {
        if (!notifPopover.hidden && !notifPopover.contains(event.target) && event.target !== notifBtn) {
          notifPopover.hidden = true;
          notifBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeMobileSidebar();
        if (notifPopover && !notifPopover.hidden) {
          notifPopover.hidden = true;
          if (notifBtn) notifBtn.setAttribute('aria-expanded', 'false');
        }
      }
    });
  }

  // --- Universal Search Routing ---

  function routeUniversalSearch(rawQuery) {
    const query = String(rawQuery || '').trim();
    if (!query) return;
    const lower = query.toLowerCase();

    if (
      /residence|permit|karta|visa|insurance|nfz|bank|pesel|dorm|housing|emergency|document|study|pwr|usos/.test(lower)
    ) {
      window.location.href = `Assistance%20screen.html?q=${encodeURIComponent(query)}`;
      return;
    }

    if (
      /tram|bus|transport|mpk|jakdojade|train|station|pkp|route|polinka/.test(lower)
    ) {
      const url = `https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=${encodeURIComponent(`${query}, Wrocław`)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }

    if (
      /supermarket|grocery|groceries|mall|biedronka|lidl|aldi|kaufland|carrefour|auchan|zabka|żabka|shop|shopping|store|market/.test(lower)
    ) {
      window.location.href = `shopping%20screen.html?q=${encodeURIComponent(query)}`;
      return;
    }

    if (
      /bar|club|pub|nightlife|party|concert|event|events|music|ticket/.test(lower)
    ) {
      window.location.href = `bar%20screen.html?q=${encodeURIComponent(query)}`;
      return;
    }

    if (
      /restaurant|food|eat|cheap|milk bar|bar mleczny|cafe|coffee|pizza|burger|kebab|dinner|lunch|breakfast/.test(lower)
    ) {
      window.location.href = `restaurnt%20screen.html?q=${encodeURIComponent(query)}`;
      return;
    }

    // Default fallback: route general place/discovery queries to Restaurants or Assistant
    window.location.href = `restaurnt%20screen.html?q=${encodeURIComponent(query)}`;
  }

  function setupUniversalSearch() {
    const form = document.getElementById('home-universal-search-form');
    const input = document.getElementById('home-universal-search-input');
    if (form && input) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        routeUniversalSearch(input.value);
      });
    }

    document.querySelectorAll('[data-search-suggestion]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const suggestion = chip.getAttribute('data-search-suggestion') || '';
        if (input) input.value = suggestion;
        routeUniversalSearch(suggestion);
      });
    });
  }

  // --- Photographic Hero Slideshow ---

  function stopHeroTimer() {
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function updateHeroTimer() {
    stopHeroTimer();
    if (
      state.slides.length < 2
      || state.slideshowPaused
      || document.hidden
      || reducedMotion.matches
    ) return;
    state.timerId = window.setInterval(() => {
      showHeroSlide(state.slideIndex + 1);
    }, HERO_INTERVAL_MS);
  }

  function showHeroSlide(index) {
    if (!state.slides.length) return;
    state.slideIndex = (index + state.slides.length) % state.slides.length;
    const slide = state.slides[state.slideIndex];

    const img = document.getElementById('home-hero-photo');
    const landmarkBadge = document.getElementById('home-hero-landmark');
    const credit = document.getElementById('home-hero-credit');
    const dots = document.getElementById('home-hero-dots');

    if (img && slide.photoUrl) {
      img.src = slide.photoUrl;
      img.alt = `${slide.label} in Wrocław`;
      img.hidden = false;
    }

    if (landmarkBadge) {
      landmarkBadge.textContent = slide.label;
    }

    if (credit) {
      appendPhotoAttribution(credit, slide.photo);
      credit.hidden = false;
    }

    if (dots) {
      dots.querySelectorAll('button').forEach((btn, idx) => {
        btn.setAttribute('aria-current', idx === state.slideIndex ? 'true' : 'false');
      });
    }
  }

  function setupHeroControls() {
    const prevBtn = document.getElementById('home-hero-prev');
    const nextBtn = document.getElementById('home-hero-next');
    const toggleBtn = document.getElementById('home-hero-toggle');

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        showHeroSlide(state.slideIndex - 1);
        updateHeroTimer();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        showHeroSlide(state.slideIndex + 1);
        updateHeroTimer();
      });
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        state.slideshowPaused = !state.slideshowPaused;
        toggleBtn.setAttribute('aria-pressed', state.slideshowPaused ? 'true' : 'false');
        toggleBtn.setAttribute('aria-label', state.slideshowPaused ? 'Play slideshow' : 'Pause slideshow');
        const icon = toggleBtn.querySelector('.material-symbols-outlined');
        if (icon) icon.textContent = state.slideshowPaused ? 'play_arrow' : 'pause';
        updateHeroTimer();
      });
    }

    document.addEventListener('visibilitychange', updateHeroTimer);
    reducedMotion.addEventListener('change', updateHeroTimer);
  }

  async function loadHeroPhotos(Place) {
    try {
      const results = await Promise.allSettled(
        HERO_LANDMARKS.map((item) => Place.searchByText({
          textQuery: item.query,
          fields: ['id', 'displayName', 'photos'],
          locationBias: { center: CAMPUS_COORDS, radius: 7000 },
          maxResultCount: 1
        }))
      );

      const loadedSlides = [];
      results.forEach((res, idx) => {
        if (res.status !== 'fulfilled') return;
        const places = res.value && Array.isArray(res.value.places) ? res.value.places : [];
        const place = places[0];
        const photo = place && Array.isArray(place.photos) ? place.photos[0] : null;
        if (photo && typeof photo.getURI === 'function') {
          const photoUrl = photo.getURI({ maxWidth: 1600, maxHeight: 700 });
          if (photoUrl) {
            loadedSlides.push({
              label: HERO_LANDMARKS[idx].label,
              photo,
              photoUrl
            });
          }
        }
      });

      if (!loadedSlides.length) return;
      state.slides = loadedSlides;

      const dotsContainer = document.getElementById('home-hero-dots');
      if (dotsContainer) {
        dotsContainer.replaceChildren();
        loadedSlides.forEach((slide, idx) => {
          const dot = makeEl('button', 'home-hero-dot');
          dot.type = 'button';
          dot.setAttribute('aria-label', `Show ${slide.label}`);
          dot.setAttribute('aria-current', idx === 0 ? 'true' : 'false');
          dot.addEventListener('click', () => {
            showHeroSlide(idx);
            updateHeroTimer();
          });
          dotsContainer.appendChild(dot);
        });
      }

      const prevBtn = document.getElementById('home-hero-prev');
      const nextBtn = document.getElementById('home-hero-next');
      const toggleBtn = document.getElementById('home-hero-toggle');
      const multi = loadedSlides.length > 1;
      if (prevBtn) prevBtn.disabled = !multi;
      if (nextBtn) nextBtn.disabled = !multi;
      if (toggleBtn) toggleBtn.disabled = !multi || reducedMotion.matches;

      showHeroSlide(0);
      updateHeroTimer();
    } catch (error) {
      console.error('[Home] Hero photos could not be loaded.', error);
    }
  }

  // --- Discover Near Campus (Google Places API) ---

  function renderPlaceSkeletons(grid) {
    grid.replaceChildren();
    for (let i = 0; i < 6; i += 1) {
      const skel = makeEl('div', 'discovery-card-skeleton');
      skel.setAttribute('aria-hidden', 'true');
      grid.appendChild(skel);
    }
  }

  function renderPlaceError(grid, retryFn) {
    grid.replaceChildren();
    const box = makeEl('div', 'col-span-full home-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4');
    const copy = makeEl('div');
    copy.appendChild(makeEl('h3', 'text-base font-bold text-[#1E2430]', 'Nearby places are temporarily unavailable'));
    copy.appendChild(makeEl('p', 'text-sm text-[#64748B] mt-1', 'Live campus places could not be loaded right now. You can retry or browse dedicated screens above.'));
    box.appendChild(copy);
    const btn = makeEl('button', 'home-search-btn shrink-0', 'Retry');
    btn.type = 'button';
    btn.addEventListener('click', retryFn);
    box.appendChild(btn);
    grid.appendChild(box);
  }

  function buildPlaceCard(place) {
    const directionsUrl = buildDirectionsUrl(place);
    const typeText = [
      place.primaryType,
      place.primaryTypeDisplayName,
      ...(Array.isArray(place.types) ? place.types : [])
    ].filter(Boolean).join(" ").toLowerCase();
    const isRestaurantPlace =
      /\brestaurant\b|\bcafe\b|\bcoffee_shop\b|bistro|cafe|food/.test(typeText);
    const isShoppingPlace =
      /\bsupermarket\b|\bgrocery_store\b|\bshopping_mall\b|\bconvenience_store\b/.test(typeText);

    if (window.NaviPlaceCard && typeof window.NaviPlaceCard.buildPlaceCard === 'function') {
      return window.NaviPlaceCard.buildPlaceCard(place, {
        categoryFallback: isRestaurantPlace ? 'Restaurant' : isShoppingPlace ? 'Shopping place' : 'Place',
        fallbackIcon: isRestaurantPlace ? 'restaurant' : isShoppingPlace ? 'storefront' : 'place',
        directionsUrl,
        isFavourite: state.favouriteIds.has(place.id),
        onToggleFavourite: (p) => {
          if (state.favouriteIds.has(p.id)) {
            state.favouriteIds.delete(p.id);
            saveFavouriteIds();
            return false;
          }
          state.favouriteIds.add(p.id);
          saveFavouriteIds();
          return true;
        },
        onViewDetails: (p) => openPlaceDetails(p),
        appendAttribution: appendPhotoAttribution,
        contextType: isRestaurantPlace
          ? 'restaurant'
          : isShoppingPlace
            ? 'shopping'
            : 'general',
        lazyEnrich: true
      });
    }

    const card = makeEl('article', 'discovery-card');

    const media = makeEl('div', 'discovery-card-media');
    const photo = Array.isArray(place.photos) ? place.photos[0] : null;
    const photoUrl = photo && typeof photo.getURI === 'function'
      ? photo.getURI({ maxWidth: 720, maxHeight: 450 })
      : '';

    const mediaLink = document.createElement(directionsUrl ? 'a' : 'div');
    mediaLink.className = 'discovery-card-media-link';
    if (directionsUrl) {
      mediaLink.href = directionsUrl;
      mediaLink.target = '_blank';
      mediaLink.rel = 'noopener noreferrer';
      mediaLink.setAttribute('aria-label', `Get directions to ${place.displayName || 'place'}`);
    }

    if (photoUrl) {
      const img = makeEl('img', 'discovery-card-image');
      img.src = photoUrl;
      img.alt = place.displayName || 'Nearby place in Wrocław';
      img.loading = 'lazy';
      mediaLink.appendChild(img);
    } else {
      const fallback = makeEl('div', 'discovery-card-fallback');
      const icon = makeEl('span', 'material-symbols-outlined text-[40px]', 'location_on');
      icon.setAttribute('aria-hidden', 'true');
      fallback.appendChild(icon);
      mediaLink.appendChild(fallback);
    }
    media.appendChild(mediaLink);

    const topBar = makeEl('div', 'discovery-card-top-bar');
    topBar.appendChild(makeEl(
      'span',
      'discovery-card-category',
      place.primaryTypeDisplayName || 'Nearby place'
    ));
    media.appendChild(topBar);

    if (photoUrl) {
      const credit = makeEl('span', 'discovery-card-credit');
      appendPhotoAttribution(credit, photo);
      media.appendChild(credit);
    }
    card.appendChild(media);

    const body = makeEl('div', 'discovery-card-body');
    const top = makeEl('div', 'space-y-1.5');
    top.appendChild(makeEl('h3', 'discovery-card-title', place.displayName || 'Unnamed place'));

    const meta = makeEl('div', 'discovery-card-meta');
    if (typeof place.rating === 'number') {
      const ratingEl = makeEl('span', 'discovery-card-rating');
      const star = makeEl('span', 'material-symbols-outlined', 'star');
      star.setAttribute('aria-hidden', 'true');
      ratingEl.appendChild(star);
      const countText = typeof place.userRatingCount === 'number' ? ` (${place.userRatingCount})` : '';
      ratingEl.appendChild(document.createTextNode(`${place.rating.toFixed(1)}${countText}`));
      meta.appendChild(ratingEl);
    }

    if (typeof place.isOpen === 'function') {
      const isOpenNow = place.isOpen();
      if (isOpenNow === true) {
        meta.appendChild(makeEl('span', 'discovery-card-status is-open', 'Open now'));
      } else if (isOpenNow === false) {
        meta.appendChild(makeEl('span', 'discovery-card-status is-closed', 'Closed'));
      }
    }
    if (meta.childNodes.length) top.appendChild(meta);

    if (place.formattedAddress) {
      top.appendChild(makeEl('p', 'discovery-card-address', place.formattedAddress));
    }
    body.appendChild(top);

    if (directionsUrl) {
      const actions = makeEl('div', 'discovery-card-actions');
      const dirBtn = makeEl('a', 'discovery-card-btn-primary', 'Get Directions');
      dirBtn.href = directionsUrl;
      dirBtn.target = '_blank';
      dirBtn.rel = 'noopener noreferrer';
      actions.appendChild(dirBtn);
      body.appendChild(actions);
    }
    card.appendChild(body);
    return card;
  }

  async function loadNearbyPlaces(Place) {
    const grid = document.getElementById('home-nearby-grid');
    if (!grid) return;
    renderPlaceSkeletons(grid);

    try {
      const response = await Place.searchNearby({
        fields: [
          'id',
          'displayName',
          'formattedAddress',
          'photos',
          'rating',
          'userRatingCount',
          'primaryType',
          'primaryTypeDisplayName',
          'types',
          'location',
          'priceLevel',
          'priceRange',
          'regularOpeningHours',
          'currentOpeningHours',
          'utcOffsetMinutes',
          'businessStatus'
        ],
        locationRestriction: {
          center: CAMPUS_COORDS,
          radius: 1800
        },
        includedPrimaryTypes: ['restaurant', 'supermarket', 'cafe', 'shopping_mall'],
        maxResultCount: 6
      });

      const places = response && Array.isArray(response.places) ? response.places : [];
      if (!places.length) {
        grid.replaceChildren(
          makeEl('div', 'col-span-full home-card p-6 text-sm text-[#64748B]', 'No nearby places were returned at the moment.')
        );
        return;
      }

      grid.replaceChildren(...places.map(buildPlaceCard));
    } catch (error) {
      console.error('[Home] Nearby places failed to load.', error);
      renderPlaceError(grid, () => void loadNearbyPlaces(Place));
    }
  }

  // --- Verified Events (only shown when live API returns events) ---

  async function loadVerifiedEvents() {
    const section = document.getElementById('home-events-section');
    const grid = document.getElementById('home-events-grid');
    if (!section || !grid || !global.NaviNightlifeApi) return;

    try {
      const events = await global.NaviNightlifeApi.fetchEvents('');
      const now = Date.now();
      const upcoming = (Array.isArray(events) ? events : [])
        .filter((ev) => !ev.dateTime || new Date(ev.dateTime).getTime() >= now - 3600000)
        .slice(0, 3);

      if (!upcoming.length) {
        section.hidden = true;
        return;
      }

      grid.replaceChildren();
      upcoming.forEach((ev) => {
        const card = makeEl('article', 'discovery-card');
        const href = safeUrl(ev.url) || 'bar%20screen.html#nightlife-upcoming-section';
        const mediaLink = makeEl('a', 'discovery-card-media-link');
        mediaLink.href = href;
        if (href.startsWith('http')) {
          mediaLink.target = '_blank';
          mediaLink.rel = 'noopener noreferrer';
        }
        const imgUrl = safeUrl(ev.image);
        if (imgUrl) {
          const img = makeEl('img', 'discovery-card-image');
          img.src = imgUrl;
          img.alt = ev.name || 'Wrocław Event';
          img.loading = 'lazy';
          mediaLink.appendChild(img);
        } else {
          const fb = makeEl('div', 'discovery-card-fallback');
          const icon = makeEl('span', 'material-symbols-outlined text-[48px]', 'event');
          icon.setAttribute('aria-hidden', 'true');
          fb.appendChild(icon);
          mediaLink.appendChild(fb);
        }
        card.appendChild(mediaLink);
        card.appendChild(makeEl('div', 'discovery-card-gradient'));

        const topBar = makeEl('div', 'discovery-card-top-bar');
        const dateText = ev.dateTime
          ? new Date(ev.dateTime).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
          : 'Upcoming';
        topBar.appendChild(makeEl('span', 'discovery-card-category', dateText));
        card.appendChild(topBar);

        const content = makeEl('div', 'discovery-card-content');
        content.appendChild(makeEl('h3', 'discovery-card-title', ev.name || 'Wrocław Event'));
        content.appendChild(makeEl('p', 'discovery-card-address', (ev.venue && ev.venue.name) || 'Wrocław'));
        const footer = makeEl('div', 'discovery-card-footer');
        footer.appendChild(makeEl('span', 'discovery-card-credit', 'Ticketmaster'));
        const actions = makeEl('div', 'discovery-card-actions');
        const btn = makeEl('a', 'discovery-card-btn-primary', 'View Event');
        btn.href = href;
        if (href.startsWith('http')) {
          btn.target = '_blank';
          btn.rel = 'noopener noreferrer';
        }
        actions.appendChild(btn);
        footer.appendChild(actions);
        content.appendChild(footer);
        card.appendChild(content);
        grid.appendChild(card);
      });
      section.hidden = false;
    } catch {
      // No verified event source active: keep section hidden to avoid fake/placeholder events
      section.hidden = true;
    }
  }

  // --- Bootstrap ---

  async function initMapsContent() {
    const grid = document.getElementById('home-nearby-grid');
    if (!global.NaviMapsLoader) {
      if (grid) renderPlaceError(grid, () => void initMapsContent());
      return;
    }
    try {
      const placesLibrary = await global.NaviMapsLoader.loadPlacesLibrary();
      const Place = placesLibrary && placesLibrary.Place;
      if (!Place) throw new Error('Places library did not expose Place.');
      await Promise.all([
        loadHeroPhotos(Place),
        loadNearbyPlaces(Place)
      ]);
    } catch (error) {
      console.error('[Home] Google Maps Places failed to initialize.', error);
      if (grid) renderPlaceError(grid, () => void initMapsContent());
    }
  }

  function init() {
    setupNavigationShell();
    setupUniversalSearch();
    setupHeroControls();
    void initMapsContent();
    void loadVerifiedEvents();
  }

  init();
})(window);
