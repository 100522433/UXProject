(function initializeNightlifeScreen() {
  'use strict';

  const CAMPUS = Object.freeze({ lat: 51.1073664, lng: 17.061958 });
  const WROCLAW_CENTER = Object.freeze({ lat: 51.1095, lng: 17.0325 });
  const NEARBY_RADIUS_METERS = 3500;
  const RESULT_LIMIT = 16;
  const HERO_INTERVAL_MS = 60000;
  const FAVS_KEY = 'navi_wroclawska_nightlife_favs_v1';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const NIGHTLIFE_PRIMARY_TYPES = ['bar', 'night_club', 'pub', 'karaoke'];
  const EXCLUDED_PRIMARY_TYPES = new Set([
    'lodging', 'hotel', 'motel', 'hostel', 'resort_hotel', 'bed_and_breakfast',
    'supermarket', 'grocery_store', 'convenience_store', 'shopping_mall'
  ]);

  const PLACE_FIELDS = [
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
    'regularOpeningHours',
    'utcOffsetMinutes',
    'priceLevel',
    'businessStatus'
  ];

  const HERO_THEMES = [
    {
      id: 'clubs',
      badge: 'Nightclubs & Electronic Music',
      heading: 'The city comes alive at night.',
      subcopy: 'Discover Wrocław dance floors, DJ sets, and late-night student clubs.',
      query: 'nightclub dance club electronic music Wrocław'
    },
    {
      id: 'pubs',
      badge: 'Pubs & Social Hangouts',
      heading: 'Meet, relax and socialize.',
      subcopy: 'Craft beer bars, student pubs, and cozy cocktail spots near campus and Rynek.',
      query: 'pub craft beer cocktail bar Wrocław'
    },
    {
      id: 'riverside',
      badge: 'Riverside & Beach Bars',
      heading: 'Unwind by the Odra.',
      subcopy: 'Open-air riverside hangouts along Wyspa Słodowa and the Odra boulevards.',
      query: 'riverside beach bar Wyspa Słodowa Odra Wrocław'
    },
    {
      id: 'livemusic',
      badge: 'Live Music & Entertainment',
      heading: 'Feel the rhythm of Wrocław.',
      subcopy: 'Live bands, jazz clubs, karaoke nights, and cultural venues across the city.',
      query: 'live music jazz club concert bar Wrocław'
    }
  ];

  const VIBES = [
    { id: 'pubs', label: 'Pubs & Bars', icon: 'sports_bar', query: 'pubs and cocktail bars in Wrocław' },
    { id: 'clubs', label: 'Dance Clubs', icon: 'nightlife', query: 'nightclubs and dance clubs in Wrocław' },
    { id: 'livemusic', label: 'Live Music', icon: 'music_note', query: 'live music bar jazz club in Wrocław' },
    { id: 'riverside', label: 'Riverside Beach Bars', icon: 'beach_access', query: 'beach bar Wyspa Słodowa Odra Wrocław' },
    { id: 'karaoke', label: 'Karaoke', icon: 'mic', query: 'karaoke bar in Wrocław' },
    { id: 'games', label: 'Games & Chill', icon: 'casino', query: 'board game cafe pub billiards in Wrocław' }
  ];

  const VENUE_FILTERS = [
    { id: 'all', label: 'All venues' },
    { id: 'open-now', label: 'Open now' },
    { id: 'near-campus', label: 'Near campus' },
    { id: 'top-rated', label: 'Top rated' },
    { id: 'budget', label: 'Budget friendly' }
  ];

  const DATE_FILTERS = [
    { id: 'tonight', label: 'Tonight' },
    { id: 'tomorrow', label: 'Tomorrow' },
    { id: 'weekend', label: 'This weekend' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'free', label: 'Free events' }
  ];

  const searchSlot = document.getElementById('nl-search-input-slot');
  const fallbackInput = document.getElementById('nl-search-fallback');
  const clearButton = document.getElementById('nl-search-clear');
  const submitButton = document.getElementById('nl-search-submit');
  const statusEl = document.getElementById('nightlife-filter-status');
  const vibeGrid = document.getElementById('nl-vibe-grid');
  const resetVibeBtn = document.getElementById('nl-reset-vibe');
  const venueFiltersEl = document.getElementById('nl-venue-filters');
  const venueCountEl = document.getElementById('nl-venue-count');
  const venueLoadingEl = document.getElementById('nl-venue-loading');
  const venueGridEl = document.getElementById('nl-venue-grid');
  const dateFiltersEl = document.getElementById('nightlife-date-filters');
  const upcomingSection = document.getElementById('nightlife-upcoming-section');
  const upcomingEventsEl = document.getElementById('nightlife-upcoming-events');
  const eventsRetryBtn = document.getElementById('nightlife-events-retry');
  const detailsDrawer = document.getElementById('nl-details-drawer');
  const drawerBackdrop = document.getElementById('nl-drawer-backdrop');
  const drawerTitle = document.getElementById('nl-drawer-title');
  const drawerDetailsEl = document.getElementById('nl-place-details');
  const drawerDirections = document.getElementById('nl-drawer-directions');
  const drawerClose = document.getElementById('nl-drawer-close');
  const mapsApiKey = String(window.GOOGLE_MAPS_API_KEY || '').trim();

  if (!searchSlot || !venueGridEl || !upcomingEventsEl || !detailsDrawer) {
    console.error('[Nightlife] Required page elements are missing.');
    return;
  }

  let placesLibrary = null;
  let autocomplete = null;
  let placeDetailsWidget = null;
  let placeDetailsRequest = null;
  let allVenues = [];
  let activeQuery = '';
  let activeVibeId = '';
  let activeVenueFilterId = 'all';
  let activeDateFilter = 'upcoming';
  let selectedPlaceId = '';
  let selectedDestination = null;
  let favouriteIds = loadFavourites();
  let events = [];
  let eventErrorMessage = '';
  let eventRequestId = 0;
  let eventAbortController = null;
  let venueBudgetFilter = null;
  let eventsBudgetFilter = null;

  let heroSlides = HERO_THEMES.map((t) => ({ theme: t, place: null, photo: null, photoUrl: '' }));
  let heroIndex = 0;
  let heroPaused = false;
  let heroTimer = null;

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
      window.localStorage.setItem(FAVS_KEY, JSON.stringify(Array.from(favouriteIds)));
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
    if (!raw) return '';
    try {
      const parsed = new URL(String(raw), window.location.href);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
    } catch {
      return '';
    }
  }

  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
  }

  function getDirectionsUrl(destination, mode, origin) {
    if (!destination) return '';
    const label = destination.address || destination.name;
    if (!label) return '';
    const params = new URLSearchParams({
      api: '1',
      destination: label,
      travelmode: mode || 'walking'
    });
    if (destination.placeId) params.set('destination_place_id', destination.placeId);
    if (origin && origin.address) params.set('origin', origin.address);
    if (origin && origin.placeId) params.set('origin_place_id', origin.placeId);
    return `https://www.google.com/maps/dir/?${params.toString()}`;
  }

  function distanceMeters(place) {
    const loc = place && place.location;
    if (!loc) return Number.POSITIVE_INFINITY;
    const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
    const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return Number.POSITIVE_INFINITY;
    const R = 6371000;
    const dLat = (lat - CAMPUS.lat) * (Math.PI / 180);
    const dLng = (lng - CAMPUS.lng) * (Math.PI / 180);
    const a = Math.sin(dLat / 2) ** 2
      + Math.cos(CAMPUS.lat * (Math.PI / 180)) * Math.cos(lat * (Math.PI / 180)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function isNightlifeVenue(place) {
    if (!place || !place.id) return false;
    const primary = String(place.primaryType || '').toLowerCase();
    if (EXCLUDED_PRIMARY_TYPES.has(primary)) return false;
    const types = Array.isArray(place.types) ? place.types.map((t) => String(t).toLowerCase()) : [];
    if (types.includes('lodging') && !NIGHTLIFE_PRIMARY_TYPES.includes(primary)) return false;
    return true;
  }

  function deduplicatePlaces(places) {
    const seen = new Set();
    const result = [];
    for (const p of places) {
      if (!p || !p.id || seen.has(p.id)) continue;
      if (!isNightlifeVenue(p)) continue;
      seen.add(p.id);
      result.push(p);
    }
    return result;
  }

  function formatPrice(priceLevel) {
    const map = {
      PRICE_LEVEL_FREE: 'Free',
      PRICE_LEVEL_INEXPENSIVE: '$',
      PRICE_LEVEL_MODERATE: '$$',
      PRICE_LEVEL_EXPENSIVE: '$$$',
      PRICE_LEVEL_VERY_EXPENSIVE: '$$$$'
    };
    return map[priceLevel] || '';
  }

  function extractPlaceLocation(place) {
    const location = place && place.location;
    if (!location) return null;
    const lat = typeof location.lat === "function" ? location.lat() : location.lat;
    const lng = typeof location.lng === "function" ? location.lng() : location.lng;
    return Number.isFinite(lat) && Number.isFinite(lng)
      ? { lat, lng }
      : null;
  }

  function haversineDistanceKm(a, b) {
    const earthRadiusKm = 6371;
    const toRadians = (degrees) => (degrees * Math.PI) / 180;
    const latDelta = toRadians(b.lat - a.lat);
    const lngDelta = toRadians(b.lng - a.lng);
    const latA = toRadians(a.lat);
    const latB = toRadians(b.lat);
    const h =
      Math.sin(latDelta / 2) ** 2 +
      Math.cos(latA) * Math.cos(latB) * Math.sin(lngDelta / 2) ** 2;
    return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
  }

  function getNightlifeTransportInfo(place) {
    const coords = extractPlaceLocation(place);
    if (!coords) return null;
    const straightDistanceKm = haversineDistanceKm(CAMPUS, coords);
    const distanceKm = straightDistanceKm * 1.25;
    if (!Number.isFinite(distanceKm)) return null;
    const walkingMinutes = Math.max(
      1,
      Math.round((distanceKm / 5) * 60),
    );
    const transitMinutes = Math.max(
      3,
      Math.round((distanceKm / 18) * 60 + 5),
    );
    return {
      walkingDuration: `~${walkingMinutes} min walk`,
      walkingDistance: `${Math.round(distanceKm * 1000).toLocaleString()} m from campus`,
      transitDuration: `~${transitMinutes} min`,
      transitType: "Estimated public transit",
      transitIcon: "bus-front",
    };
  }

  function appendPhotoAttribution(container, photo) {
    if (!container) return;
    container.replaceChildren();
    const list = photo && Array.isArray(photo.authorAttributions) ? photo.authorAttributions : [];
    const first = list[0];
    if (first && first.displayName) {
      container.appendChild(document.createTextNode('Photo: '));
      const url = safeUrl(first.uri);
      if (url) {
        const a = makeEl('a', '', first.displayName);
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        container.appendChild(a);
      } else {
        container.appendChild(document.createTextNode(first.displayName));
      }
      container.appendChild(document.createTextNode(' · Google Maps'));
    } else {
      container.textContent = 'Google Maps';
    }
  }

  function logPlacesError(operation, error) {
    const name = error instanceof Error ? error.name : 'PlacesError';
    let detail = error && error.message ? String(error.message) : '';
    if (mapsApiKey) {
      detail = detail.split(mapsApiKey).join('[redacted]');
      detail = detail.split(encodeURIComponent(mapsApiKey)).join('[redacted]');
    }
    console.error(`[Nightlife] ${operation} failed (${name}).`, detail || 'No extra detail.');
  }

  // --- Mobile Sidebar ---

  function setupSidebarDrawer() {
    const menuBtn = document.getElementById('nl-mobile-menu-btn');
    const sidebar = document.getElementById('nl-sidebar');
    const backdrop = document.getElementById('nl-sidebar-backdrop');
    if (!menuBtn || !sidebar || !backdrop) return;

    const close = () => {
      sidebar.classList.add('-translate-x-full');
      backdrop.hidden = true;
      menuBtn.setAttribute('aria-expanded', 'false');
    };

    menuBtn.addEventListener('click', () => {
      const opening = sidebar.classList.contains('-translate-x-full');
      sidebar.classList.toggle('-translate-x-full', !opening);
      backdrop.hidden = !opening;
      menuBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
    });

    backdrop.addEventListener('click', close);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') close();
    });
  }

  // --- Cinematic Hero Slideshow ---

  function stopHeroTimer() {
    if (heroTimer !== null) {
      window.clearInterval(heroTimer);
      heroTimer = null;
    }
  }

  function updateHeroTimer() {
    stopHeroTimer();
    if (heroSlides.length < 2 || heroPaused || document.hidden || reducedMotion.matches) return;
    heroTimer = window.setInterval(() => showHeroSlide(heroIndex + 1), HERO_INTERVAL_MS);
  }

  function showHeroSlide(index) {
    if (!heroSlides.length) return;
    heroIndex = (index + heroSlides.length) % heroSlides.length;
    const slide = heroSlides[heroIndex];

    const img = document.getElementById('nl-hero-photo');
    const badge = document.getElementById('nl-hero-theme-label');
    const heading = document.getElementById('nl-hero-heading');
    const subcopy = document.getElementById('nl-hero-subcopy');
    const credit = document.getElementById('nl-hero-credit');
    const dirBtn = document.getElementById('nl-hero-directions');
    const detailsBtn = document.getElementById('nl-hero-details');
    const dots = document.getElementById('nl-hero-dots');

    if (badge) badge.textContent = slide.theme.badge;
    if (heading) heading.textContent = slide.theme.heading;

    if (slide.place && slide.photoUrl) {
      if (img) {
        img.src = slide.photoUrl;
        img.alt = `${slide.place.displayName || slide.theme.badge} in Wrocław`;
        img.hidden = false;
      }
      if (subcopy) {
        const rating = typeof slide.place.rating === 'number' ? ` · ★ ${slide.place.rating.toFixed(1)}` : '';
        subcopy.textContent = `${slide.place.displayName}${slide.place.primaryTypeDisplayName ? ` · ${slide.place.primaryTypeDisplayName}` : ''}${rating}`;
      }
      if (credit) {
        appendPhotoAttribution(credit, slide.photo);
        credit.hidden = false;
      }
      if (dirBtn) {
        const url = getDirectionsUrl({
          name: slide.place.displayName,
          address: slide.place.formattedAddress,
          placeId: slide.place.id
        }, 'transit');
        if (url) {
          dirBtn.href = url;
          dirBtn.target = '_blank';
          dirBtn.rel = 'noopener noreferrer';
          dirBtn.querySelector('span').textContent = 'Get Directions';
        }
      }
      if (detailsBtn) {
        detailsBtn.hidden = false;
        detailsBtn.onclick = () => showVenueDetails(slide.place);
      }
    } else {
      if (img) {
        img.removeAttribute('src');
        img.hidden = true;
      }
      if (subcopy) subcopy.textContent = slide.theme.subcopy;
      if (credit) credit.hidden = true;
      if (dirBtn) {
        dirBtn.href = '#nightlife-venues-section';
        dirBtn.removeAttribute('target');
        dirBtn.removeAttribute('rel');
        dirBtn.querySelector('span').textContent = 'Explore Nearby';
      }
      if (detailsBtn) detailsBtn.hidden = true;
    }

    if (dots) {
      dots.querySelectorAll('button').forEach((btn, idx) => {
        btn.setAttribute('aria-current', idx === heroIndex ? 'true' : 'false');
      });
    }
  }

  function setupHeroControls() {
    const dotsContainer = document.getElementById('nl-hero-dots');
    if (dotsContainer) {
      dotsContainer.replaceChildren();
      heroSlides.forEach((slide, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', `Show slide ${idx + 1}: ${slide.theme.heading}`);
        dot.setAttribute('aria-current', idx === 0 ? 'true' : 'false');
        dot.addEventListener('click', () => {
          showHeroSlide(idx);
          updateHeroTimer();
        });
        dotsContainer.appendChild(dot);
      });
    }

    document.getElementById('nl-hero-prev')?.addEventListener('click', () => {
      showHeroSlide(heroIndex - 1);
      updateHeroTimer();
    });
    document.getElementById('nl-hero-next')?.addEventListener('click', () => {
      showHeroSlide(heroIndex + 1);
      updateHeroTimer();
    });
    const toggleBtn = document.getElementById('nl-hero-toggle');
    if (toggleBtn) {
      toggleBtn.disabled = reducedMotion.matches;
      toggleBtn.addEventListener('click', () => {
        heroPaused = !heroPaused;
        toggleBtn.setAttribute('aria-pressed', heroPaused ? 'true' : 'false');
        toggleBtn.setAttribute('aria-label', heroPaused ? 'Play slideshow' : 'Pause slideshow');
        const icon = toggleBtn.querySelector('.material-symbols-outlined');
        if (icon) icon.textContent = heroPaused ? 'play_arrow' : 'pause';
        updateHeroTimer();
      });
    }

    document.addEventListener('visibilitychange', updateHeroTimer);
    reducedMotion.addEventListener('change', updateHeroTimer);
    showHeroSlide(0);
    updateHeroTimer();
  }

  async function enrichHeroSlides(Place) {
    try {
      const results = await Promise.allSettled(
        HERO_THEMES.map((theme) => Place.searchByText({
          textQuery: theme.query,
          fields: ['id', 'displayName', 'formattedAddress', 'photos', 'rating', 'primaryType', 'primaryTypeDisplayName', 'types'],
          locationBias: { center: WROCLAW_CENTER, radius: 5000 },
          maxResultCount: 3
        }))
      );

      results.forEach((res, idx) => {
        if (res.status !== 'fulfilled') return;
        const candidates = deduplicatePlaces(res.value && Array.isArray(res.value.places) ? res.value.places : []);
        const withPhoto = candidates.find((p) => Array.isArray(p.photos) && p.photos[0] && typeof p.photos[0].getURI === 'function');
        if (withPhoto) {
          const photo = withPhoto.photos[0];
          const photoUrl = photo.getURI({ maxWidth: 1600, maxHeight: 700 });
          if (photoUrl) {
            heroSlides[idx] = { theme: HERO_THEMES[idx], place: withPhoto, photo, photoUrl };
          }
        }
      });

      showHeroSlide(heroIndex);
    } catch (error) {
      logPlacesError('Hero slide photos', error);
    }
  }

  // --- Venue Cards & Filters ---

  function renderVenueSkeletons(message) {
    if (venueLoadingEl) {
      venueLoadingEl.replaceChildren();
      venueLoadingEl.hidden = false;
      for (let i = 0; i < 8; i += 1) {
        const skel = makeEl('div', 'discovery-card-skeleton');
        skel.setAttribute('aria-hidden', 'true');
        venueLoadingEl.appendChild(skel);
      }
    }
    venueGridEl.replaceChildren();
    if (venueCountEl) venueCountEl.textContent = message;
  }

  function renderVenueError(message, retryFn) {
    if (venueLoadingEl) venueLoadingEl.hidden = true;
    venueGridEl.replaceChildren();
    if (venueCountEl) venueCountEl.textContent = 'Venues unavailable';

    const box = makeEl('div', 'col-span-full bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4');
    const copy = makeEl('div');
    copy.appendChild(makeEl('h3', 'text-base font-bold text-[#1F2937]', 'Unable to load nightlife venues'));
    copy.appendChild(makeEl('p', 'text-sm text-[#64748B] mt-1', message));
    box.appendChild(copy);
    const btn = makeEl('button', 'nl-search-submit shrink-0', 'Retry');
    btn.type = 'button';
    btn.addEventListener('click', retryFn);
    box.appendChild(btn);
    venueGridEl.appendChild(box);
  }

  function buildVenueCard(place) {
    const dest = {
      name: place.displayName || '',
      address: place.formattedAddress || '',
      placeId: place.id || ''
    };
    const directionsUrl = getDirectionsUrl(dest, 'transit');
    const transportInfo = getNightlifeTransportInfo(place);

    if (window.NaviPlaceCard && typeof window.NaviPlaceCard.buildPlaceCard === 'function') {
      return window.NaviPlaceCard.buildPlaceCard(place, {
        categoryFallback: 'Nightlife',
        fallbackIcon: 'local_bar',
        directionsUrl,
        isFavourite: favouriteIds.has(place.id),
        onToggleFavourite: (p) => {
          if (favouriteIds.has(p.id)) {
            favouriteIds.delete(p.id);
            saveFavourites();
            return false;
          }
          favouriteIds.add(p.id);
          saveFavourites();
          return true;
        },
        onViewDetails: (p) => showVenueDetails(p),
        onDirectionsClick: () => setSelectedDestination(dest),
        appendAttribution: appendPhotoAttribution,
        contextType: 'nightlife',
        lazyEnrich: true,
        transportInfo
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
      mediaLink.setAttribute('aria-label', `Get directions to ${place.displayName || 'venue'}`);
      mediaLink.addEventListener('click', () => setSelectedDestination(dest));
    }

    if (photoUrl) {
      const img = makeEl('img', 'discovery-card-image');
      img.src = photoUrl;
      img.alt = place.displayName || 'Nightlife venue in Wrocław';
      img.loading = 'lazy';
      mediaLink.appendChild(img);
    } else {
      const placeholder = makeEl('div', 'discovery-card-fallback');
      const icon = makeEl('span', 'material-symbols-outlined text-[40px]', 'local_bar');
      icon.setAttribute('aria-hidden', 'true');
      placeholder.appendChild(icon);
      mediaLink.appendChild(placeholder);
    }
    media.appendChild(mediaLink);

    const topBar = makeEl('div', 'discovery-card-top-bar');
    topBar.appendChild(makeEl(
      'span',
      'discovery-card-category',
      place.primaryTypeDisplayName || 'Nightlife'
    ));

    const isFav = favouriteIds.has(place.id);
    const favBtn = makeEl('button', 'discovery-card-favourite');
    favBtn.type = 'button';
    favBtn.setAttribute('aria-pressed', isFav ? 'true' : 'false');
    favBtn.setAttribute('aria-label', isFav ? 'Remove from favourites' : 'Save to favourites');
    favBtn.appendChild(makeEl('span', 'material-symbols-outlined text-[18px]', 'favorite'));
    favBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      if (favouriteIds.has(place.id)) {
        favouriteIds.delete(place.id);
        favBtn.setAttribute('aria-pressed', 'false');
        favBtn.setAttribute('aria-label', 'Save to favourites');
      } else {
        favouriteIds.add(place.id);
        favBtn.setAttribute('aria-pressed', 'true');
        favBtn.setAttribute('aria-label', 'Remove from favourites');
      }
      saveFavourites();
    });
    topBar.appendChild(favBtn);
    media.appendChild(topBar);

    if (photoUrl) {
      const credit = makeEl('span', 'discovery-card-credit');
      appendPhotoAttribution(credit, photo);
      media.appendChild(credit);
    }
    card.appendChild(media);

    const body = makeEl('div', 'discovery-card-body');
    const top = makeEl('div', 'space-y-1.5');
    const nameBtn = makeEl('button', 'discovery-card-title', place.displayName || 'Unnamed venue');
    nameBtn.type = 'button';
    nameBtn.addEventListener('click', () => showVenueDetails(place));
    top.appendChild(nameBtn);

    const meta = makeEl('div', 'discovery-card-meta');
    if (typeof place.rating === 'number') {
      const ratingEl = makeEl('span', 'discovery-card-rating');
      const star = makeEl('span', 'material-symbols-outlined', 'star');
      star.setAttribute('aria-hidden', 'true');
      ratingEl.appendChild(star);
      const countText = typeof place.userRatingCount === 'number'
        ? ` (${place.userRatingCount.toLocaleString()})`
        : '';
      ratingEl.appendChild(document.createTextNode(`${place.rating.toFixed(1)}${countText}`));
      meta.appendChild(ratingEl);
    }

    if (typeof place.isOpen === 'function') {
      const openNow = place.isOpen();
      if (openNow === true) {
        meta.appendChild(makeEl('span', 'discovery-card-status is-open', 'Open now'));
      } else if (openNow === false) {
        meta.appendChild(makeEl('span', 'discovery-card-status is-closed', 'Closed'));
      }
    }

    const priceStr = formatPrice(place.priceLevel);
    if (priceStr) meta.appendChild(makeEl('span', 'font-bold text-[#1F2937]', priceStr));
    if (meta.childNodes.length) top.appendChild(meta);

    if (window.NaviBudgetFilter && venueBudgetFilter) {
      const pInfo = window.NaviBudgetFilter.resolvePlaceBudget(place, null);
      const bState = venueBudgetFilter.getState();
      const bConf = venueBudgetFilter.getConfig();
      if (pInfo.known) {
        const badges = makeEl('div', 'discovery-card-badges');
        if (bState.maxBudget < bConf.max && pInfo.valuePln <= bState.maxBudget) {
          badges.appendChild(makeEl('span', 'discovery-badge is-budget-match', `Within ${bState.maxBudget} PLN`));
        }
        badges.appendChild(makeEl('span', 'discovery-badge bg-slate-100 text-[#1F2937]', pInfo.label));
        top.appendChild(badges);
      }
    }

    if (place.formattedAddress) {
      top.appendChild(makeEl('p', 'discovery-card-address', place.formattedAddress));
    }
    body.appendChild(top);

    const actions = makeEl('div', 'discovery-card-actions');
    const detailsBtn = makeEl('button', 'discovery-card-btn-secondary', 'View Details');
    detailsBtn.type = 'button';
    detailsBtn.addEventListener('click', () => showVenueDetails(place));
    actions.appendChild(detailsBtn);

    if (directionsUrl) {
      const dirLink = makeEl('a', 'discovery-card-btn-primary', 'Get Directions');
      dirLink.href = directionsUrl;
      dirLink.target = '_blank';
      dirLink.rel = 'noopener noreferrer';
      dirLink.addEventListener('click', () => setSelectedDestination(dest));
      actions.appendChild(dirLink);
    }
    body.appendChild(actions);
    card.appendChild(body);
    return card;
  }

  function filterVenuesList(list, filterId) {
    let result = list;
    if (filterId === 'open-now') {
      result = list.filter((p) => typeof p.isOpen === 'function' && p.isOpen() === true);
    } else if (filterId === 'near-campus') {
      result = list.filter((p) => distanceMeters(p) <= 1800).sort((a, b) => distanceMeters(a) - distanceMeters(b));
    } else if (filterId === 'top-rated') {
      result = list.filter((p) => typeof p.rating === 'number' && p.rating >= 4.3).sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (filterId === 'budget') {
      result = list.filter((p) => p.priceLevel === 'PRICE_LEVEL_INEXPENSIVE' || p.priceLevel === 'PRICE_LEVEL_FREE');
    }

    if (window.NaviBudgetFilter && venueBudgetFilter) {
      const bState = venueBudgetFilter.getState();
      const bConf = venueBudgetFilter.getConfig();
      result = result.filter((p) => window.NaviBudgetFilter.matchesBudget(
        window.NaviBudgetFilter.resolvePlaceBudget(p, null),
        bState,
        bConf
      ));
      if (bState.sortLowestFirst) {
        result = [...result].sort((a, b) => (
          window.NaviBudgetFilter.resolvePlaceBudget(a, null).valuePln
          - window.NaviBudgetFilter.resolvePlaceBudget(b, null).valuePln
        ));
      }
    }
    return result;
  }

  function updateVenueFilterCounts() {
    if (!venueFiltersEl) return;
    venueFiltersEl.querySelectorAll('button[data-filter]').forEach((btn) => {
      const id = btn.dataset.filter;
      const def = VENUE_FILTERS.find((f) => f.id === id);
      if (!def) return;
      const count = filterVenuesList(allVenues, id).length;
      btn.textContent = allVenues.length ? `${def.label} (${count})` : def.label;
      btn.setAttribute('aria-pressed', id === activeVenueFilterId ? 'true' : 'false');
    });
  }

  function applyVenueFilterAndRender() {
    if (venueLoadingEl) venueLoadingEl.hidden = true;
    const filtered = filterVenuesList(allVenues, activeVenueFilterId);
    updateVenueFilterCounts();

    if (venueCountEl) {
      venueCountEl.textContent = `Showing ${filtered.length} venue${filtered.length === 1 ? '' : 's'}`;
    }
    setStatus(`${filtered.length} nightlife venue${filtered.length === 1 ? '' : 's'} displayed.`);

    if (!filtered.length) {
      const empty = makeEl('div', 'col-span-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2');
      empty.appendChild(makeEl('p', 'text-base font-bold text-[#1F2937]', 'No venues matched this filter'));
      empty.appendChild(makeEl('p', 'text-sm text-[#64748B]', 'Try switching back to All venues or selecting another vibe.'));
      const btn = makeEl('button', 'nl-search-submit mx-auto mt-2', 'Show all venues');
      btn.type = 'button';
      btn.addEventListener('click', () => {
        activeVenueFilterId = 'all';
        activeVibeId = '';
        updateVibeButtons();
        if (activeQuery) {
          clearSearch();
        } else {
          applyVenueFilterAndRender();
        }
      });
      empty.appendChild(btn);
      venueGridEl.replaceChildren(empty);
      return;
    }

    venueGridEl.replaceChildren(...filtered.map(buildVenueCard));
  }

  // --- Vibes & Venue Filter Controls ---

  function updateVibeButtons() {
    if (!vibeGrid) return;
    vibeGrid.querySelectorAll('button[data-vibe]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.vibe === activeVibeId ? 'true' : 'false');
    });
    if (resetVibeBtn) resetVibeBtn.hidden = !activeVibeId;
  }

  function renderVibesAndVenueFilters() {
    if (vibeGrid) {
      vibeGrid.replaceChildren();
      VIBES.forEach((vibe) => {
        const btn = makeEl('button', 'nl-vibe-card');
        btn.type = 'button';
        btn.dataset.vibe = vibe.id;
        btn.setAttribute('aria-pressed', 'false');

        const iconBox = makeEl('span', 'nl-vibe-icon-box');
        const icon = makeEl('span', 'material-symbols-outlined text-[22px]', vibe.icon);
        icon.setAttribute('aria-hidden', 'true');
        iconBox.appendChild(icon);
        btn.appendChild(iconBox);

        btn.appendChild(makeEl('span', 'text-xs sm:text-sm font-bold text-[#1F2937] leading-tight', vibe.label));
        btn.addEventListener('click', () => {
          if (activeVibeId === vibe.id) {
            activeVibeId = '';
            updateVibeButtons();
            clearSearch();
            return;
          }
          activeVibeId = vibe.id;
          activeVenueFilterId = 'all';
          updateVibeButtons();
          if (autocomplete) autocomplete.value = vibe.label;
          void searchVenuesByText(vibe.query);
        });
        vibeGrid.appendChild(btn);
      });
    }

    if (resetVibeBtn) {
      resetVibeBtn.addEventListener('click', () => {
        activeVibeId = '';
        updateVibeButtons();
        clearSearch();
      });
    }

    if (venueFiltersEl) {
      venueFiltersEl.replaceChildren();
      VENUE_FILTERS.forEach((filter) => {
        const btn = makeEl('button', 'nl-filter-chip', filter.label);
        btn.type = 'button';
        btn.dataset.filter = filter.id;
        btn.setAttribute('aria-pressed', filter.id === activeVenueFilterId ? 'true' : 'false');
        btn.addEventListener('click', () => {
          activeVenueFilterId = filter.id;
          applyVenueFilterAndRender();
        });
        venueFiltersEl.appendChild(btn);
      });
    }
  }

  // --- Venue Details Drawer ---

  function showVenueDetails(place) {
    if (!place || !place.id) return;
    selectedPlaceId = place.id;
    const dest = {
      name: place.displayName || '',
      address: place.formattedAddress || '',
      placeId: place.id
    };
    setSelectedDestination(dest);

    if (drawerTitle) drawerTitle.textContent = place.displayName || 'Venue details';
    if (drawerBackdrop) drawerBackdrop.hidden = false;
    detailsDrawer.hidden = false;
    document.body.style.overflow = 'hidden';

    const dirUrl = getDirectionsUrl(dest, 'transit');
    if (drawerDirections) {
      if (dirUrl) {
        drawerDirections.href = dirUrl;
        drawerDirections.hidden = false;
      } else {
        drawerDirections.removeAttribute('href');
        drawerDirections.hidden = true;
      }
    }

    if (!placeDetailsWidget) {
      placeDetailsWidget = document.createElement('gmp-place-details');
      placeDetailsWidget.id = 'nl-place-details-widget';
      placeDetailsRequest = document.createElement('gmp-place-details-place-request');
      placeDetailsRequest.place = place;
      const content = document.createElement('gmp-place-standard-content');
      const attribution = document.createElement('gmp-place-attribution');
      attribution.setAttribute('light-scheme-color', 'gray');
      attribution.setAttribute('dark-scheme-color', 'white');
      placeDetailsWidget.append(placeDetailsRequest, content, attribution);
      placeDetailsWidget.addEventListener('gmp-load', () => {
        const loaded = placeDetailsWidget.place;
        if (loaded && loaded.id === selectedPlaceId && drawerDirections) {
          const updated = getDirectionsUrl({
            name: loaded.displayName || '',
            address: loaded.formattedAddress || '',
            placeId: loaded.id
          }, 'transit');
          if (updated) {
            drawerDirections.href = updated;
            drawerDirections.hidden = false;
          }
        }
      });
      placeDetailsWidget.addEventListener('gmp-error', (event) => {
        logPlacesError('Selected venue details', event);
      });
      drawerDetailsEl.replaceChildren(placeDetailsWidget);
    } else if (placeDetailsRequest.place !== place) {
      placeDetailsRequest.place = place;
    }
  }

  function closeVenueDetails() {
    detailsDrawer.hidden = true;
    if (drawerBackdrop) drawerBackdrop.hidden = true;
    document.body.style.overflow = '';
    selectedPlaceId = '';
  }

  // --- Google Places API Venue Searches ---

  async function searchNearbyVenues() {
    activeQuery = '';
    if (clearButton) clearButton.hidden = true;
    renderVenueSkeletons('Loading nightlife venues…');

    try {
      const lib = placesLibrary || await window.NaviMapsLoader.loadPlacesLibrary();
      placesLibrary = lib;
      const { places } = await lib.Place.searchNearby({
        fields: PLACE_FIELDS,
        includedPrimaryTypes: NIGHTLIFE_PRIMARY_TYPES,
        locationRestriction: { center: WROCLAW_CENTER, radius: NEARBY_RADIUS_METERS },
        maxResultCount: RESULT_LIMIT,
        rankPreference: 'POPULARITY'
      });

      allVenues = deduplicatePlaces(Array.isArray(places) ? places : []);
      applyVenueFilterAndRender();
    } catch (error) {
      logPlacesError('Nearby nightlife search', error);
      renderVenueError(
        'Nightlife venues could not be loaded. Check Google Maps API settings and retry.',
        () => void searchNearbyVenues()
      );
    }
  }

  function buildTextQuery(query) {
    return /wroc(?:ław|law)/i.test(query) ? query : `${query}, Wrocław, Poland`;
  }

  async function searchVenuesByText(query) {
    const cleaned = String(query || '').trim();
    if (!cleaned) return;
    activeQuery = cleaned;
    if (clearButton) clearButton.hidden = false;
    renderVenueSkeletons('Searching nightlife in Wrocław…');

    try {
      const lib = placesLibrary || await window.NaviMapsLoader.loadPlacesLibrary();
      placesLibrary = lib;
      const { places } = await lib.Place.searchByText({
        fields: PLACE_FIELDS,
        textQuery: buildTextQuery(cleaned),
        locationBias: { center: WROCLAW_CENTER, radius: 7000 },
        maxResultCount: RESULT_LIMIT
      });

      allVenues = deduplicatePlaces(Array.isArray(places) ? places : []);
      applyVenueFilterAndRender();
    } catch (error) {
      logPlacesError('Nightlife text search', error);
      renderVenueError(
        'Google Places could not complete this nightlife search. Please retry.',
        () => void searchVenuesByText(cleaned)
      );
    }
  }

  function clearSearch() {
    if (autocomplete) autocomplete.value = '';
    activeQuery = '';
    activeVibeId = '';
    activeVenueFilterId = 'all';
    updateVibeButtons();
    if (clearButton) clearButton.hidden = true;
    void searchNearbyVenues();
    void loadEvents('');
  }

  // --- Journey Home ---

  function setSelectedDestination(destination) {
    selectedDestination = destination;
    updateHomeRoute();
  }

  function updateHomeRoute() {
    const homeInput = document.getElementById('nightlife-home-address');
    const homeLink = document.getElementById('nightlife-home-route');
    if (!homeInput || !homeLink) return;
    const address = homeInput.value.trim();
    const url = address
      ? getDirectionsUrl({ name: address, address }, 'transit', selectedDestination)
      : '';
    if (url) {
      homeLink.href = url;
      homeLink.removeAttribute('aria-disabled');
    } else {
      homeLink.href = '#';
      homeLink.setAttribute('aria-disabled', 'true');
    }
  }

  // --- Ticketmaster Upcoming Events (Europe/Warsaw Local Time) ---

  function getWarsawDateParts(date) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Warsaw',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(date);
    return Object.fromEntries(parts.map((part) => [part.type, part.value]));
  }

  function dateKeyFromParts(parts) {
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function shiftDateKey(dateKey, days) {
    const [year, month, day] = dateKey.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day + days));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
  }

  function getEventDateKey(event) {
    if (event.localDate) return event.localDate;
    if (!event.dateTime) return '';
    return dateKeyFromParts(getWarsawDateParts(new Date(event.dateTime)));
  }

  function isUpcomingEvent(event) {
    if (event.dateTime) {
      const ts = Date.parse(event.dateTime);
      return Number.isFinite(ts) && ts >= Date.now() - 3600000;
    }
    const key = getEventDateKey(event);
    const today = dateKeyFromParts(getWarsawDateParts(new Date()));
    return Boolean(key && key >= today);
  }

  function isTonightEvent(event) {
    const now = getWarsawDateParts(new Date());
    const today = dateKeyFromParts(now);
    return getEventDateKey(event) === today;
  }

  function isTomorrowEvent(event) {
    const today = dateKeyFromParts(getWarsawDateParts(new Date()));
    return getEventDateKey(event) === shiftDateKey(today, 1);
  }

  function isWeekendEvent(event) {
    const todayParts = getWarsawDateParts(new Date());
    const today = dateKeyFromParts(todayParts);
    const dayIndex = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[todayParts.weekday];
    const friOffset = dayIndex === 6 || dayIndex === 0 ? 0 : 5 - dayIndex;
    const sunOffset = dayIndex === 0 ? 0 : dayIndex === 6 ? 1 : friOffset + 2;
    const key = getEventDateKey(event);
    return key >= shiftDateKey(today, friOffset) && key <= shiftDateKey(today, sunOffset);
  }

  function filterEventsByDate(list, filterId) {
    const upcoming = list.filter(isUpcomingEvent);
    if (filterId === 'tonight') return upcoming.filter(isTonightEvent);
    if (filterId === 'tomorrow') return upcoming.filter(isTomorrowEvent);
    if (filterId === 'weekend') return upcoming.filter(isWeekendEvent);
    if (filterId === 'free') return upcoming.filter((ev) => ev.isExplicitlyFree === true);
    return upcoming;
  }

  function formatEventDate(event) {
    if (event.dateTime) {
      const d = new Date(event.dateTime);
      if (Number.isFinite(d.getTime())) {
        return `${new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Europe/Warsaw',
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23'
        }).format(d)} · Wrocław time`;
      }
    }
    return event.localDate ? `${event.localDate}${event.localTime ? ` · ${event.localTime}` : ''}` : 'Date unavailable';
  }

  function formatEventPrice(event) {
    if (event.isExplicitlyFree) return 'Free admission';
    const range = event.priceRange;
    if (!range || (range.min === null && range.max === null) || !range.currency) return '';
    const fmt = (n) => new Intl.NumberFormat('en-PL', { style: 'currency', currency: range.currency }).format(n);
    if (range.min !== null && range.max !== null) {
      return range.min === range.max ? fmt(range.min) : `${fmt(range.min)} – ${fmt(range.max)}`;
    }
    return range.min !== null ? `From ${fmt(range.min)}` : `Up to ${fmt(range.max)}`;
  }

  function buildEventCard(event) {
    const card = makeEl('article', 'discovery-card');
    const eventUrl = safeUrl(event.url);
    const mediaLink = document.createElement(eventUrl ? 'a' : 'div');
    mediaLink.className = 'discovery-card-media-link';
    if (eventUrl) {
      mediaLink.href = eventUrl;
      mediaLink.target = '_blank';
      mediaLink.rel = 'noopener noreferrer';
      mediaLink.setAttribute('aria-label', `View ${event.name || 'Wrocław event'}`);
    }

    const imageUrl = safeUrl(event.image);
    if (imageUrl) {
      const img = makeEl('img', 'discovery-card-image');
      img.src = imageUrl;
      img.alt = event.name || 'Wrocław event';
      img.loading = 'lazy';
      mediaLink.appendChild(img);
    } else {
      const placeholder = makeEl('div', 'discovery-card-fallback');
      const icon = makeEl('span', 'material-symbols-outlined text-[48px]', 'event');
      icon.setAttribute('aria-hidden', 'true');
      placeholder.appendChild(icon);
      mediaLink.appendChild(placeholder);
    }
    card.appendChild(mediaLink);
    card.appendChild(makeEl('div', 'discovery-card-gradient'));

    const topBar = makeEl('div', 'discovery-card-top-bar');
    const category = [event.classification && event.classification.segment, event.classification && event.classification.genre]
      .filter(Boolean).join(' · ') || 'Event';
    topBar.appendChild(makeEl('span', 'discovery-card-category', category));
    card.appendChild(topBar);

    const content = makeEl('div', 'discovery-card-content');
    content.appendChild(makeEl('h3', 'discovery-card-title', event.name || 'Wrocław Event'));

    const meta = makeEl('div', 'discovery-card-meta');
    meta.appendChild(makeEl('span', 'font-semibold text-white', formatEventDate(event)));
    const price = formatEventPrice(event);
    if (price) meta.appendChild(makeEl('span', 'discovery-card-status is-open', price));
    content.appendChild(meta);

    if (event.venue && event.venue.name) {
      content.appendChild(makeEl('p', 'discovery-card-address', `${event.venue.name}${event.venue.address ? ` · ${event.venue.address}` : ''}`));
    }

    const footer = makeEl('div', 'discovery-card-footer');
    footer.appendChild(makeEl('span', 'discovery-card-credit', 'Ticketmaster'));

    const actions = makeEl('div', 'discovery-card-actions');
    if (event.venue && (event.venue.address || event.venue.name)) {
      const dirUrl = getDirectionsUrl({ name: event.venue.name, address: event.venue.address }, 'transit');
      if (dirUrl) {
        const dirLink = makeEl('a', 'discovery-card-btn-secondary', 'Directions');
        dirLink.href = dirUrl;
        dirLink.target = '_blank';
        dirLink.rel = 'noopener noreferrer';
        actions.appendChild(dirLink);
      }
    }
    if (eventUrl) {
      const ticketLink = makeEl('a', 'discovery-card-btn-primary', 'View Event');
      ticketLink.href = eventUrl;
      ticketLink.target = '_blank';
      ticketLink.rel = 'noopener noreferrer';
      actions.appendChild(ticketLink);
    }
    footer.appendChild(actions);
    content.appendChild(footer);
    card.appendChild(content);
    return card;
  }

  function renderDateFilterCounts() {
    if (!dateFiltersEl) return;
    dateFiltersEl.querySelectorAll('button[data-filter]').forEach((btn) => {
      const id = btn.dataset.filter;
      const def = DATE_FILTERS.find((f) => f.id === id);
      if (!def) return;
      const count = filterEventsByDate(events, id).length;
      btn.textContent = !eventErrorMessage ? `${def.label} (${count})` : def.label;
      btn.setAttribute('aria-pressed', id === activeDateFilter ? 'true' : 'false');
    });
  }

  function renderEventsSection() {
    if (upcomingSection) upcomingSection.hidden = false;
    let filtered = filterEventsByDate(events, activeDateFilter);
    if (window.NaviBudgetFilter && eventsBudgetFilter) {
      const bState = eventsBudgetFilter.getState();
      const bConf = eventsBudgetFilter.getConfig();
      filtered = filtered.filter((ev) => window.NaviBudgetFilter.matchesBudget(
        window.NaviBudgetFilter.resolveEventBudget(ev),
        bState,
        bConf
      ));
      if (bState.sortLowestFirst) {
        filtered = [...filtered].sort((a, b) => (
          window.NaviBudgetFilter.resolveEventBudget(a).valuePln
          - window.NaviBudgetFilter.resolveEventBudget(b).valuePln
        ));
      }
    }
    renderDateFilterCounts();

    if (!filtered.length) {
      const empty = makeEl('div', 'col-span-full bg-white rounded-2xl border border-slate-200 p-6 text-sm text-[#64748B]');
      empty.textContent = activeDateFilter === 'free'
        ? 'No free upcoming events were returned by Ticketmaster.'
        : 'No upcoming events matched this date filter.';
      upcomingEventsEl.replaceChildren(empty);
      return;
    }

    upcomingEventsEl.replaceChildren(...filtered.map(buildEventCard));
  }

  function displayEventUnavailable(error) {
    eventErrorMessage = error && error.message ? error.message : 'Live event listings are currently unavailable.';
    if (upcomingSection) upcomingSection.hidden = true;
    if (eventsRetryBtn) eventsRetryBtn.hidden = true;
    upcomingEventsEl.replaceChildren();
  }

  async function loadEvents(keyword) {
    if (!window.NaviNightlifeApi) {
      displayEventUnavailable(new Error('Event API client unavailable'));
      return;
    }
    eventErrorMessage = '';
    if (eventAbortController) eventAbortController.abort();
    eventAbortController = new AbortController();
    const reqId = ++eventRequestId;
    if (eventsRetryBtn) eventsRetryBtn.hidden = true;
    upcomingEventsEl.replaceChildren(
      makeEl('div', 'col-span-full bg-white rounded-2xl border border-slate-200 p-6 text-sm text-[#64748B]', 'Loading upcoming Wrocław events…')
    );

    try {
      const result = await window.NaviNightlifeApi.fetchEvents(keyword, eventAbortController.signal);
      if (reqId !== eventRequestId) return;
      events = Array.isArray(result) ? result.filter(isUpcomingEvent) : [];
      renderEventsSection();
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      if (reqId !== eventRequestId) return;
      events = [];
      displayEventUnavailable(error);
    }
  }

  function renderDateFilters() {
    if (!dateFiltersEl) return;
    dateFiltersEl.replaceChildren();
    DATE_FILTERS.forEach((filter) => {
      const btn = makeEl('button', 'nl-filter-chip', filter.label);
      btn.type = 'button';
      btn.dataset.filter = filter.id;
      btn.setAttribute('aria-pressed', filter.id === activeDateFilter ? 'true' : 'false');
      btn.addEventListener('click', () => {
        activeDateFilter = filter.id;
        renderEventsSection();
      });
      dateFiltersEl.appendChild(btn);
    });
  }

  // --- Search Controls ---

  function configureSearchControl(lib) {
    if (typeof lib.PlaceAutocompleteElement !== 'function') {
      throw new Error('Places library did not expose PlaceAutocompleteElement.');
    }

    autocomplete = new lib.PlaceAutocompleteElement({
      placeholder: 'Search bars, clubs, concerts or events...',
      includedRegionCodes: ['pl'],
      locationBias: { center: WROCLAW_CENTER, radius: 10000 },
      noClearButton: true,
      noInputIcon: true,
      requestedLanguage: 'en',
      requestedRegion: 'PL'
    });
    autocomplete.className = 'nightlife-place-autocomplete';
    autocomplete.setAttribute('aria-label', 'Search bars, clubs, concerts or events');

    if (fallbackInput) {
      fallbackInput.replaceWith(autocomplete);
    } else {
      searchSlot.replaceChildren(autocomplete);
    }

    if (clearButton) clearButton.addEventListener('click', clearSearch);
    if (submitButton) {
      submitButton.addEventListener('click', () => {
        const query = String(autocomplete.value || '').trim();
        if (query) {
          void searchVenuesByText(query);
          void loadEvents(query);
        }
      });
    }

    autocomplete.addEventListener('gmp-select', (event) => {
      const query = event.placePrediction && event.placePrediction.text
        ? event.placePrediction.text.toString().trim()
        : '';
      if (query) {
        autocomplete.value = query;
        void searchVenuesByText(query);
        void loadEvents(query);
      }
    });

    autocomplete.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      window.setTimeout(() => {
        const query = String(autocomplete.value || '').trim();
        if (query && query !== activeQuery) {
          void searchVenuesByText(query);
          void loadEvents(query);
        }
      }, 0);
    });

    autocomplete.addEventListener('gmp-error', (event) => {
      logPlacesError('Autocomplete suggestions', event);
    });
  }

  // --- Bootstrap ---

  if (drawerClose) drawerClose.addEventListener('click', closeVenueDetails);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeVenueDetails);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !detailsDrawer.hidden) closeVenueDetails();
  });

  document.getElementById('nightlife-home-address')?.addEventListener('input', updateHomeRoute);
  if (eventsRetryBtn) eventsRetryBtn.addEventListener('click', () => void loadEvents(activeQuery));

  window.addEventListener('navi-maps-auth-failure', () => {
    renderVenueError(
      'Google Maps could not authenticate this request. Check API enablement and key restrictions.',
      () => (activeQuery ? void searchVenuesByText(activeQuery) : void searchNearbyVenues())
    );
  });

  setupSidebarDrawer();
  setupHeroControls();
  renderVibesAndVenueFilters();
  renderDateFilters();
  if (window.NaviBudgetFilter) {
    venueBudgetFilter = window.NaviBudgetFilter.create({
      screen: 'nightlife',
      container: 'nl-budget-filter',
      onChange: () => applyVenueFilterAndRender()
    });
    eventsBudgetFilter = window.NaviBudgetFilter.create({
      screen: 'events',
      container: 'nl-events-budget-filter',
      onChange: () => {
        if (events.length) renderEventsSection();
      }
    });
  }
  renderVenueSkeletons('Loading nightlife venues…');

  const initialQuery = (new URLSearchParams(window.location.search).get('q') || '').trim();
  void loadEvents(initialQuery);

  void (async () => {
    if (!window.NaviMapsLoader) {
      renderVenueError('Shared Google Maps loader is unavailable.', () => {});
      return;
    }
    try {
      placesLibrary = await window.NaviMapsLoader.loadPlacesLibrary();
      await Promise.all([
        customElements.whenDefined('gmp-place-autocomplete'),
        customElements.whenDefined('gmp-place-details'),
        customElements.whenDefined('gmp-place-details-place-request'),
        customElements.whenDefined('gmp-place-attribution')
      ]);
      configureSearchControl(placesLibrary);

      const tasks = [enrichHeroSlides(placesLibrary.Place)];
      if (initialQuery) {
        if (autocomplete) autocomplete.value = initialQuery;
        tasks.push(searchVenuesByText(initialQuery));
      } else {
        tasks.push(searchNearbyVenues());
      }
      await Promise.all(tasks);
    } catch (error) {
      logPlacesError('Nightlife Places initialization', error);
      renderVenueError(
        'Nightlife venues could not be initialized. Check Google Maps API settings and retry.',
        () => void searchNearbyVenues()
      );
    }
  })();
})();
